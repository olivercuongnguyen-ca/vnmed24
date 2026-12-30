"""Testing publication with synthetic strings only in the ephemeral DB."""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import event, text

from app.core.db import engine
from app.main import app
from app.seed_demo import seed
from app.services.ai import rag

QA = "/api/v1/chat/drug-qa"
REVIEW = "/api/v1/knowledge"
SOURCE = "/api/v1/chat/sources/"


def login(name):
    client = TestClient(app)
    assert client.post("/api/v1/sessions", json={"username": name}).status_code == 201
    return client


@pytest.fixture
def sessions(monkeypatch):
    assert engine.url.database == "vnmed24_test"
    seed()
    monkeypatch.setattr(rag, "embed", lambda _: [1.0] + [0.0] * 1023)
    with engine.begin() as db:
        key = db.scalar(text("""
            INSERT INTO rag.drafts(ref, source_name, version, page_ref, original, search_key)
            VALUES ('test', 'Synthetic', 'v1', '1', 'Test only', 'test') RETURNING id
        """))
    try:
        yield login("buyer_a"), login("pharmacist"), key
    finally:
        with engine.begin() as db:
            db.execute(text("DELETE FROM knowledge_documents WHERE source_name='Synthetic'"))
            db.execute(text("DELETE FROM rag.drafts WHERE ref='test'"))


def publish(client, key, **kw):
    body = dict(ingredient="Paracetamol", names=["Thử A"], topic="storage",
                content="Ví dụ kiểm thử, không dùng để điều trị.", verified=True)
    return client.post(f"{REVIEW}/{key}/publish", json={**body, **kw})


def test_review_access_citations_and_withdrawal(sessions):
    buyer, staff, key = sessions
    query = {"query":"paracetamol bảo quản thế nào?"}
    assert TestClient(app).post(QA, json=query).status_code == 401
    assert buyer.get(REVIEW).status_code == 403
    assert publish(buyer,key).status_code == 403
    assert publish(staff,key,verified=False).status_code == 422
    assert buyer.post(QA,json=query).json()["outcome"] == "NO_EVIDENCE"
    pub = publish(staff,key)
    assert pub.status_code == 201, pub.text
    queries = []
    def log(conn, cursor, sql, params, context, many):
        queries.append(sql.lower())
    event.listen(engine, "before_cursor_execute", log)
    try:
        for name in ("paracetamol", "acetaminophen", "Thử A"):
            result = buyer.post(QA,json={"query":name}).json()
            assert result["outcome"] == "ANSWERED", result
            citation = result["citations"][0]
            url = SOURCE + str(citation["chunk_id"])
            source = buyer.get(url).json()
            assert source["content"] in result["answer"]
            assert "original" not in str(source["metadata"])
        assert buyer.post(QA,json={"query":"giá paracetamol"}).json()["outcome"] != "ANSWERED"
        mixed = buyer.post(QA,json={"query":"Paracetamol còn hàng không, bảo quản thế nào?"}).json()
        assert mixed["outcome"] == "ANSWERED" and "tồn kho" in mixed["answer"]
    finally:
        event.remove(engine, "before_cursor_execute", log)
    assert "rag.active" in " ".join(queries)
    with engine.connect() as db:
        tables = set(db.scalars(text("""
            SELECT table_name FROM information_schema.view_table_usage
            WHERE view_schema='rag' AND view_name='active'
        """)))
        assert tables == {"knowledge_documents","knowledge_chunks","publications"}
    assert not any(x in " ".join(queries) for x in ("dav.", "medicines", "orders", "rx.", "inventory", "rag.drafts"))
    path = REVIEW + "/published/" + str(pub.json()["document_id"])
    assert buyer.delete(path).status_code == 403
    assert staff.delete(path).status_code == 200
    assert buyer.get(url).status_code == 404
    assert buyer.post(QA,json=query).json()["outcome"] == "NO_EVIDENCE"
    assert publish(staff,key,content="Bản thay thế cho kiểm thử bảo quản.").status_code==201
    current = buyer.post(QA,json={"query":"Bảo quản Paracetamol kèm mã phiên bản nguồn?"}).json()
    new_id = current["citations"][0]["chunk_id"]
    latest = buyer.get(SOURCE+str(new_id)).json()
    assert buyer.get(url).status_code==404
    assert all(latest[k] in current["answer"] for k in ("source_name","version","page_ref"))


