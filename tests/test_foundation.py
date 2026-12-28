import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.main import app
from app.core.db import engine
from app.seed_demo import seed


@pytest.fixture(autouse=True)
def isolated_db():
    assert engine.url.database == "vnmed24_test"


def test_foundation():
    seed()
    seed()
    client = TestClient(app)
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body["database"] and body["storage"]
    assert body["medicines"] >= 10
    assert body["documents"] == 10 and body["chunks"] == 20
    assert client.get("/storage/prescriptions/private.jpg").status_code == 404
    with engine.connect() as db:
        assert db.scalar(text("SELECT count(*) FROM users")) == 4
        assert db.scalar(text("SELECT count(*) FROM knowledge_documents WHERE approved_at IS NOT NULL")) == 0
        assert db.scalar(text("SELECT count(*) FROM orders")) == 0


@pytest.mark.parametrize("sql", [
    "INSERT INTO users (email, role) VALUES ('x@example.test','ADMIN')",
    "INSERT INTO knowledge_chunks(document_id,topic,body) VALUES (-1,'usage','x')",
])
def test_invalid_data(sql):
    with pytest.raises(IntegrityError), engine.begin() as db:
        db.execute(text(sql))


def test_unique_order():
    with engine.connect() as db:
        indexes = db.scalars(text("""
            SELECT indexdef FROM pg_indexes
            WHERE schemaname='public' AND tablename='orders'
        """)).all()
    assert any("UNIQUE" in definition.upper() and "(draft_id)" in definition for definition in indexes)
