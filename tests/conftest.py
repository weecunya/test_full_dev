from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from src.database import get_db
from src.main import app
from src.models import Base


@pytest.fixture
def in_memory_db() -> Generator[sessionmaker, None, None]:
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    TestSession = sessionmaker(bind=engine, class_=Session)
    yield TestSession
    Base.metadata.drop_all(engine)


@pytest.fixture
def db_session(in_memory_db: sessionmaker) -> Generator[Session, None, None]:
    session = in_memory_db()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(in_memory_db: sessionmaker) -> Generator[TestClient, None, None]:
    async def override_get_db() -> Generator[Session, None, None]:
        session = in_memory_db()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def sample_app(client: TestClient) -> dict:
    response = client.post(
        "/api/applications",
        json={
            "title": "Test application",
            "description": "Test description",
            "status": "new",
            "priority": "normal",
        },
    )
    return response.json()


@pytest.fixture
def admin_token() -> dict[str, str]:
    return {"Authorization": "Bearer admin-token"}
