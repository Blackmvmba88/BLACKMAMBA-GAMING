from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete

from app import main
from app.models import CreditEvent, GameSession, Login, Session


@pytest.fixture
def authenticated(monkeypatch):
    monkeypatch.setenv("GENESIS_DEMO", "1")
    started = datetime.now(UTC)
    clock = [started]
    monkeypatch.setattr(main, "now", lambda: clock[0])
    # Tests must target a disposable database explicitly.
    import os

    assert os.environ.get("DATABASE_URL", "").endswith("/blackmamba_gaming_test")
    with Session.begin() as db:
        for model in (CreditEvent, GameSession, Login):
            db.execute(delete(model))
    with (
        TestClient(main.app) as player,
        TestClient(main.app) as visitor,
        TestClient(main.app) as admin,
    ):
        for client, user, password in [
            (player, "jugador", "reflejos-demo"),
            (visitor, "invitado", "invitado-demo"),
            (admin, "admin", "panel-demo"),
        ]:
            assert (
                client.post(
                    "/v1/login", json={"user": user, "password": password}
                ).status_code
                == 200
            )
        yield player, visitor, admin, clock


@pytest.mark.parametrize(
    ("tile", "elapsed", "points"),
    [
        (3, 119, 0),
        (3, 120, 195),
        (3, 2499, 100),
        (3, 2500, 0),
        (0, 500, 0),
        (None, 2500, 0),
    ],
)
def test_scoring(tile, elapsed, points):
    assert main.score_action(3, tile, elapsed) == points


def test_access_and_concurrent_retries(authenticated):
    player, visitor, admin, clock = authenticated
    with TestClient(main.app) as anonymous:
        assert anonymous.get("/v1/me/credits").status_code == 401
    assert player.get("/v1/admin/metrics").status_code == 403
    game = player.post("/v1/game-sessions").json()
    path = f"/v1/game-sessions/{game['id']}"
    action = {"round": 0, "tile": game["target"]}
    assert visitor.get(path).status_code == 404
    assert visitor.post(path + "/actions", json=action).status_code == 404
    assert (
        player.post(path + "/actions", json={**action, "score": 999999}).status_code
        == 422
    )
    assert (
        player.post(path + "/actions", json={**action, "round": 4}).status_code == 409
    )
    assert (
        player.post(path + "/actions", json={"round": 0, "tile": None}).status_code
        == 409
    )
    for _ in range(main.ROUNDS - 1):
        clock[0] += timedelta(milliseconds=500)
        game = player.post(
            path + "/actions", json={"round": game["round"], "tile": game["target"]}
        ).json()
    action = {"round": game["round"], "tile": game["target"]}
    clock[0] += timedelta(milliseconds=500)

    def retry(_):
        response = player.post(path + "/actions", json=action)
        assert response.status_code == 200
        return response.json()

    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(retry, range(6)))
    assert all(result["finished"] and result["score"] == 900 for result in results)
    assert player.get(path).json() == results[0]
    assert player.get("/v1/me/credits").json() == {"balance": 5}
    history = player.get("/v1/me/credit-events").json()
    assert len(history) == 1 and history[0]["idempotency_key"] == game["id"]
    assert visitor.get("/v1/me/credit-events").json() == []
    assert admin.get("/v1/admin/metrics").json() == {
        "started": 1,
        "finished": 1,
        "credits": 5,
    }
