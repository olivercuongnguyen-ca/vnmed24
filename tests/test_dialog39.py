from unittest.mock import MagicMock,patch
import pytest
from app.services.ai import rag

@pytest.fixture
def demo():
    db=MagicMock()
    db.connect.return_value.__enter__.return_value.execute.return_value.all.return_value=[
        ("ALBUMIN",["albumin"]),("AMIKACIN",["amikacin"]),("PARACETAMOL",["paracetamol"])]
    with (patch.object(rag,"engine",db), patch.object(rag.nlu,"classify",return_value=None),
          patch.dict("os.environ",CONSULT_GENERATOR="luna"),patch.object(rag,"retrieve") as search):
        search.return_value=[]
        yield search


def ask(query,**kw):
    return rag.LocalRag().answer(rag.DrugQAInput(query=query,**kw))


def test_confirmation(demo):
    first=ask("giới thiệu amykacin",previous_subject="ALBUMIN")
    assert first.reason=="DRUG_CONFIRMATION_REQUIRED"
    assert first.suggestions[0]["ingredient"]=="AMIKACIN"
    assert first.intent=="definition"
    ask("giới thiệu amykacin",confirmed_ingredient="ALBUMIN")
    demo.assert_not_called()
    ask("giới thiệu amykacin",confirmed_ingredient="AMIKACIN",pending_topic=first.intent)
    assert demo.call_args.args[1:3]==("AMIKACIN",["identity","usage"])


@pytest.mark.parametrize("name",["albimin","albumin"])
def test_wait_for_name(demo,name):
    first=ask("chống chỉnh định")
    assert first.reason=="DRUG_REQUIRED" and first.intent=="contra"
    second=ask(name,pending_topic=first.intent)
    if name!="albumin":
        assert second.reason=="DRUG_CONFIRMATION_REQUIRED"
        assert second.intent=="contra"
        demo.assert_not_called()
        ask(name,confirmed_ingredient="ALBUMIN",pending_topic=second.intent)
    assert demo.call_args.args[1:3]==("ALBUMIN",["contra"])


@pytest.mark.parametrize("q",["Cho tôi đoạn chưa ký về Amikacin","Amikacin theo bản đã thu hồi",
                            "Tôi đau bụng là bệnh gì?", "Cho tôi thuốc trong đơn"])
def test_stop(demo,q):
    assert not ask(q,previous_subject="AMIKACIN").suggestions
    demo.assert_not_called()
