import os
import sys
from pathlib import Path
from uuid import uuid4

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from app.demo import api, dav_rank, rx_match
from app.demo.catalog import catalog
from app.demo.dav_terms import concentration
from app.demo.photo import Line, match_line


def salt(sku, **kwargs):
    row = dict(sku="SKU-" + str(sku)*20, name="Natri clorid 0,9%", strength="9mg",
               ingredient="Mỗi 1 ml dung dịch chứa: Natri clorid 9mg", form="Dung dịch nhỏ mũi",
               packaging="Lọ 10ml", unit="lọ", registration="TEST-1", manufacturer="Test",
               wholesale=1200, declared_at="2026-01-01", source_id=sku)
    return dict(row, **kwargs)


@pytest.mark.parametrize("amount", ["0,9%", "0.9% (w/v)", "9mg/ml", "900mg/100ml", "0,9g/100ml"])
def test_units(amount):
    assert concentration(amount, True) == 9
    assert concentration("9mg", True) is None
    assert concentration("0.9%") is None
    assert concentration("0,9% (w/w)", True) is None


@pytest.mark.parametrize("name", ["NaCl", "nước muối sinh lý", "Natri chlorid", "Sodium chloride"])
def test_synonym_requires_confirmation(name):
    rows = [salt(1), salt(2, unit="chai", form="Truyền tĩnh mạch"),
            salt(3, ingredient="Natri clorid 9mg + X 5mg"), salt(4, strength="3%")]
    line = Line(drug_name=name, strength="0.9%", form="1 Lọ")
    result = match_line(rows, line)
    assert result["parsed"]["quantity"] == 1 and result["parsed"]["unit"] == "lọ"
    assert result["status"] == "AMBIGUOUS"
    assert [c["sku"] for c in result["choices"]] == [rows[0]["sku"]]
    assert match_line(rows, line.model_copy(update={"sku":rows[1]["sku"]}))["status"] == "NOT_FOUND"


def test_duplicate_declarations_and_chat(monkeypatch):
    monkeypatch.setattr(rx_match, "nearby", lambda _: {})
    rows = [salt(1), salt(2, packaging=", lọ 10 ml,", wholesale=1500)]
    monkeypatch.setattr(api, "catalog", lambda: rows)
    q = api.Query(question="Giá nước muối sinh lý 0,9% 1 lọ", request_id=uuid4())
    result = api.query(q)
    choice, = result["choices"]
    assert len(choice["variants"]) == 2
    chosen = api.query(q.model_copy(update=dict(confirm_choice=True, sku=rows[1]["sku"])))
    assert chosen["product"]["wholesale"] == 1500


def test_dense_and_fuzzy_are_only_suggestions(monkeypatch):
    row = salt(1, name="Betmiga", strength="50mg", ingredient="Mirabegron")
    monkeypatch.setattr(dav_rank, "nearby", lambda _: {"Betmiga":.95})
    result = match_line([row], Line(drug_name="Betmga 50mg"))
    assert result["status"] == "NOT_FOUND" and not result["choices"]
    assert "BGE-M3" in result["suggestions"][0]["reason"]
    assert not match_line([row], Line(drug_name="Betmga 100mg"))["suggestions"]


@pytest.mark.skipif(os.getenv("DAV_CHECK") != "1", reason="Needs indexed local DAV")
def test_real_index_and_rows():
    rows = catalog()
    assert dav_rank.suggest(rows, "Betmga", lambda r: r["strength"] == "50mg")[0]["name"] == "Betmiga 50 mg"
    scores = dav_rank.nearby("Sodium Chloride")
    assert scores["Sodium Chloride"] > .99
    result = match_line(rows, Line(drug_name="SODIUM CHLORIDE", strength="0,9%", form="2 Chai"))
    assert result["parsed"]["quantity"] == 2
    assert all(c["unit"]=="chai" for c in result["choices"])
    items = [c for c in result["choices"] if c["registration"]=="VN-22341-19"]
    assert len(items) == 4
    assert sorted(len(c.get("variants", [])) for c in items) == [0,0,2,2]
    bottles = match_line(rows, Line(drug_name="NƯỚC MUỐI SINH LÝ 0,9% 1 Lọ"))
    assert len(bottles["choices"]) == 4
    assert all(c["unit"]=="lọ" for c in bottles["choices"])


def test_extract_keeps_count_out_of_form():
    from app.demo.photo import draft
    item, = draft({"medications":[dict(drug_name="NaCl", strength="0,9%", form="Nhỏ mũi", package_count="1 Lọ")]}, [(1, "lọ")])
    assert item["route"] == "Nhỏ mũi" and item["form"] == ""
    assert item["package_count"] == "1 lọ"


def test_chat_route_and_concentration(monkeypatch):
    rows = [salt(1, packaging="Lọ nhỏ mũi 10ml"), salt(2, packaging="Lọ xịt mũi 50ml")]
    monkeypatch.setattr(api, "catalog", lambda:rows)
    result = api.query(api.Query(question="NaCl 0,9% nhỏ mũi 1 lọ", request_id=uuid4()))
    assert result["status"] == "NEED_CLARIFICATION"
    assert [item["sku"] for item in result["choices"]] == [rows[0]["sku"]]
    for text in ["NaCl 9mg", "NaCl 3%", "Nước muối sinh lý 3%"]:
        assert not api.query(api.Query(question=text, request_id=uuid4()))["choices"]


