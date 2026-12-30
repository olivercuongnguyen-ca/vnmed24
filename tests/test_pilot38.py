"""Isolation checks for the evaluation worker, with no model or network access."""
import hashlib
import json
from types import SimpleNamespace

import pytest

from scripts.answers35.pilot import verify_preview


def inputs():
    bundle=dict(approval="TEST_APPROVED",clinical_approval=False,purpose="technical_only",
                input_sha256="sample",cases=[
                    dict(id=str(i),approval="TEST_APPROVED",expected="ANSWERED",drug="sample",
                         ids=[1],supplement=["#1 · sample-version"]) for i in range(200)])
    return bundle,{1: SimpleNamespace(active_ingredient="sample",version="sample-version",topic="usage")}


def test_preview_requires_matching_pin(monkeypatch):
    bundle,catalog=inputs()
    raw=json.dumps(bundle).encode()
    monkeypatch.delenv("TEST_APPROVED_SHA256",raising=False)
    with pytest.raises(ValueError):
        verify_preview(bundle,raw,catalog)
    monkeypatch.setenv("TEST_APPROVED_SHA256",hashlib.sha256(raw).hexdigest())
    with pytest.raises(ValueError):
        verify_preview(bundle,raw+b" ",catalog)
    assert verify_preview(bundle,raw,catalog)["clinical_approval"] is False
    assert all(c["topics"]==["usage"] for c in bundle["cases"])


@pytest.mark.parametrize("change",["clinical","partial","wrong_role","wrong_source","wrong_version"])
def test_preview_rejects_inconsistent_metadata(change,monkeypatch):
    bundle,catalog=inputs()
    if change=="clinical":
        bundle["clinical_approval"]=True
    elif change=="partial":
        bundle["cases"].pop()
    elif change=="wrong_role":
        bundle["cases"][0]["approval"]="APPROVED"
    elif change=="wrong_source":
        catalog[1].active_ingredient="another"
    else:
        catalog[1].version="replaced"
    raw=json.dumps(bundle).encode()
    monkeypatch.setenv("TEST_APPROVED_SHA256",hashlib.sha256(raw).hexdigest())
    with pytest.raises(ValueError):
        verify_preview(bundle,raw,catalog)
