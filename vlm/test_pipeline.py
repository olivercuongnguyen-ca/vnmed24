import io
import socket

import pytest

pytest.importorskip("tesserocr", reason="Use the isolated VLM environment")
from PIL import Image

from . import gate, infer, vaipe
from .common import drug, save, sha
from .evaluate import score, validate


def test_unreadable():
    rx = drug(1, drug_name="Mẫu", strength="10 mg", quantity=None)
    rx["unreadable_fields"] = ["quantity"]
    result = validate({"medications":[rx]})
    assert result["requires_pharmacist_review"] and len(result["warnings"])==2
    assert result["medications"][0]["quantity"] is None
    assert score([rx],[dict(rx,quantity=5)])["invented"]==1


@pytest.mark.parametrize("change",[{"quantity":"5 viên"},{"quantity":-2},{"line":2},
                                  {"quantity":True},{"unexpected":1},{"unreadable_fields":["invalid"]}])
def test_schema(change):
    row=drug(1,quantity=5)
    row.update(change)
    assert validate({"medications":[row]})["warnings"]==["INVALID_SCHEMA"]


@pytest.mark.parametrize("box", [[0,0,0,1],[-1,1,1,1],[0,0,1001,1000],[0,0,0.5,3]])
def test_coordinates(box):
    with pytest.raises(ValueError):
        gate.pixels(box,(600,900))


def sample():
    image=Image.new("RGB",(120,200),"white")
    raw=io.BytesIO()
    image.save(raw,format="PNG")
    truth=dict(width=120,height=200,mask_regions=[{"type":"patient_name","bbox":[8,3,110,30]}],
               fields=[{"drug_name":[10,50,110,90]}])
    prediction={"mask_regions":[],"medication_regions":[[0,200,1000,600]],"uncertain":False}
    return raw.getvalue(),truth,prediction


def test_missing_detector_and_overlap(monkeypatch):
    raw,truth,pred=sample()
    with pytest.raises(ValueError):
        gate.redact(raw,dict(pred,uncertain=True))
    with pytest.raises(ValueError):
        gate.redact(raw,dict(pred,medication_regions=[]))
    monkeypatch.setattr(gate,"inspect_ocr",lambda tile:[])
    pred["medication_regions"]=[[0,0,1000,1000]]
    assert gate.audit(raw,pred,truth)[1]["reasons"]==["SENSITIVE_OVERLAP"]
    pred["mask_regions"]=[dict(type="name",bbox=[0,0,1000,300])]
    tile,result=gate.audit(raw,pred,truth)
    assert tile.getpixel((20,20))==(0,0,0)
    assert result["reasons"]==["MEDICATION_LOSS"]


def test_fail_closed(monkeypatch):
    raw,truth,pred=sample()
    def broken(tile):
        raise RuntimeError("OCR unavailable")
    monkeypatch.setattr(gate,"inspect_ocr",broken)
    assert gate.audit(raw,pred,truth)[1]["reasons"]==["OCR_OR_CODE_SCAN_FAILED"]


def test_code_scan():
    import qrcode
    assert "CODE_REMAINS" in gate.inspect_ocr(qrcode.make("TEST-001").convert("RGB"))


def test_hash_review_and_no_network(tmp_path,monkeypatch):
    def offline(*args,**kwargs):
        raise AssertionError("Unexpected outbound call")
    monkeypatch.setattr(socket,"socket",offline)
    for k,v in {"BASE":tmp_path,"PRIVATE":tmp_path/"private","RESULTS":tmp_path/"results"}.items():
        monkeypatch.setattr(gate,k,v)
    raw,truth,pred=sample()
    key="SYN-000-p1"
    path=gate.PRIVATE/"originals"/(key+".png")
    path.parent.mkdir(parents=True)
    path.write_bytes(raw)
    save(gate.PRIVATE/"regions"/(key+".json"),truth)
    decision=gate.PRIVATE/"decisions"/(key+".json")
    save(decision,{"decision":"BLOCK"})
    monkeypatch.setattr(gate,"inspect_ocr",lambda tile:[])
    row=dict(id=key,sha256=sha(raw))
    prediction=dict(locate=pred,version=gate.VERSION,sha256=sha(raw))
    assert gate.check(row,prediction)["decision"]=="BLOCK"
    save(decision,{"decision":"ALLOW"})
    result=gate.check(row,prediction)
    assert result["decision"]=="PENDING"
    with pytest.raises(ValueError):
        gate.mock_api(key)
    gate.approve(key,"tester",result["candidate_sha256"])
    assert gate.mock_api(key)["mock"] is True
    next((tmp_path/"approved").glob("*.png")).write_bytes(b"changed")
    with pytest.raises(ValueError):
        gate.mock_api(key)


def test_held_out_guard(tmp_path,monkeypatch):
    monkeypatch.setattr(infer,"PRIVATE",tmp_path)
    monkeypatch.setattr(infer,"entries",lambda base:[])
    with pytest.raises(FileNotFoundError):
        infer.run(split="evaluation")
    save(tmp_path/"evaluation_review.json",dict(approved=False))
    with pytest.raises(ValueError):
        infer.run(split="evaluation")


def test_vaipe_unpaired():
    sample=[dict(id=1,text="1. Mẫu 10mg",label="drugname",box=[0,0,50,30],mapping=8),
            dict(id=2,text="test",label="other",box=[0,40,60,70])]
    result=vaipe.normalize(sample,100,100)
    assert result["medications"][0]["quantity"] is None
    assert "CHECK_QUANTITY" in result["reasons"]
    assert result["cloud_allowed"] is False
    assert not any("text" in obj for obj in result["regions"])


def test_transport_failure_is_not_a_diagnosis(tmp_path,monkeypatch):
    from contextlib import contextmanager
    png,_,_=sample()
    monkeypatch.setattr(infer,"PRIVATE",tmp_path)
    monkeypatch.setattr(infer,"RESULTS",tmp_path/"results")
    key="SYN-000-p1"
    (tmp_path/"originals").mkdir()
    (tmp_path/"originals"/(key+".png")).write_bytes(png)
    row=dict(document=0,id=key,page=1,sha256=sha(png),split="development")
    monkeypatch.setattr(infer,"entries",lambda base:[row])
    @contextmanager
    def unavailable():
        def fail(*args):
            raise OSError()
        yield fail
    monkeypatch.setattr(infer,"server",unavailable)
    infer.run()
    assert (infer.RESULTS/"raw"/(key+".json")).exists()
    infer.run()
    assert (infer.RESULTS/"transport_errors"/(key+".json")).exists()


def test_do_not_guess_quantity_from_dose():
    result=validate({"medications":[drug(1,drug_name="Mẫu",unit="viên",dose_per_use=2,
                                         frequency_per_day=2,duration_days=5)]})
    assert result["medications"][0]["quantity"] is None
    assert result["warnings"]==["INCOMPLETE_LINE_1"]
