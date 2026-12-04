import hashlib
import os
import secrets
from datetime import UTC, datetime, timedelta
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func, select, text

from app.models import CreditEvent, GameSession, Login, Session

app = FastAPI(title="BlackMamba Gaming Genesis")
ROUNDS = 5
WINDOW_MS = 2500
REWARD = 5
GAME = {"id": "mamba-reflex", "name": "Mamba Reflex", "category": "Habilidad"}


def now():
    return datetime.now(UTC)


def token_digest(token: str):
    return hashlib.sha256(token.encode()).hexdigest()


class Credentials(BaseModel):
    model_config = ConfigDict(extra="forbid")
    user: str = Field(max_length=32)
    password: str = Field(max_length=128)


class Action(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    round: int = Field(ge=0, lt=ROUNDS)
    tile: int | None = Field(ge=0, le=8)


def user_from_session(request: Request):
    token = request.cookies.get("mamba_session", "")
    with Session() as db:
        login = db.get(Login, token_digest(token))
        if not login or login.expires_at <= now():
            raise HTTPException(401, "Inicia sesión")
        return login.user


User = Annotated[str, Depends(user_from_session)]


@app.get("/health")
def health():
    with Session() as db:
        db.execute(text("SELECT 1"))
    return {"status": "ok"}


@app.post("/v1/login")
def login(data: Credentials, response: Response):
    if os.environ.get("GENESIS_DEMO") != "1":
        raise HTTPException(503, "Demo deshabilitada")
    users = {
        "jugador": "reflejos-demo",
        "invitado": "invitado-demo",
        "admin": "panel-demo",
    }
    expected = users.get(data.user, "")
    if not expected or not secrets.compare_digest(
        data.password.encode(), expected.encode()
    ):
        raise HTTPException(401, "Credenciales inválidas")
    token = secrets.token_urlsafe(32)
    with Session.begin() as db:
        db.add(
            Login(
                digest=token_digest(token),
                user=data.user,
                expires_at=now() + timedelta(hours=2),
            )
        )
    response.set_cookie(
        "mamba_session",
        token,
        max_age=7200,
        httponly=True,
        samesite="strict",
        secure=os.environ.get("COOKIE_SECURE") == "1",
    )
    return {"user": data.user, "admin": data.user == "admin"}


@app.post("/v1/logout")
def logout(request: Request, response: Response):
    with Session.begin() as db:
        login = db.get(Login, token_digest(request.cookies.get("mamba_session", "")))
        if login:
            db.delete(login)
    response.delete_cookie("mamba_session")
    return {"ok": True}


@app.get("/v1/me")
def me(user: User):
    return {"user": user, "admin": user == "admin"}


@app.get("/v1/games")
def games():
    return [GAME]


def snapshot(game: GameSession):
    done = game.round == ROUNDS
    remaining = WINDOW_MS - int((now() - game.opened_at).total_seconds() * 1000)
    return {
        "id": game.id,
        "round": game.round,
        "rounds": ROUNDS,
        "score": game.score,
        "finished": done,
        "target": None if done else game.target,
        "remaining_ms": 0 if done else max(0, remaining),
        "reward": REWARD if done else 0,
    }


@app.post("/v1/game-sessions", status_code=201)
def start(user: User):
    with Session.begin() as db:
        game = GameSession(
            id=str(uuid4()),
            user=user,
            round=0,
            score=0,
            target=secrets.randbelow(9),
            opened_at=now(),
            actions=[],
        )
        db.add(game)
        result = snapshot(game)
    return result


def owned_game(db, session_id: UUID, user: str, *, lock=False):
    query = select(GameSession).where(
        GameSession.id == str(session_id), GameSession.user == user
    )
    game = db.scalar(query.with_for_update() if lock else query)
    if game is None:
        raise HTTPException(404, "Partida inexistente")
    return game


@app.get("/v1/game-sessions/{session_id}")
def read_game(session_id: UUID, user: User):
    with Session() as db:
        return snapshot(owned_game(db, session_id, user))


def score_action(target: int, tile: int | None, elapsed_ms: float):
    if tile != target or elapsed_ms < 120 or elapsed_ms >= WINDOW_MS:
        return 0
    return 100 + int((WINDOW_MS - elapsed_ms) / 25)


@app.post("/v1/game-sessions/{session_id}/actions")
def act(session_id: UUID, data: Action, user: User):
    with Session.begin() as db:
        game = owned_game(db, session_id, user, lock=True)
        if data.round < game.round and game.actions[data.round] == data.tile:
            return snapshot(game)
        if data.round != game.round:
            raise HTTPException(409, "Ronda fuera de secuencia")
        stamped = now()
        elapsed = (stamped - game.opened_at).total_seconds() * 1000
        if data.tile is None and elapsed < WINDOW_MS:
            raise HTTPException(409, "La ronda sigue abierta")
        game.score += score_action(game.target, data.tile, elapsed)
        game.round += 1
        game.actions = [*game.actions, data.tile]
        if game.round == ROUNDS:
            db.add(
                CreditEvent(
                    session_id=game.id,
                    user=user,
                    delta=REWARD,
                    reason="partida completada",
                )
            )
        else:
            game.target = (game.target + 1 + secrets.randbelow(8)) % 9
            game.opened_at = stamped
        result = snapshot(game)
    return result


@app.get("/v1/me/credits")
def credits(user: User):
    with Session() as db:
        balance = db.scalar(
            select(func.coalesce(func.sum(CreditEvent.delta), 0)).where(
                CreditEvent.user == user
            )
        )
    return {"balance": balance}


@app.get("/v1/me/credit-events")
def events(user: User):
    with Session() as db:
        records = db.scalars(
            select(CreditEvent)
            .where(CreditEvent.user == user)
            .order_by(CreditEvent.created_at.desc(), CreditEvent.session_id)
            .limit(100)
        )
        return [
            {
                "id": event.session_id,
                "idempotency_key": event.session_id,
                "user": event.user,
                "reason": event.reason,
                "delta": event.delta,
                "created_at": event.created_at,
            }
            for event in records
        ]


@app.get("/v1/leaderboards/{game_id}")
def leaderboard(game_id: str):
    if game_id != GAME["id"]:
        raise HTTPException(404, "Juego inexistente")
    best = func.max(GameSession.score).label("score")
    with Session() as db:
        rows = db.execute(
            select(GameSession.user, best)
            .where(GameSession.round == ROUNDS)
            .group_by(GameSession.user)
            .order_by(best.desc(), GameSession.user)
            .limit(20)
        )
        return [{"user": user, "score": score} for user, score in rows]


@app.get("/v1/admin/metrics")
def metrics(user: User):
    if user != "admin":
        raise HTTPException(403, "Acceso reservado")
    with Session() as db:
        started, finished = db.execute(
            select(
                func.count(GameSession.id),
                func.count(GameSession.id).filter(GameSession.round == ROUNDS),
            )
        ).one()
        granted = db.scalar(select(func.coalesce(func.sum(CreditEvent.delta), 0)))
    return {"started": started, "finished": finished, "credits": granted}
