"""Synthetic OCR only. No professional material is published by these tests."""
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.db import engine
from app.main import app
from app.seed_demo import seed
from app.monographs import segment, rebuild


def pages(*strings):
    return [dict(id=i, volume=1, page_no=i, original=s) for i,s in enumerate(strings,1)]


A = "ALPHA\nTên chung quốc tế: Alfa.\nMã ATC: A01.\nLoại thuốc: A."
B = "BETA\n(Tên phụ)\nTên chung quốc tế: Beta.\nMã ATC: B01."
END = "Cập nhật lần cuối: 2021."


def test_page_boundary_and_two_monographs():
    source = pages(A+"\nChỉ định\nMột", "đoạn tiếp.\nChống chỉ định\nHai\n"+END+"\n"+B+"\nThận trọng\nBa\n"+END)
    a,b = segment(source)
    assert (a["title"], b["title"]) == ("ALPHA","BETA")
    assert "alfa" in a["search_key"]
    use = next(s for s in a["sections"] if s["topic"]=="usage")
    assert [p["page"] for p in use["spans"]]==[1,2]
    assert "đoạn tiếp." in materialize(source,use)
    assert "Hai" not in materialize(source,use)
    assert "BETA" not in "".join(materialize(source,s) for s in a["sections"])
    assert "Hai" not in "".join(materialize(source,s) for s in b["sections"])
    assert any(s["topic"]=="contra" for s in a["sections"])
    assert b["sections"][-1]["topic"]=="warnings"


def materialize(source, section):
    return "\n".join(source[s["page"]-1]["original"][s["start"]:s["end"]] for s in section["spans"])


def test_fallback_boundaries():
    a,b=segment(pages(A+"\nChỉ định\nKhông phải BETA.\n"+B+"\nTương tác thuốc\nKiểm tra."))
    assert a["flags"] and b["flags"]
    assert b["sections"][-1]["topic"] == "interactions"
    left,right=pages(A+"\nChỉ định\nMột", "Đoạn chưa rõ\n"+B+"\n"+END)
    right["page_no"]=4
    a,b=segment([left,right])
    assert a["last_page"]==1 and a["flags"]
    assert segment(pages("MỤC LỤC\nChỉ định\nKhông có tên thuốc."))==[]


def test_published_separation_and_access(monkeypatch):
    assert engine.url.database=="vnmed24_test"
    seed()
    client=TestClient(app)
    url="/api/v1/knowledge/monographs"
    assert client.get(url).status_code==401
    client.post("/api/v1/sessions",json={"username":"buyer_a"})
    assert client.get(url).status_code==403
    client.post("/api/v1/sessions",json={"username":"pharmacist"})
    from app.services.ai import rag
    monkeypatch.setattr(rag,"embed",lambda _: [1.0]+[0.0]*1023)
    try:
        with engine.begin() as db:
            for n,body in enumerate([A+"\nChỉ định\nĐầu", "Tiếp\n"+END],118):
                db.execute(text("""
                    INSERT INTO rag.drafts(ref,source_name,version,page_ref,volume,page_no,original,search_key)
                    VALUES (:ref,'Test DT','2022',:ref,1,:n,:body,'test')
                """),dict(ref=f"dtqg:2022:1:{n}",n=n,body=body))
            rebuild(db)
            rebuild(db)
            assert db.scalar(text("SELECT count(*) FROM rag.monographs"))==1
            assert db.scalar(text("SELECT count(*) FROM rag.active"))==0
        found=client.get(url,params={"q":"alfa","topic":"usage"}).json()
        assert found["total"]==1
        item=found["items"][0]
        detail=client.get(url+"/"+item["key"]).json()
        section=next(s for s in detail["sections"] if s["topic"]=="usage")
        assert len(section["spans"])==2 and "Tiếp" in section["body"]
        publish=f"/api/v1/knowledge/{section['spans'][0]['id']}/publish"
        payload=dict(ingredient="Alpha",topic="usage",content="Đoạn mô phỏng không dùng thực tế.",verified=True,
                     monograph=item["key"],section=section["key"])
        assert client.post(publish,json={**payload,"section":"invalid"}).status_code==422
        assert client.post(publish,json=payload).status_code==201
        with engine.connect() as db:
            assert "118–119" in db.scalar(text("SELECT page_ref FROM rag.active WHERE active_ingredient='Alpha'"))
    finally:
        with engine.begin() as db:
            db.execute(text("DELETE FROM knowledge_documents WHERE source_name='Test DT'"))
            db.execute(text("DELETE FROM rag.monographs WHERE title='ALPHA'"))
            db.execute(text("DELETE FROM rag.drafts WHERE source_name='Test DT'"))


def test_repeated_scans_and_resumption():
    filler=" ".join("term"+str(n) for n in range(150))
    src=pages(A+"\nChỉ định\n"+filler, A+"\nChỉ định\n"+filler,"Tiếp theo\n"+END)
    article,=segment(src)
    assert "nghi trùng" in " ".join(article["flags"])
    assert [s["page"] for s in article["sections"][-1]["spans"]]==[1,3]
    src=pages(A+"\nChỉ định\nTrước",filler,"Không rõ thuốc",filler,B+"\n"+END)
    a,b=segment(src)
    assert a["last_page"]==1 and b["first_page"]==5


def test_clipped_ocr_and_gaps_between_books():
    original=pages(A+"\nChỉ định\nĐầu",B.replace("Tên chung","ên chung")+"\n"+END)
    original[1]["volume"]=2
    a,b=segment(original)
    assert a["volume"]==1 and a["last_page"]==1
    assert b["volume"]==2 and b["title"]=="BETA" and b["flags"]
