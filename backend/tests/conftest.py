"""Gemeinsame Fixtures für die AUTOVIA-API-Tests.

Die Tests laufen gegen eine echte FastAPI-App, aber ausschließlich gegen eine
In-Memory-SQLite-Datenbank (StaticPool). Die Demo-Daten werden einmal pro
Testsession über ``app.db.seed.seed`` angelegt; ``get_db`` wird global durch
eine Session auf genau dieser Datenbank ersetzt.
"""

from __future__ import annotations

import itertools
import sys
from collections.abc import Callable, Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import app.models  # noqa: E402,F401  (Tabellen registrieren)  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.seed import seed  # noqa: E402
from app.db.session import get_db  # noqa: E402
from app.main import app  # noqa: E402

DEMO_PASSWORD = "Demo1234!"
DEMO_EMAILS = {
    "customer": "customer@autovia.de",
    "dealer": "dealer@autovia.de",
    "admin": "admin@autovia.de",
}

_CLIENT_NUMBERS = itertools.count(1)


@pytest.fixture(scope="session")
def engine():
    """Einmalig Seed-Daten in einer In-Memory-Datenbank anlegen."""
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    Base.metadata.create_all(test_engine)
    with Session(test_engine) as db:
        seed(db)
    yield test_engine
    test_engine.dispose()


@pytest.fixture
def db(engine) -> Generator[Session, None, None]:
    """Direkter DB-Zugriff für Testvorbereitung und -prüfungen."""
    with Session(engine) as session:
        yield session


@pytest.fixture
def client(engine) -> Generator[TestClient, None, None]:
    """TestClient mit Dependency-Override und eigener IP (Rate-Limit-Schutz)."""
    session_factory = sessionmaker(
        bind=engine, autoflush=False, autocommit=False, expire_on_commit=False
    )

    def override_get_db() -> Generator[Session, None, None]:
        with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db

    number = next(_CLIENT_NUMBERS)
    forwarded_for = f"127.0.{number // 256}.{number % 256}"
    test_client = TestClient(app, headers={"X-Forwarded-For": forwarded_for})
    try:
        yield test_client
    finally:
        test_client.close()
        app.dependency_overrides.pop(get_db, None)


@pytest.fixture
def login_as(client) -> Callable[..., dict[str, str]]:
    """Melde einen Demo-Nutzer an und liefere den Authorization-Header."""

    def _login(email: str, password: str = DEMO_PASSWORD) -> dict[str, str]:
        response = client.post(
            "/api/v1/auth/login", json={"email": email, "password": password}
        )
        assert response.status_code == 200, response.text
        data = response.json()
        assert data["access_token"]
        assert data["token_type"] == "bearer"
        return {"Authorization": f"Bearer {data['access_token']}"}

    return _login


@pytest.fixture
def customer_headers(login_as) -> dict[str, str]:
    return login_as(DEMO_EMAILS["customer"])


@pytest.fixture
def dealer_headers(login_as) -> dict[str, str]:
    return login_as(DEMO_EMAILS["dealer"])


@pytest.fixture
def admin_headers(login_as) -> dict[str, str]:
    return login_as(DEMO_EMAILS["admin"])


@pytest.fixture
def public_vehicle(client) -> dict:
    """Das erste öffentlich sichtbare Inserat aus der Seeded-Datenbank."""
    response = client.get("/api/v1/vehicles", params={"page_size": 1})
    assert response.status_code == 200, response.text
    items = response.json()["items"]
    assert items, "Es sollten gepublishte Demo-Fahrzeuge vorhanden sein."
    return items[0]
