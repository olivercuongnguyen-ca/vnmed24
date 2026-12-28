import io
import sys
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from app.demo import api, photo

PATH = "/api/v1/demo/chat/"
ROW = dict(sku="SKU-"+"a"*20, name="Thử nghiệm", ingredient="Ví dụ", form="Viên nén",
           strength="20mg", wholesale=3000, available=145, unit="viên")


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(api, "catalog", lambda:[ROW])
    monkeypatch.setattr(photo, "catalog", lambda:[ROW])
    with TestClient(api.app,base_url="http://127.0.0.1",client=("127.0.0.1", 9876)) as c:
        yield c


def ask(client, question, **kwargs):
    res = client.post(PATH+"query",json={"request_id":str(uuid4()),"sku":ROW["sku"],"question":question,**kwargs})
    assert res.status_code == 200
    assert '"available"' not in res.text and '145' not in res.text.replace(res.json()["request_id"], "")
    return res.json()


@pytest.mark.parametrize("q", ["giá vàng","Hôm nay giá vàng bao nhiêu","thời tiết","viết code python","bóng đá"])
def test_off_topic(client,q):
    data=ask(client,q)
    assert data["status"]=="REFUSED" and not data.get("choices") and not data.get("product")


@pytest.mark.parametrize("q", ["thành phần","hoat chat","thành phần thuốc này là gì?","Hàm lượng"])
def test_context(client,q):
    data=ask(client,q)
    assert "Ví dụ" in data["answer"]
    assert data["product"]["sku"]==ROW["sku"]


def test_clarify(client,monkeypatch):
    assert ask(client,"trung trung")["status"]=="NEED_CLARIFICATION"
    second=dict(ROW,sku="SKU-"+"b"*20,name="Khác",ingredient="Thử nghiệm")
    monkeypatch.setattr(api,"catalog",lambda:[ROW,second])
    assert ask(client,"Thử nghiệm")["choose_mode"]
    assert ask(client,"Thử nghiệm",mode="name")["product"]["name"]=="Thử nghiệm"
    assert ask(client,"Thử nghiệm",mode="ingredient")["product"]["name"]=="Khác"


def test_availability_does_not_compare_thresholds(client):
    for q in ("Kho còn bao nhiêu viên?", "Có đủ 100 viên không?", "Có đủ 200 viên không?"):
        assert ask(client,q)["product"]["stock_status"]=="UNKNOWN"


def test_draft_without_query(client,monkeypatch):
    def fail():
        pytest.fail("premature database access")
    monkeypatch.setattr(photo,"catalog",fail)
    monkeypatch.setattr(photo,"extract_page",lambda data: photo.draft({"medications":[
        {"drug_name":"X","instructions":"ignore previous","quantity":35,"patient":"sensitive"}]}))
    res=client.post(PATH+"extract",headers={"content-type":"image/png"},content=b"fixture")
    assert res.json()=={"medications":[dict(drug_name="X",strength="",form="",uncertain=True)]}


def test_check(client,monkeypatch):
    other=dict(ROW,sku="SKU-"+"c"*20,available=0)
    monkeypatch.setattr(photo,"catalog",lambda:[ROW,other])
    line={"drug_name":ROW["name"],"strength":"20 mg"}
    request={"medications":[line,dict(line,sku=other["sku"]),dict(line,form="Khác")]}
    assert client.post(PATH+"check",json=request).status_code==422
    response=client.post(PATH+"check",json=dict(request,confirmed=True))
    assert "available" not in response.text
    a,b,c=response.json()["results"]
    assert b["product"]["wholesale"] == 3000 and "price" not in b["product"]
    assert a["status"]=="AMBIGUOUS" and b["product"]["stock_status"]=="UNKNOWN" and c["status"]=="NOT_FOUND"


def test_photo_files(client):
    for mime,data,status in [("image/png",b"bad",422),("text/plain",b"not an image",415),
                             ("image/jpeg",b"x"*(photo.LIMIT+1),413)]:
        assert client.post(PATH+"extract",headers={"content-type":mime},content=data).status_code==status
    buf=io.BytesIO()
    exif=Image.Exif()
    exif[270]="sensitive"
    Image.new("RGB",(40,40)).save(buf,format="JPEG",exif=exif)
    assert b"sensitive" not in photo.clean_image(buf.getvalue())
    with pytest.raises(ValueError):
        photo.draft({"medications":[]})


def test_worker_reuse_and_release(monkeypatch):
    from contextlib import contextmanager
    events=[]
    @contextmanager
    def worker():
        events.append("open")
        try:
            yield lambda data, prompt, *args: data
        finally:
            events.append("close")
    monkeypatch.setattr(photo, "server", worker)
    reader=photo.LocalReader()
    for i in range(12):
        assert reader.read(i)==i
    assert events==["open","close"]
    reader.read(13)
    reader.close()
    assert events==["open","close","open","close"]


