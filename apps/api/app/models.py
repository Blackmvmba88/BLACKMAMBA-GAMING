import os
from datetime import datetime

from sqlalchemy import JSON, CheckConstraint, DateTime, ForeignKey, create_engine, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker


class Base(DeclarativeBase):
    pass


class Login(Base):
    __tablename__ = "logins"
    digest: Mapped[str] = mapped_column(primary_key=True)
    user: Mapped[str]
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class GameSession(Base):
    __tablename__ = "game_sessions"
    id: Mapped[str] = mapped_column(primary_key=True)
    user: Mapped[str] = mapped_column(index=True)
    round: Mapped[int]
    score: Mapped[int]
    target: Mapped[int]
    opened_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    actions: Mapped[list] = mapped_column(JSON)


class CreditEvent(Base):
    __tablename__ = "credit_events"
    __table_args__ = (CheckConstraint("delta > 0"),)
    session_id: Mapped[str] = mapped_column(
        ForeignKey(GameSession.id), primary_key=True
    )
    user: Mapped[str] = mapped_column(index=True)
    delta: Mapped[int]
    reason: Mapped[str]
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


engine = create_engine(
    os.environ.get(
        "DATABASE_URL", "postgresql+psycopg://localhost:55432/blackmamba_gaming"
    ),
    pool_pre_ping=True,
)
Session = sessionmaker(engine)
