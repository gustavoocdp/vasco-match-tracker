import time
from typing import Callable, TypeVar
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

T = TypeVar("T")

# Ajuste automático para PostgreSQL (Neon/Render) ou SQLite local
db_url = settings.database_url
if db_url.startswith("postgres://"):
    db_url = db_url.replace("postgres://", "postgresql+psycopg://", 1)
elif db_url.startswith("postgresql://") and "+psycopg" not in db_url:
    db_url = db_url.replace("postgresql://", "postgresql+psycopg://", 1)

is_sqlite = db_url.startswith("sqlite")
connect_args = (
    {"check_same_thread": False}
    if is_sqlite
    else {"connect_timeout": 10}
)
engine_kwargs = {"connect_args": connect_args}

if not is_sqlite:
    # Evita erro de conexão fechada quando o Neon Serverless suspende por inatividade
    engine_kwargs["pool_pre_ping"] = True
    engine_kwargs["pool_recycle"] = 300
    engine_kwargs["pool_size"] = 5
    engine_kwargs["max_overflow"] = 5
    engine_kwargs["pool_timeout"] = 15

engine = create_engine(db_url, **engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def run_with_db_retry(fn: Callable[[], T], max_attempts: int = 3, base_delay: float = 0.4) -> T:
    """Execute a DB operation with short exponential backoff to absorb Neon cold starts."""
    last_exc: Exception | None = None
    for attempt in range(max_attempts):
        try:
            return fn()
        except OperationalError as exc:
            last_exc = exc
            if attempt < max_attempts - 1:
                time.sleep(base_delay * (2 ** attempt))
    assert last_exc is not None
    raise last_exc


def ensure_schema_columns() -> None:
    """Adiciona colunas novas de forma idempotente em bancos já existentes."""
    inspector = inspect(engine)
    if "partidas" not in inspector.get_table_names():
        return

    existing = {col["name"] for col in inspector.get_columns("partidas")}
    bool_true = "1" if is_sqlite else "TRUE"

    migrations = [
        ("external_id", "ALTER TABLE partidas ADD COLUMN external_id VARCHAR(64)"),
        ("fui", f"ALTER TABLE partidas ADD COLUMN fui BOOLEAN NOT NULL DEFAULT {bool_true}"),
        ("status_jogo", "ALTER TABLE partidas ADD COLUMN status_jogo VARCHAR(20) NOT NULL DEFAULT 'finalizado'"),
        ("adversario_logo", "ALTER TABLE partidas ADD COLUMN adversario_logo VARCHAR(255)"),
        ("gols_detalhes", "ALTER TABLE partidas ADD COLUMN gols_detalhes TEXT"),
    ]

    with engine.begin() as conn:
        for col_name, ddl in migrations:
            if col_name not in existing:
                conn.execute(text(ddl))
        if "external_id" not in existing:
            conn.execute(
                text("CREATE UNIQUE INDEX IF NOT EXISTS ix_partidas_external_id ON partidas (external_id)")
            )
        for idx_col in ("fui", "status_jogo", "estadio", "competicao"):
            conn.execute(
                text(f"CREATE INDEX IF NOT EXISTS ix_partidas_{idx_col} ON partidas ({idx_col})")
            )


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
