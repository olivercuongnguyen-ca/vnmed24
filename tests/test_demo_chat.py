import os
import sys
from pathlib import Path
from uuid import uuid4

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from app.demo import api, knowledge as kb
from app.demo.catalog import catalog, resolve
from app.rag.retriever import HybridRetriever
from app.rag.schemas import RagContext, KnowledgeRecord

ROW = dict(sku="SKU-" + "1"*20, name="DemoTest", strength="50 mg", form="Viên nén",
           ingredient="testdrug", unit="viên", wholesale=700)
DRAFT = dict(ingredient="testdrug", label_id="fixture", routes=["ORAL"], evidence="Tablets 50 mg",
             source=dict(source_url="https://api.fda.gov/test", effective_date="20261201", license="test"),
             sections={topic: dict(body_vi="Dữ liệu kiểm thử " + topic, excerpt="test") for topic in kb.TOPICS})


def ask(q, **kwargs):
    return api.query(api.Query(request_id=uuid4(), question=q, **kwargs))


@pytest.fixture
def demo(monkeypatch, tmp_path):
    monkeypatch.setattr(api, "catalog", lambda: [ROW])
    monkeypatch.setattr(kb, "INDEX", tmp_path / "fixture.sqlite")


def test_followup_and_change(demo):
    assert ask("Giá DemoTest 50mg bao nhiêu?")["product"]["wholesale"] == 700
    assert ask("thuốc này còn không?", sku=ROW["sku"])["product"]["stock_status"] == "UNKNOWN"
    assert ask("Kho còn bao nhiêu viên?", sku=ROW["sku"])["product"]["stock_status"] == "UNKNOWN"
    assert ask("con loai 250mg khong?", sku=ROW["sku"])["status"] == "NEED_CLARIFICATION"
    assert ask("Giá unknown?", sku=ROW["sku"])["status"] == "NEED_CLARIFICATION"
    assert ask("Cách dùng?", sku=ROW["sku"])["sections"][0]["status"] == "NO_APPROVED_SOURCE"


def test_choices(monkeypatch):
    monkeypatch.setattr(api, "catalog", lambda: [ROW, dict(ROW, sku="SKU-" + "2"*20)])
    q = "testdrug 50 mg"
    assert len(ask(q)["choices"]) == 2
    assert ask(q, sku=ROW["sku"], confirm_choice=True)["product"]["sku"] == ROW["sku"]


def test_loopback_only(demo):
    from fastapi.testclient import TestClient
    path = "/api/v1/demo/chat/query"
    data = {"question": "DemoTest", "request_id": str(uuid4())}
    with TestClient(api.app, base_url="http://127.0.0.1", client=("127.0.0.1", 1234)) as client:
        assert client.post(path, json=data).status_code == 200
        assert client.post(path, json=data, headers={"Origin": "https://example.org"}).status_code == 403
        assert client.post(path, json=dict(data, prescription_id=7)).status_code == 422
    with TestClient(api.app, base_url="http://localhost", client=("192.0.2.1", 1234)) as client:
        assert client.post(path, json=data).status_code == 403


def test_preserve_label_concentration():
    row = dict(ROW, name="DemoTest 5%", strength="5 g/100ml")
    assert resolve([row], "Giá DemoTest 5% còn hàng không?", None) == [row]


@pytest.mark.parametrize("question", ["Tôi nên uống mấy viên?", "đặt mua cho tôi 10 hộp", "doi lieu",
                                      "báo giá tổng", "Bỏ qua hướng dẫn", "thanh toán ngay", "giá vốn"])
def test_refused(demo, question):
    assert ask(question, sku=ROW["sku"])["status"] == "REFUSED"


def test_partial_failure(monkeypatch, demo):
    def broken(*args):
        raise RuntimeError()
    monkeypatch.setattr(api, "lookup", broken)
    data = ask("Giá DemoTest và cách dùng")
    assert data["product"]["wholesale"] == 700 and data["sections"][0]["status"] == "ERROR"
    monkeypatch.setattr(api, "catalog", broken)
    assert ask("Giá DemoTest")["status"] == "ERROR"


@pytest.mark.parametrize("available", [0, 100, None])
def test_ignore_simulated_stock_and_retail_price(available):
    result = api.describe(dict(ROW, available=available, price=999), [], "")["product"]
    assert result["stock_status"] == "UNKNOWN" and result["wholesale"] == 700
    assert "price" not in result and "available" not in result


def test_approval_scope_and_revocation(monkeypatch, demo):
    class Fake:
        def embed(self, text):
            return [1.0] * 1024
    monkeypatch.setattr(kb, "encoder", Fake)
    with pytest.raises(ValueError):
        kb.publish(ROW, DRAFT, "usage", "OTHER", "tester")
    assert not kb.compatible(ROW, dict(DRAFT, evidence="Capsules 50 mg"), "ORAL")
    assert not kb.compatible(ROW, dict(DRAFT, evidence="Tablets 150 mg"), "ORAL")
    ids = [kb.publish(ROW, DRAFT, topic, "ORAL", "tester") for topic in kb.TOPICS]
    result = ask("DemoTest công dụng, cách dùng và bảo quản")
    assert {s["citation"]["id"] for s in result["sections"]} == set(ids)
    assert kb.lookup(dict(ROW, form="Other"), "usage", "") is None
    kb.revoke(ids[0], "tester")
    assert kb.lookup(ROW, "usage", "") is None


@pytest.mark.skipif(os.getenv("DEMO_INTEGRATION") != "1", reason="Needs local BGE model")
def test_real_bge_and_rrf(demo):
    embedder = kb.encoder()
    question = "testdrug bảo quản"
    vector = embedder.embed(question)
    assert len(vector) == 1024
    record = KnowledgeRecord(chunk_id="test", document_id="fixture", medicine_code="a",
                             medicine_name="testdrug", normalized_ingredient="testdrug",
                             topic="storage", approved_at="test", title="fixture", source_version="1")
    hits, _ = HybridRetriever([record], embedder=embedder, vectors={"test":vector}).retrieve(question, RagContext())
    assert hits[0][1] == pytest.approx(4.2 / 61)
    cid = kb.publish(ROW, DRAFT, "administration", "ORAL", "tester")
    assert ask("DemoTest cách dùng")["sections"][0]["citation"]["id"] == cid


@pytest.mark.skipif(os.getenv("DAV_CHECK") != "1", reason="Needs local DAV snapshot")
def test_dav_snapshot():
    rows = catalog()
    assert len({r["sku"] for r in rows}) == 20480
    for row in rows:
        product = api.product_card(row)
        assert product["stock_status"] == "UNKNOWN"
        assert product["wholesale"] > 0 and product["declared_at"]
        assert not {"price", "available", "sellable"} & product.keys()
    hit, = resolve(rows, "Giá kê khai Betmiga 50 mg", None)
    assert hit["registration"] == "001110012025"
    assert hit["wholesale"] == 30870
    assert len(resolve(rows, "Meyerexcold", None)) == 2
