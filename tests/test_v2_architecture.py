"""Tests for VNMED24 v2 auth/session, storage adapter, pricing rules, AI mocks, and pgvector."""
from datetime import datetime, timezone

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import text

from app.api.auth import password_hash
from app.core.db import engine
from app.core.exceptions import NotFoundError, UnprocessableEntityError, UnsupportedMediaTypeError
from app.core.storage import LocalStorageAdapter
from app.main import app
from app.repositories import knowledge_repo
from app.seed_demo import seed
from app.services.ai.contracts import (
    DrugQAInput,
    DrugQAResult,
    PartnerSuggestion,
    PrescriptionParseResult,
)
from app.services.ai.factory import (
    get_drug_qa_engine,
    get_partner_recommender,
    get_prescription_reader,
)
from app.services.ai.interfaces import (
    DrugQARAGEngine,
    PartnerRecommender,
    PrescriptionDocumentReader,
)
from app.services.pricing_service import calculate_partner_price_cap, validate_partner_price_cap


@pytest.fixture(autouse=True)
def isolated_db():
    assert engine.url.database == "vnmed24_test"
    seed()


def test_auth_session_lifecycle_and_rbac():
    client = TestClient(app)

    # Unauthenticated access is blocked with 401.
    assert client.get("/api/v1/me").status_code == 401
    assert client.get("/api/v1/orders").status_code == 401
    assert client.get("/api/v1/pharmacist/orders").status_code == 401

    # Unknown user cannot sign in.
    bad_login = client.post("/api/v1/sessions", json={"username": "nonexistent"})
    assert bad_login.status_code == 401

    # BUYER login sets HttpOnly, SameSite=Lax cookie.
    buyer_login = client.post("/api/v1/sessions", json={"username": "buyer_a"})
    assert buyer_login.status_code == 201
    set_cookie = buyer_login.headers.get("set-cookie", "").lower()
    assert "httponly" in set_cookie
    assert "samesite=lax" in set_cookie
    assert "path=/" in set_cookie
    assert buyer_login.json()["user"]["role"] == "BUYER"

    me = client.get("/api/v1/me")
    assert me.status_code == 200
    assert me.json()["username"] == "buyer_a"

    # BUYER can hit buyer queue (200) but is forbidden on pharmacist routes (403).
    assert client.get("/api/v1/orders").status_code == 200
    assert client.get("/api/v1/pharmacist/orders").status_code == 403

    # Logout revokes session in DB and invalidates cookie reuse.
    old_cookie_value = client.cookies.get("vnmed24_session")
    assert old_cookie_value
    logout = client.delete("/api/v1/sessions/current")
    assert logout.status_code == 200
    assert logout.json() == {"revoked": True}
    assert client.get("/api/v1/me").status_code == 401
    client.cookies.set("vnmed24_session",old_cookie_value)
    assert client.get("/api/v1/me").status_code == 401
    client.cookies.clear()

    # PHARMACIST login checks role isolation.
    pharm_login = client.post("/api/v1/sessions", json={"username": "pharmacist"})
    assert pharm_login.status_code == 201
    assert pharm_login.json()["user"]["role"] == "PHARMACIST"
    assert client.get("/api/v1/pharmacist/orders").status_code == 200
    assert client.get("/api/v1/orders").status_code == 403
    assert client.post("/api/v1/chat/drug-qa", json={"query": "Bảo quản?"}).json()["outcome"] == "NO_EVIDENCE"
    assert client.delete("/api/v1/sessions/current").status_code == 200


def test_email_auth_uses_v2_session_schema():
    password = "v2-test-only-password"
    with engine.begin() as db:
        db.execute(
            text("UPDATE users SET password_hash=:password WHERE email=:email"),
            {
                "password": password_hash(password),
                "email": "buyer_a@example.test",
            },
        )

    client = TestClient(app)
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "buyer_a@example.test", "password": password},
    )
    assert login.status_code == 200, login.text
    headers = {"Authorization": "Bearer " + login.json()["token"]}
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 200
    assert client.post("/api/v1/auth/logout", headers=headers).status_code == 200
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 401


@pytest.mark.parametrize(
    "mime_type,payload,expected_ext",
    [
        ("image/jpeg", b"\xff\xd8\xff\xe0demo-jpeg", ".jpg"),
        ("image/png", b"\x89PNG\r\n\x1a\ndemo-png", ".png"),
        ("image/webp", b"RIFF\x10\x00\x00\x00WEBPVP8 ", ".webp"),
        ("application/pdf", b"%PDF-1.7\ndemo-pdf", ".pdf"),
    ],
)
def test_local_storage_adapter_supports_images_and_pdf(tmp_path, mime_type, payload, expected_ext):
    adapter = LocalStorageAdapter(base_dir=tmp_path, max_upload_mb=1)
    object_key, saved_mime = adapter.save(payload, mime_type)
    assert saved_mime == mime_type
    assert object_key.endswith(expected_ext)
    assert adapter.read(object_key) == payload
    adapter.delete(object_key)
    with pytest.raises(NotFoundError):
        adapter.read(object_key)


def test_local_storage_adapter_rejects_invalid_types_and_traversal(tmp_path):
    adapter = LocalStorageAdapter(base_dir=tmp_path, max_upload_mb=1)
    with pytest.raises(UnsupportedMediaTypeError) as exc_info:
        adapter.save(b"plain text", "text/plain")
    assert exc_info.value.status_code == 415

    # Declared MIME does not match file signature.
    with pytest.raises(UnsupportedMediaTypeError) as exc_info:
        adapter.save(b"not-a-pdf", "application/pdf")
    assert exc_info.value.status_code == 415

    with pytest.raises(NotFoundError):
        adapter.read("../../etc/passwd")


