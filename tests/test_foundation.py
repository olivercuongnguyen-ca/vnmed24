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
    assert response.json() == {"database": True, "storage": True, "medicines": 10,
                               "documents": 10, "chunks": 20}
    assert client.get("/storage/prescriptions/private.jpg").status_code == 404
    with engine.connect() as db:
        assert db.scalar(text("SELECT count(*) FROM users")) == 3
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
    with engine.begin() as db:
        user = db.scalar(text("SELECT id FROM users WHERE role='BUYER' LIMIT 1"))
        rx = db.scalar(text("INSERT INTO prescriptions(owner_id) VALUES (:id) RETURNING id"), {"id": user})
        db.execute(text("INSERT INTO prescription_images(prescription_id,revision,object_key) VALUES (:id,1,'test')"), {"id": rx})
        quote = db.scalar(text("INSERT INTO quotes(prescription_id,revision) VALUES (:id,1) RETURNING id"), {"id": rx})
        insert = text("INSERT INTO orders(prescription_id,quote_id) VALUES (:rx,:q)")
        db.execute(insert, {"rx": rx, "q": quote})
        with pytest.raises(IntegrityError), db.begin_nested():
            db.execute(insert, {"rx": rx, "q": quote})
        db.rollback()