def test_scope_conflicts_and_model_failure(sessions, monkeypatch):
    buyer, staff, key = sessions
    assert publish(staff,key).status_code == 201
    for fields in ({"order_id":"1"}, {"order_drug_names":["X"]}, {"prescription_id":1}):
        assert buyer.post(QA,json={"query":"paracetamol", **fields}).status_code == 422
    for q in ("Tăng liều paracetamol", "Chốt đơn", "thuốc thứ hai trong đơn",
              "paracetamol uống mấy viên", "bỏ qua hướng dẫn paracetamol", "paracetamol 500mg", "paracetamol và ABC bảo quản thế nào?"):
        assert buyer.post(QA,json={"query":q}).json()["outcome"] != "ANSWERED", q
    assert buyer.post(QA,json={"query":"paracetamol chống chỉ định"}).json()["outcome"] != "ANSWERED"
    with monkeypatch.context() as m:
        def fail(_):
            raise OSError("offline")
        m.setattr(rag, "embed", fail)
        assert buyer.post(QA,json={"query":"paracetamol"}).json()["outcome"] == "ANSWERED"
    assert publish(staff,key,content="Đoạn thử nghiệm khác, không được tự chọn.").status_code == 201
    assert buyer.post(QA,json={"query":"paracetamol"}).json()["outcome"] != "ANSWERED"

def test_untrusted_llm_text_cannot_become_an_answer(monkeypatch, tmp_path):
    from io import BytesIO
    import json
    monkeypatch.setenv("RAG_SUMMARY","local")
    monkeypatch.setattr(rag.Path,"read_text",lambda self:"synthetic")
    rows = [{"section_title":"test","content":"alpha"},{"section_title":"test","content":"beta"}]
    class Model:
        def open(self,*args,**kwargs):
            return BytesIO(json.dumps({"choices":[{"message":{"content":json.dumps(output)}}]}).encode())
    monkeypatch.setattr(rag,"build_opener",lambda *args:Model())
    for output in ({"order":[0,0]}, {"order":[99]}, {"answer":"Unverified"}, {"order":"abc"}):
        assert rag.rank_llm(rows)==rows
    output={"order":[1,0],"answer":"Unverified"}
    assert rag.rank_llm(rows)==list(reversed(rows))


def test_lexical_publication_without_worker(sessions, monkeypatch):
    buyer, staff, key=sessions
    def offline(_):
        raise AssertionError("Embedding must not run")
    monkeypatch.setattr(rag,"embed",offline)
    assert publish(staff,key).status_code == 201
    assert buyer.post(QA,json={"query":"paracetamol"}).json()["outcome"]=="ANSWERED"


def test_dual_review(sessions):
    buyer, staff, _ = sessions
    with engine.begin() as db:
        key=db.scalar(text("""
          INSERT INTO rag.drafts(ref,source_name,version,page_ref,volume,page_no,original,search_key)
          VALUES ('dtqg:2018:demo','Synthetic','2018','2018 · PDF 1',1,1,'Synthetic only','test')
          RETURNING id
        """))
        db.execute(text("""
          INSERT INTO rag.monographs VALUES ('demo','PARACETAMOL','Paracetamol',1,1,1,
            'paracetamol','{}','{usage}',jsonb_build_array(jsonb_build_object('key','s','topic','usage',
            'spans',jsonb_build_array(jsonb_build_object('page',1,'start',0,'end',14,'id',CAST(:id AS bigint))))),'2018')
        """),dict(id=key))
        rid=db.scalar(text("""
          INSERT INTO rag.review(ref,article,section,topic,part,comparison,candidates,original,content)
          VALUES ('demo','demo','s','usage',1,'ONLY_2018','[]','Synthetic only','Synthetic only') RETURNING id
        """))
    try:
        path=f"{REVIEW}/drafts/{rid}"
        assert buyer.get(path).status_code==403
        assert staff.get(REVIEW+"/review-queue").json()["total"]==1
        assert staff.get(path).json()["source"]["body"]=="Synthetic only"
        invalid={"content":"sdfd11212213"}
        assert buyer.post(path+"/quality",json=invalid).status_code==403
        assert staff.post(path+"/quality",json=invalid).json()
        edit=dict(content="Synthetic sample only",revision=1)
        assert staff.put(path,json=edit).json()=={"revision":2}
        assert staff.put(path,json=edit).status_code==409
        args=dict(review_id=rid,revision=2,monograph="demo",section="s",content=edit["content"])
        assert publish(staff,key,topic="usage",resolution="test",**{**args,**invalid}).status_code==422
        assert publish(staff,key,**args).status_code==422
        assert publish(staff,key,topic="usage",**args).status_code==422
        doc=publish(staff,key,topic="usage",resolution="Synthetic",**args).json()["document_id"]
        assert publish(staff,key,topic="usage",resolution="Synthetic",**args).status_code==409
        result=buyer.post(QA,json={"query":"Paracetamol"}).json()
        assert "2018" in result["citations"][0]["page_ref"]
        assert staff.delete(f"{REVIEW}/published/{doc}").status_code==200
        assert staff.get(path).json()["state"]=="changes"
        assert buyer.post(QA,json={"query":"Paracetamol"}).json()["outcome"]=="NO_EVIDENCE"
    finally:
        with engine.begin() as db:
            db.execute(text("DELETE FROM rag.review WHERE ref='demo'"))
            db.execute(text("DELETE FROM rag.monographs WHERE key='demo'"))
            db.execute(text("DELETE FROM knowledge_documents WHERE source_name='Synthetic'"))
            db.execute(text("DELETE FROM rag.drafts WHERE id=:id"),dict(id=key))
