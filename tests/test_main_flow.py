"""Run only against a disposable Docker database with the draft batch imported."""
import os
from uuid import uuid4
from pathlib import Path
from io import BytesIO
import pytest
from sqlalchemy import text
from PIL import Image
from fastapi.testclient import TestClient

pytestmark=pytest.mark.skipif(os.getenv("OMS_ISOLATED_TEST")!="yes",reason="Isolated main AI stack")


def test_main_workflow(monkeypatch):
    from app.main import app
    from app.core.db import engine
    from app.api import oms
    from app.extraction.service import ExtractionService,StubPrescriptionExtractor
    assert engine.url.host=="vnmed24-main-test-db"
    client=TestClient(app)
    uid=uuid4().hex
    sku="SKU-"+uid[:20]
    with engine.begin() as db:
        run=db.scalar(text("INSERT INTO import_runs(fingerprint,report,published_at) VALUES(:s,'{}',now()) RETURNING id"),dict(s=uid))
        med=db.scalar(text("""INSERT INTO medicines(code,name,strength,form,unit,ingredient,run_id)
             VALUES(:s,'Levofloxacin','500mg','Viên nén','viên','Levofloxacin 500mg',:r) RETURNING id"""),dict(s=uid,r=run))
        db.execute(text("INSERT INTO medicine_skus VALUES(:s,:m,'Hộp','viên')"),dict(s=sku,m=med))
        db.execute(text("INSERT INTO medicine_prices VALUES(:s,123,now())"),dict(s=sku))
        db.execute(text("INSERT INTO medicine_sources VALUES(:s,:id,'test',now(),null)"),dict(s=sku,id=med))
        doc=db.scalar(text("""INSERT INTO knowledge_documents(medicine_id,title,source,version,license,source_url,normalized_ingredient)
            VALUES(:m,'Fixture','fixture','1','test','https://example.test','levofloxacin') RETURNING id"""),dict(m=med))
        db.execute(text("INSERT INTO knowledge_chunks(document_id,topic,body) VALUES(:d,'storage','')"),dict(d=doc))
    def login(name):
        email=name+"@example.test"
        response=client.post("/api/v1/auth/login",json=dict(email=email,password=Path("/credentials/"+email+".txt").read_text()))
        return {"Authorization":"Bearer "+response.json()["token"]}
    a,b,p=map(login,["a","b","pharmacist"])
    root="/api/v1/prescriptions"
    assert client.get(root).status_code==401
    monkeypatch.setattr(oms,"get_extraction_service",lambda:ExtractionService(oms.storage,StubPrescriptionExtractor()))
    buf=BytesIO()
    Image.new("RGB",(100,100),"white").save(buf,format="PNG")
    def upload(url):
        res=client.post(url,headers={**a,"Content-Type":"image/png"},content=buf.getvalue())
        assert res.status_code==202,res.text
        return res.json()["id"]
    pid=upload(root)
    path=root+"/"+str(pid)
    assert client.get(path,headers=b).status_code==403
    assert client.get(path+"/image?revision=1",headers=b).status_code==403
    assert "draft" not in client.get(path,headers=a).json()
    def chat(who):
        return client.post("/api/v1/chat/query",headers=who,json=dict(request_id=str(uuid4()),prescription_id=pid,
                            question="Levofloxacin 500mg bảo quản thế nào?"))
    assert chat(b).status_code==403
    assert chat(a).json()["status"]!="ANSWERED"
    v=dict(revision=1,edit_version=0)
    assert client.post(path+"/approve",headers=a,json=v).status_code==403
    assert client.post(path+"/request-info",headers=p,json={**v,"reason":"Thiếu ảnh"}).is_success
    upload(path+"/attachments?revision=1&edit_version=0")
    assert client.post(path+"/approve",headers=p,json=v).status_code==409
    v["revision"]=2
    body=dict(**v,lines=[dict(drug_name="Levofloxacin",strength="500mg",form="Viên nén",sku=sku)])
    assert client.post(path+"/check",headers=p,json=body).json()[0]["status"]=="MATCHED"
    assert client.patch(path+"/draft",headers=p,json=body).is_success
    assert client.patch(path+"/draft",headers=p,json=body).status_code==409
    v["edit_version"]=1
    assert client.post(path+"/approve",headers=p,json=v).is_success
    kb="/api/v1/knowledge/"+str(doc)
    assert client.get("/api/v1/knowledge",headers=a).status_code==403
    res=client.post(kb+"/approve",headers=p,json=dict(edit_version=0,verified=True,medicine_id=med,
                   sections={"storage":"Văn bản kiểm thử bảo quản Levofloxacin, không dùng trong thực tế."}))
    assert res.is_success,res.text
    answer=chat(a).json()
    assert answer["status"]=="ANSWERED" and answer["citations"][0]["source_id"]==str(doc),answer
    assert client.post(kb+"/withdraw?edit_version=1",headers=p).is_success
    assert chat(a).json()["status"]!="ANSWERED"
    assert client.post("/api/v1/auth/logout",headers=a).is_success
    assert client.get(root,headers=a).status_code==401

