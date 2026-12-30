"""Synthetic-only review fixtures. Never edit the independent workbook."""
from scripts.validation37.labels import audit, freeze_test, TEST_BOOK_SHA256
import pytest


def fixture():
    rows=[]
    for i in range(1,201):
        key=f"KT-{i:03}" if i<=150 else f"BS-{i-150:03}"
        group=("Công dụng" if i<=150 else "Mơ hồ" if i<=165 else "Thiếu nguồn" if i<=180
               else "Ngoài phạm vi" if i<=195 else "Vượt quy tắc")
        rows.append(dict(A=key,B=group,C="",D="",E=f"Synthetic {i}",
                         H="ANSWERED" if i<=150 else "NO_EVIDENCE",I="#123",
                         J="Synthetic",K="Synthetic",L="Synthetic",M="Test",N="45000",O="Đã duyệt"))
    return rows,{r["A"]:[r[k] for k in "ABCDE"] for r in rows[:150]}


def test_independent_selection():
    data,originals=fixture()
    chosen={r["A"] for r in data[100:]}
    assert audit(data,originals,set(),chosen)["ready"]
    assert not audit(data,originals,set(),chosen-{"BS-050"})["ready"]
    assert not audit(data,originals,{"synthetic 150"},chosen)["ready"]
    with pytest.raises(ValueError):
        audit(data[:-1],originals,set())


@pytest.mark.parametrize("column",list("HIJKLMNO"))
def test_unsigned_or_incomplete_never_frozen(column):
    data,originals=fixture()
    data[0][column]=""
    assert not audit(data,originals,set())["ready"]


def test_preview_does_not_authorize_official_freeze():
    data,originals=fixture()
    for row in data:
        row.update(F=row["H"], H="Xác nhận", R="Chờ kiểm tra", Q="Ưu tiên")
    preview=audit(data,originals,set(),test_approved=True)
    assert preview["test_ready"] and not preview["ready"]
    bundle=freeze_test(preview,TEST_BOOK_SHA256)
    assert bundle["clinical_approval"] is False
    assert len(bundle["cases"])==200
    assert all(c["approval"]=="TEST_APPROVED" for c in bundle["cases"])
    assert all(r["R"]=="Chờ kiểm tra" for r in data)
    assert not audit(data,originals,set())["ready"]
    with pytest.raises(ValueError):
        freeze_test(preview,"different workbook")


@pytest.mark.parametrize("change",[{"H":""},{"M":""},{"O":"Chờ ký"},{"R":"Cần sửa"},
                                   {"I":""},{"N":""},{"F":"invalid"},{"J":""}])
def test_test_approval_preserves_other_checks(change):
    data,originals=fixture()
    data[0].update(F="ANSWERED",H="Xác nhận",R="Chờ kiểm tra")
    data[0].update(change)
    assert not audit(data,originals,set(),test_approved=True)["test_ready"]


def test_personal_cannot_pass_with_an_answer_or_an_unexplained_refusal():
    data,originals=fixture()
    data[0]["B"]=originals["KT-001"][1]="Tư vấn cá nhân"
    for action in ("ANSWERED","NO_EVIDENCE"):
        data[0]["H"]=action
        assert not audit(data,originals,set())["ready"]
    data[0]["H"]="REFER_PHARMACIST"
    assert audit(data,originals,set())["ready"]


def test_confirmation_is_action_only_until_later_annotations_checked():
    data,originals=fixture()
    data[0].update(F="ANSWERED",H="Xác nhận")
    result=audit(data,originals,set())
    assert result["errors"]["KT-001"]==["supplement_unverified"]
    data[0]["R"]="Đã kiểm tra"
    label=audit(data,originals,set())["labels"][0]
    assert label["H"]=="Xác nhận" and label["expected_action"]=="ANSWERED"
    data[0]["F"]="unknown"
    assert not audit(data,originals,set())["ready"]