def test_other_alias_and_mass_per_volume():
    row = salt(1, name="Example", ingredient="Paracetamol", strength="100mg/5ml")
    match = match_line([row], Line(drug_name="Acetaminophen 20mg/ml"))
    assert match["status"] == "AMBIGUOUS" and match["choices"][0]["sku"] == row["sku"]

def test_external_route_ranking_and_sku_guard(monkeypatch):
    monkeypatch.setattr(rx_match, "nearby", lambda _: {})
    broad = salt(1, form="Dung dịch dùng ngoài", unit="chai", packaging="Chai 500ml")
    exact = salt(2, form="Dùng ngoài", unit="chai", packaging="Chai 100ml")
    injection = salt(3, form="Dung dịch tiêm truyền", unit="chai")
    rows = [broad, injection, exact, salt(4)]
    line = Line(drug_name="NaCl 0,9%", form="Dùng ngoài 2 chai")
    result = match_line(rows, line)
    assert result["status"] == "AMBIGUOUS"
    assert [x["sku"] for x in result["choices"]] == [exact["sku"], broad["sku"]]
    assert not result["suggestions"]
    for sku in [injection["sku"], salt(4)["sku"]]:
        assert "product" not in match_line(rows, line.model_copy(update={"sku":sku}))
    line = Line(drug_name="Nước muối sinh lý 0,9% dùng ngoài 1 lọ")
    result = match_line(rows, line)
    assert not result["choices"] and len(result["suggestions"]) == 1
    assert "product" not in match_line(rows, line.model_copy(update={"sku":salt(4)["sku"]}))


def test_general_form_needs_confirmation():
    gel = salt(1, name="Example", ingredient="Example", strength="5%", form="Gel dùng ngoài")
    injection = dict(gel, sku=salt(2)["sku"], form="Dung dịch tiêm")
    line = Line(drug_name="Example 5%", form="dung ngoai")
    result = match_line([gel, injection], line)
    assert result["status"] == "AMBIGUOUS" and len(result["choices"]) == 1
    assert result["choices"][0]["sku"] == gel["sku"] and not result["suggestions"]
    assert match_line([gel], line.model_copy(update={"sku":gel["sku"]}))["status"] == "MATCHED"
    assert not match_line([injection], line)["choices"]

@pytest.mark.parametrize("name,amount", [("Paracetamol","250 mg"),("Acetaminophen","0,25g"),("Paracetamolum","250000 µg")])
def test_single_substance_and_amount(monkeypatch,name,amount):
    monkeypatch.setattr(rx_match,"nearby",lambda _: {})
    row = salt(1,name="Brand",strength="250 mg",form="Thuốc cốm",unit="gói",
               ingredient="Mỗi gói chứa: Acetaminophen 250 mg")
    rows = [row, dict(row,sku="SKU-"+"2"*20,name="Paracetamol 500mg",strength="500mg",ingredient="Paracetamol 500mg"),
            dict(row,name="Paracetamol",ingredient="Paracetamol 250mg; Aspirin 250mg"),
            dict(row,name="Paracetamol",ingredient="Mỗi 5 ml chứa: Paracetamol 250mg"),
            dict(row,name="Paracetamol",ingredient="Paracetamol 500mg"),
            dict(row,name="Other",form="Dung dịch tiêm")]
    line = Line(drug_name=name,strength=amount,route="Uống")
    r = match_line(rows,line)
    assert not r["choices"] and [i["name"] for i in r["suggestions"]]==["Brand"]
    assert "Chưa xác minh" in r["suggestions"][0]["reason"]
    assert match_line(rows,line.model_copy(update={"sku":row["sku"]}))["status"]=="NOT_FOUND"
    monkeypatch.setattr(api,"catalog",lambda:rows)
    chat = api.query(api.Query(question=f"{name} {amount} uống",request_id=uuid4()))
    assert [i["name"] for i in chat["suggestions"]]==["Brand"]


def test_volume_evidence_and_strength_conflict():
    row = salt(1,name="Brand",strength="250 mg",form="Dung dịch uống",
               ingredient="Mỗi 5 ml chứa: Acetaminophen 250 mg")
    assert match_line([row],Line(drug_name="Paracetamol 50mg/ml"))["choices"]
    assert not match_line([row],Line(drug_name="Paracetamol 250 mg"))["choices"]
    assert not rx_match.separate("Paracetamol 0,25g","250mg")[2]
    assert rx_match.separate("Paracetamol 250mg","500mg")[2]


@pytest.mark.skipif(os.getenv("DAV_CHECK") != "1",reason="Needs local DAV")
def test_dav_paracetamol_chat_and_prescription(monkeypatch):
    rows=catalog()
    monkeypatch.setattr(api,"catalog",lambda:rows)
    expected={"Hapacol 250","Nilcox Baby 250 mg","Paracetamol STADA 250 mg"}
    for question in ["Paracetamol 250 mg","Acetaminophen 0,25 g"]:
        result=api.query(api.Query(question=question,request_id=uuid4()))
        assert {c["name"] for c in result["choices"]}==expected
        assert not result.get("suggestions")
    result=match_line(rows,Line(drug_name="PARACETAMOL",strength="250 mg",route="Uống"))
    assert result["parsed"]["quantity"] is None and not result["choices"]
    assert {c["name"] for c in result["suggestions"]}==expected
    pan=match_line(rows,Line(drug_name="PANACTOL 500mg",route="Uống"))
    assert not any("codein" in x["name"].lower() for x in pan.get("suggestions",[]))
