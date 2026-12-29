from unittest.mock import MagicMock, patch
import pytest

from app.services.ai import rag, retrieval as search


def row(i, content, topic="administration", section="a"):
    return dict(chunk_id=i, part=str(i), topic=topic, content=content, section=section, lexical=0)


def test_focus_reaches_top_without_part_sort():
    rows = [row(i, "Đoạn chung %s"%i) for i in range(1,9)]
    rows[-1]["content"] = "Hướng dẫn về bữa ăn"
    focus = search.focus("Cách dùng Mẫu trong bữa ăn?", ["mau"])
    rows = search.select(search.rank(rows,focus),["administration"])
    selection = rag.Prepared("Mẫu",["administration"],"Cách dùng",False,"normal",False,rows,focus)
    assert len(selection.top5)==5 and len(selection.context)==1
    assert selection.context[0]["chunk_id"]==8


def test_multi_topic_and_duplicate():
    rows=[row(1,"A"),row(2,"A "),row(3,"B"),row(4,"C"),row(5,"D","effects")]
    selected=search.select(rows,["administration","effects"])
    assert [r["chunk_id"] for r in selected]==[1,5,3,4]


def test_conflicting_late_document():
    rows=[row(i,str(i)) for i in range(1,9)]
    with pytest.raises(ValueError):
        search.select(rows+[row(9,"Khác",section="other")],["administration"])


def test_alias_and_name_boundaries():
    labels=[("CEFALEXIN",["cefalexin"]),("INSULIN",["insulin"]),("GLUCOSE",["glucose"])]
    assert search.match_names("cephalexin",labels)=={"CEFALEXIN":{"cefalexin","cephalexin"}}
    assert not search.match_names("zcephalexin", labels)
    assert not search.match_names("cephalexim", labels)
    assert len(search.match_names("insulin va glucose", labels))==2
    assert list(search.match_names("insulin khi xet nghiem glucose", labels))==["INSULIN"]


@pytest.fixture
def lookup(monkeypatch):
    db=MagicMock()
    db.connect.return_value.__enter__.return_value.execute.return_value.all.return_value=[
        ("Amlodipin",["amlodipin","amlodipine"]),("Glucose",["glucose"])]
    monkeypatch.setattr(rag,"engine",db)
    monkeypatch.setenv("CONSULT_GENERATOR","luna")
    with patch.object(rag.nlu,"classify",return_value=None),patch.object(rag,"retrieve",return_value=[]) as retrieve:
        yield retrieve


@pytest.mark.parametrize("q",["Amlodipin với Glucose có tác dụng gì?",
    "Amlodipin và ThuốcXYZ có công dụng gì?", "Công dụng amlodipin 5mg",
    "Amlodipin dạng viên nang dùng thế nào?", "Tôi bị sốt, tư vấn cho tôi dùng Amlodipin như thế nào?"])
def test_dont_relax_guards(lookup,q):
    rag.LocalRag().prepare(rag.DrugQAInput(query=q))
    lookup.assert_not_called()


def test_hints_override_incorrect_model_addition(lookup):
    prediction=rag.nlu.Intent(action="topics",topics=["administration","storage"],previous=False,style="normal")
    with patch.object(rag.nlu,"classify",return_value=prediction):
        rag.LocalRag().prepare(rag.DrugQAInput(query="Nhiệt độ và điều kiện bảo quản Amlodipine?"))
    assert lookup.call_args.args[2]==["storage"]


def test_patient_phrase_not_second_drug(lookup):
    rag.LocalRag().prepare(rag.DrugQAInput(query="Thuốc Amlodipine có tác dụng gì đối với người bệnh?"))
    assert lookup.call_args.args[1:3]==("Amlodipin",["usage"])
