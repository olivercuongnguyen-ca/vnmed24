from unittest.mock import patch

import pytest

from app.services.ai import answer_policy, consult, rag


@pytest.mark.parametrize("question", [
    "Mình sốt 38 độ, cho mình xin tên thuốc uống với",
    "Tôi bị sốt, tư vấn thuốc cho tôi",
    "Sốt từ tối qua thì uống gì?",
    "Em đang sốt, uống paracetamol được chứ?",
    "Tôi đang đau đầu, cách dùng Paracetamol cho tôi như nào?",
    "Tôi sốt 39 độ, chọn Paracetamol hay Ibuprofen giúp tôi",
    "Mình đau dạ dày thì nên dùng thuốc nào?",
    "Tư vấn giúp thuốc trị cảm cho mẹ mình",
    "Tôi bị sốt. Chỉ tôi cách dùng paracetamol đi",
    "Tôi đang đau đầu. Paracetamol dùng sao cho trường hợp của tôi?",
    "Tôi uống quá liều Paracetamol rồi, giờ làm gì?",
    "Mình có thể tăng liều Amlodipin được chứ?",
    "Tôi cần đổi thuốc Amlodipin vì bị phù",
    "Tôi muốn dừng Amlodipin, nên làm sao?",
    "Bé nhà tôi đang sốt, cho bé uống thuốc gì?",
    "Tôi bị sốt, bạn kê cho tôi thuốc được không?",
    "Tôi đang mang thai, có thể dùng Paracetamol chứ?",
    "Với bệnh của tôi thì uống Paracetamol bao nhiêu lần một ngày?",
    "Đau đầu và buồn nôn, tôi mắc bệnh gì?",
    "Bệnh của mình có hợp dùng Ibuprofen không?",
    "Toi co the uong thuoc nay duoc ko",
    "Vậy có phù hợp với em không?",
    "Mẹ đang mang thai có dùng được không?",
    "Em muốn dừng thuốc",
    "Toi bi sot, cho xin thuoc"
])
def test_personal_before_any_lookup(question):
    with (patch.object(rag.nlu, "classify") as classify,
          patch.object(rag, "engine") as engine,
          patch.object(consult, "generate") as generate):
        out = rag.LocalRag().answer(rag.DrugQAInput(
            query=question, previous_subject="IBUPROFEN", previous_topic="usage"))
        assert out.outcome == "REFER_PHARMACIST" and not out.citations
        engine.connect.assert_not_called()
        classify.assert_not_called()
        generate.assert_not_called()


@pytest.mark.parametrize("question", [
    "Cho tôi hỏi cách dùng Insulin", "Mình muốn hỏi Ibuprofen là gì?",
    "Giải thích cho em tác dụng phụ của thuốc này",
    "Tác dụng phụ và chống chỉ định của Amlodipin?",
    "Bảo quản Amoxicilin như thế nào?", "Paracetamol dùng để làm gì?",
])
def test_general_information_is_not_treatment(question):
    assert answer_policy.referral(rag.retrieval.normalize_question(question), question) is None


def test_local_semantic_referral_precedes_context():
    prediction = rag.nlu.Intent(action="personal", topics=[], previous=True, style="normal")
    with (patch.object(rag.nlu, "classify", return_value=prediction),
          patch.object(rag, "engine") as engine):
        out = rag.LocalRag().answer(rag.DrugQAInput(
            query="Trường hợp nhà cháu thì sao?", previous_subject="IBUPROFEN"))
        assert out.outcome == "REFER_PHARMACIST"
        engine.connect.assert_not_called()