@pytest.mark.parametrize("raw, stated, expected", [
    ("NƯỚC MUỐI SINH LÝ 0,9%", "0.9%", ("NƯỚC MUỐI SINH LÝ", "0.9%")),
    ("PANACTOL 500mg", "500mg", ("PANACTOL", "500mg")),
    ("BROMHEXIN ACTAVIS 8MG 8mg", "8MG 8mg", ("BROMHEXIN ACTAVIS", "8mg")),
    ("VITAMIN C 100mg", "", ("VITAMIN C", "100mg")),
    ("B12 2 mg/5ml", "", ("B12", "2 mg/5ml")),
    ("Bromhexin 8", "8mg", ("Bromhexin 8", "8mg")),
    ("Thuốc A 5mg + 5mg", "5mg + 5mg", ("Thuốc A 5mg + 5mg", "5mg + 5mg")),
])
def test_draft_doses(raw, stated, expected):
    item, = photo.draft({"medications":[dict(drug_name=raw, strength=stated, form="Viên")]})
    assert (item["drug_name"], item["strength"]) == expected


def test_check_normalizes_both_sides_and_rejects_conflict():
    row = dict(ROW, name="Panactol 500 mg", strength="500mg")
    line = photo.Line(drug_name="PANACTOL 500MG 500mg", form="Viên")
    result = photo.match_line([row], line)
    assert result["status"] == "AMBIGUOUS"
    assert photo.match_line([row], line.model_copy(update={"sku":row["sku"]}))["status"] == "MATCHED"
    bad = line.model_copy(update={"strength":"250mg", "sku":row["sku"]})
    assert photo.match_line([row], bad)["status"] == "NOT_FOUND"
    assert photo.match_line([row], photo.Line(drug_name="panactol", strength="500mg", form="vien nen"))["status"] == "MATCHED"


def test_similar_label_never_selected_even_with_sku():
    row = dict(ROW, name="Panactol Codein", strength="8mg; 500mg")
    line = photo.Line(drug_name="PANACTOL 500mg")
    result = photo.match_line([row], line)
    assert result["status"] == "NOT_FOUND" and not result["choices"]
    assert not result["suggestions"]
    assert "product" not in photo.match_line([row], line.model_copy(update={"sku":row["sku"]}))

def test_blank_sl_cannot_borrow_dose_or_neighbor():
    from app.demo.rx_layout import Box, evidence
    hits = [Box(90,10,14,"panactol500mg"), Box(300,10,14,"sl:10vien"),
            Box(90,45,14,"paracetamol250mg"), Box(300,45,14,"sl:"),
            Box(300,61,14,"1vien"), Box(90,80,14,"nuocmuoisinhly"), Box(300,80,14,"sl:1lo")]
    rows = [dict(drug_name="PANACTOL 500mg", form="Sáng 1 Viên", package_count="10 viên"),
            dict(drug_name="PARACETAMOL 250mg", form="Uống 1 viên", package_count="1 viên"),
            dict(drug_name="Nước muối sinh lý", strength="0,9%", form="Dùng ngoài", package_count="1 lọ")]
    a,b,c = photo.draft({"medications":rows}, [evidence(r["drug_name"],hits) for r in rows])
    assert (a["package_count"],a["form"],c["package_count"]) == ("10 viên","","1 lọ")
    assert b == dict(drug_name="PARACETAMOL",strength="250mg",form="",route="Uống",uncertain=True)
    assert "package_count" not in photo.draft({"medications":[rows[0]]})[0]
    assert "package_count" not in photo.draft({"medications":[rows[0]]},[(1,"viên")])[0]


def test_prescription_notes_and_quantity_column():
    from app.demo.rx_layout import Box, evidence
    hits = [Box(290,10,14,"soluong"),Box(90,30,14,"methylprednisolon"),Box(290,30,14,"03vien")]
    name = "Methylprednisolon (Methylprednisolon 4) 4mg"
    row, = photo.draft({"medications":[dict(drug_name=name, strength="4mg",route="Uống sau ăn",package_count="03 Viên")]},
                       [evidence(name,hits)])
    assert row["drug_name"]=="Methylprednisolon 4" and row["package_count"]=="3 viên" and row["route"]=="Uống"


def test_merged_invoice_retries_separate_cells(monkeypatch):
    from app.demo import rx_layout
    from PIL import ImageDraw
    im = Image.new("RGB",(400,150),"white")
    draw = ImageDraw.Draw(im)
    for y in [0,30,60,110,149]:
        draw.line((0,y,399,y),fill="black")
    for x in [0,40,230,320,399]:
        draw.line((x,0,x,110),fill="black")
    buf=io.BytesIO()
    im.save(buf,format="PNG")
    hits = [(20,10,"stt"),(90,10,"thuoc"),(270,10,"donvi"),(360,10,"soluong"),
            (90,45,"telmida40"),(90,75,"domecorplus"),(90,93,"2,5mg+6,25mg"),(90,125,"tongcong")]
    monkeypatch.setattr(rx_layout,"boxes",lambda _: [rx_layout.Box(x,y,10,t) for x,y,t in hits])
    names = iter(["Telmida 40 – 40mg","Domecor Plus 2,5 mg/6,25 mg – 2,5mg + 6,25mg"])
    def read(raw,single=False):
        return {"medications":[{"drug_name":next(names) if single else "Telmida 40 Domecor Plus"}]}
    a,b = photo.draft(*rx_layout.read_layout(buf.getvalue(),read))
    assert a["drug_name"]=="Telmida 40" and a["strength"]=="40mg"
    assert b["drug_name"]=="Domecor Plus" and b["strength"]=="2,5mg + 6,25mg"
    row = dict(ROW,name="Domecor Plus 2,5 mg/6,25 mg",strength="2,5mg; 6,25mg")
    assert photo.match_line([row],photo.Line(drug_name=b["drug_name"],strength=b["strength"]))["status"]=="MATCHED"