def test_partner_price_cap_rule():
    assert calculate_partner_price_cap(10000) == 13000
    assert calculate_partner_price_cap(10001) == 13001
    assert validate_partner_price_cap(13000, 10000) == 13000
    assert validate_partner_price_cap(12999, 10000) == 13000
    assert validate_partner_price_cap(13001, 10001) == 13001

    with pytest.raises(UnprocessableEntityError) as exc_info:
        validate_partner_price_cap(13001, 10000)
    assert exc_info.value.status_code == 422
    assert exc_info.value.code == "PRICE_CAP_EXCEEDED"

    with pytest.raises(UnprocessableEntityError) as exc_info:
        validate_partner_price_cap(10000, None)
    assert exc_info.value.status_code == 422


def test_ai_mocks_conform_to_protocols_and_contracts(monkeypatch):
    monkeypatch.setenv("AI_PROVIDER_MODE", "mock")

    reader = get_prescription_reader()
    recommender = get_partner_recommender()
    rag = get_drug_qa_engine()

    assert isinstance(reader, PrescriptionDocumentReader)
    assert isinstance(recommender, PartnerRecommender)
    assert isinstance(rag, DrugQARAGEngine)

    parsed = reader.parse(b"%PDF-1.7\nfake", "application/pdf")
    assert isinstance(parsed, PrescriptionParseResult)
    assert len(parsed.items) >= 1

    partners = recommender.recommend("Paracetamol 500mg", lat=10.77, lng=106.70, limit=2)
    assert len(partners) == 2
    assert all(isinstance(item, PartnerSuggestion) for item in partners)

    answered = rag.answer(
        DrugQAInput(query="Paracetamol bảo quản như thế nào?", order_id="1", order_drug_names=["Paracetamol"])
    )
    assert isinstance(answered, DrugQAResult)
    assert answered.outcome == "ANSWERED"
    assert len(answered.citations) >= 1
    assert answered.disclaimer

    referred = rag.answer(DrugQAInput(query="Tôi có nên tự tăng liều thuốc không?"))
    assert referred.outcome == "REFER_PHARMACIST"

    no_evidence = rag.answer(DrugQAInput(query="Thông tin thuốc chưa có trong kho xyz-999?"))
    assert no_evidence.outcome == "NO_EVIDENCE"


@pytest.mark.parametrize("size", [768, 1023, 1025])
def test_reject_wrong_embedding_dimension(size):
    with engine.connect() as db:
        with pytest.raises(ValueError, match="1024"):
            knowledge_repo.search_chunks_by_vector(db, [1.0] * size)
        with pytest.raises(ValueError, match="1024"):
            knowledge_repo.create_chunk(
                db, document_id=1, chunk_index=0, section_title="Test",
                content="Test", embedding=[1.0] * size,
            )


def test_pgvector_hnsw_and_knowledge_repo_search():
    def basis_vector(index: int, value: float = 1.0) -> list[float]:
        vec = [0.0] * 1024
        vec[index] = value
        return vec

    now = datetime.now(timezone.utc)
    with engine.begin() as db:
        assert db.scalar(text("""
            SELECT format_type(atttypid, atttypmod)
            FROM pg_attribute
            WHERE attrelid = 'knowledge_chunks'::regclass AND attname = 'embedding'
        """)) == "vector(1024)"
        has_hnsw = db.scalar(
            text("""
                SELECT count(*)
                FROM pg_indexes
                WHERE tablename = 'knowledge_chunks'
                  AND indexdef ILIKE '%USING hnsw%embedding vector_cosine_ops%'
            """)
        )
        assert has_hnsw == 1

        approved_doc = knowledge_repo.create_document(
            db,
            title="Paracetamol - Đã duyệt",
            active_ingredient="Paracetamol",
            version="v-test-1",
            approved_at=now,
        )
        unapproved_doc = knowledge_repo.create_document(
            db,
            title="Paracetamol - Chưa duyệt",
            active_ingredient="Paracetamol",
            version="v-test-2",
            approved_at=None,
        )
        withdrawn_doc = knowledge_repo.create_document(
            db,
            title="Paracetamol - Đã thu hồi",
            active_ingredient="Paracetamol",
            version="v-test-3",
            approved_at=now,
            withdrawn_at=now,
        )

        exact_chunk = knowledge_repo.create_chunk(
            db,
            document_id=approved_doc["id"],
            chunk_index=0,
            section_title="Bảo quản",
            page_ref="tr. 10",
            content="Bảo quản dưới 30 độ C.",
            embedding=basis_vector(1023, 1.0),
        )
        knowledge_repo.create_chunk(
            db,
            document_id=approved_doc["id"],
            chunk_index=1,
            section_title="Chỉ định",
            page_ref="tr. 11",
            content="Giảm đau hạ sốt nhẹ đến vừa.",
            embedding=basis_vector(1, 1.0),
        )
        knowledge_repo.create_chunk(
            db,
            document_id=unapproved_doc["id"],
            chunk_index=0,
            section_title="Unapproved",
            content="Không được trả về.",
            embedding=basis_vector(1023, 1.0),
        )
        knowledge_repo.create_chunk(
            db,
            document_id=withdrawn_doc["id"],
            chunk_index=0,
            section_title="Withdrawn",
            content="Không được trả về.",
            embedding=basis_vector(1023, 1.0),
        )

        results = knowledge_repo.search_chunks_by_vector(db, basis_vector(1023, 1.0), top_k=5)
        assert len(results) == 2
        assert results[0]["chunk_id"] == exact_chunk["id"]
        assert results[0]["similarity_score"] == pytest.approx(1.0, abs=1e-5)
        assert all(r["document_title"] == "Paracetamol - Đã duyệt" for r in results)

        db.rollback()
