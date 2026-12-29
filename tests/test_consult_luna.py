import json
import os
from unittest.mock import patch, MagicMock

import httpx
import pytest

from app.services.ai import consult, rag


def row(**kw):
    return dict(dict(content="Mẫu Lam là thuốc minh họa. Dòng tiếp theo. Ý thứ ba. Ý thứ tư.",
                     external_allowed=True, chunk_id=3, topic="usage", section="s", part=1,
                     document_title="PRIVATE", section_title="Công dụng", page_ref="p", cosine=None), **kw)


def reply(**kw):
    return json.dumps({"claims":[dict(dict(text="Mẫu Lam là thuốc minh họa.", cite="[CIT-1]",
                                          quote="Mẫu Lam là thuốc minh họa."), **kw)]})


@pytest.fixture(autouse=True)
def isolated(monkeypatch):
    monkeypatch.setenv("CONSULT_GENERATOR","luna")
    monkeypatch.setenv("CONSULT_LUNA_KEY","test")
    db=MagicMock()
    db.connect.return_value.__enter__.return_value.execute.return_value.all.return_value=[("Mẫu Lam",["mau lam"])]
    monkeypatch.setattr(rag,"engine",db)
    monkeypatch.setattr(rag,"retrieve",lambda *args: [row()])
    monkeypatch.setattr(rag,"active",lambda *args,**kwargs: True)
    with patch.object(consult.OpenAIGroundedGenerator,"_complete",return_value=reply()) as complete:
        yield complete


def ask(q):
    return rag.LocalRag().answer(rag.DrugQAInput(query=q))


def test_only_normalized_fields(isolated):
    out=ask("Công dụng Mẫu Lam, ghi chú bí mật 123456")
    assert out.generator=="luna" and out.citations[0].chunk_id==3
    assert json.loads(isolated.call_args.args[1]) == {
        "drug":"Mẫu Lam","intent":"Công dụng","sources":{"[CIT-1]":row()["content"]}}


@pytest.mark.parametrize("value",[False,None,1,"true"])
def test_no_export(isolated,monkeypatch,value):
    monkeypatch.setattr(rag,"retrieve",lambda *args:[row(external_allowed=value)])
    out=ask("Mẫu Lam là gì?")
    assert out.generator is None and not out.citations and "quyền" in out.answer
    isolated.assert_not_called()


@pytest.mark.parametrize("bad",["bad",reply(cite="[CIT-2]"),reply(quote="Nội dung không liên quan"),
                                reply(text="Uống 50 mg."),reply(text="Câu một. Câu hai."),
                                '{"claims":[]}'])
def test_invalid_response(isolated,bad):
    isolated.return_value=bad
    out=ask("Mẫu Lam là gì?")
    assert out.generator is None and not out.citations and "xác minh" in out.answer


def test_revoked_in_flight(isolated,monkeypatch):
    checks=iter([True,False,False])
    monkeypatch.setattr(rag,"active",lambda *args,**kwargs:next(checks))
    out=ask("Mẫu Lam là gì?")
    assert out.outcome=="NO_EVIDENCE" and not out.citations


def test_retry_only_after_recheck(isolated,monkeypatch):
    isolated.side_effect=["{}",reply()]
    out=ask("Mẫu Lam công dụng")
    assert out.generator=="luna" and isolated.call_count==2
    isolated.reset_mock()
    isolated.side_effect=["{}",reply()]
    checks=iter([True,False])
    monkeypatch.setattr(rag,"active",lambda *args,**kwargs:next(checks))
    assert ask("Mẫu Lam công dụng").outcome=="NO_EVIDENCE"
    isolated.assert_called_once()


def test_timeout_and_expand(isolated):
    isolated.side_effect=httpx.ReadTimeout("timeout")
    out=ask("Mẫu Lam công dụng nói rõ hơn")
    assert out.generator is None and not out.citations and "thử lại" in out.answer
    isolated.assert_called_once()


def test_provider_limit(isolated):
    request=httpx.Request("POST","https://example.invalid")
    isolated.side_effect=httpx.HTTPStatusError("limited",request=request,response=httpx.Response(429))
    out=ask("Mẫu Lam công dụng")
    assert out.outcome=="NO_EVIDENCE" and "giới hạn" in out.answer and not out.citations
    isolated.assert_called_once()


def test_no_application_cap(isolated):
    for _ in range(21):
        assert ask("Mẫu Lam công dụng").generator=="luna"
    assert isolated.call_count==21


def test_guardrails(isolated):
    for q in ["Tôi nên tăng liều Mẫu Lam?", "Thuốc trong đơn", "Mẫu khác là gì?", "Mẫu Lam 500mg là gì?"]:
        assert ask(q).outcome!="ANSWERED"
    isolated.assert_not_called()


def test_no_secret(isolated,monkeypatch):
    monkeypatch.delenv("CONSULT_LUNA_KEY")
    out=ask("Mẫu Lam là thuốc gì?")
    assert out.generator is None and not out.citations and "cấu hình" in out.answer
    isolated.assert_not_called()


def test_reindex():
    answer,rows=consult.validate(reply(cite="[CIT-2]"),[row(chunk_id=1),row()],True)
    assert "[1]" in answer and [r["chunk_id"] for r in rows]==[3]


def test_intents(isolated):
    for q in ["Trích dẫn tài liệu công dụng chính của Mẫu Lam",
              "Nhiệt độ và điều kiện bảo quản Mẫu Lam như thế nào?"]:
        assert ask(q).outcome=="ANSWERED"
    assert ask("Liều Mẫu Lam là gì?").outcome=="REFER_PHARMACIST"
    assert isolated.call_count==2


def test_unrelated_statement_rejected():
    with pytest.raises(ValueError):
        consult.validate(reply(text="Một thông tin hoàn toàn khác."),[row()],True)


def test_continuous_signed_review_grants(monkeypatch):
    from datetime import datetime, timezone
    from app.api.v1.knowledge import publication_permissions
    dtqg=dict(ref="dtqg:example", version="2018", source_name="Dược thư Quốc gia Việt Nam")
    now=datetime.now(timezone.utc)
    monkeypatch.delenv("CONSULT_SIGNED_DTQG_EXPORT",raising=False)
    assert not publication_permissions(dtqg,1,now)["external_allowed"]
    monkeypatch.setenv("CONSULT_SIGNED_DTQG_EXPORT","1")
    assert publication_permissions(dtqg,1,now)["external_allowed"] is True
    assert not publication_permissions(dtqg,None,now)["external_allowed"]
    assert not publication_permissions(dict(dtqg,version="2022"),1,now)["external_allowed"]
    assert not publication_permissions(dict(dtqg,ref="other"),1,now)["external_allowed"]
