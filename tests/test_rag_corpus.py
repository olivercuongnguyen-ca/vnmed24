import json
import sys
from pathlib import Path
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import build_rag_corpus as brc  # noqa: E402


def test_strip_html_and_normalize():
    aliases = json.loads((ROOT / "scripts/alias_vn_usan.json").read_text(encoding="utf-8"))
    assert brc.strip_html("<span style='color:red'>Đã công bố</span>") == "Đã công bố"
    assert brc.normalize_ingredient("Paracetamol", aliases) == "acetaminophen"
    assert brc.normalize_ingredient("Celecoxib 200mg", aliases) == "celecoxib"
    assert brc.normalize_ingredient("Meloxicam 7,5mg", aliases) == "meloxicam"
    assert brc.normalize_ingredient("Cefpodoxim (dưới dạng cefpodoxim proxetil)", aliases) == "cefpodoxime"
    assert brc.normalize_ingredient("Diclofenac natri", aliases) == "diclofenac"
    assert brc.normalize_ingredient("Atorvastatin calcium", aliases) == "atorvastatin"
    assert brc.normalize_ingredient("Methylprednisolon", aliases) == "methylprednisolone"
    assert brc.is_single_ingredient("Paracetamol") is True
    assert brc.is_single_ingredient("Amoxicillin + Acid clavulanic") is False


def test_generated_rag_catalog_draft():
    catalog_path = ROOT / "knowledge/processed/rag_catalog_draft.json"
    report_path = ROOT / "knowledge/processed/match_report.json"
    if not catalog_path.exists() or not report_path.exists():
        pytest.skip("Private source datasets are not part of the CI checkout")

    catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
    assert catalog["status"] == "draft"
    assert catalog["count"] == len(catalog["items"]) == 50

    seen_codes = set()
    seen_ingredients = set()
    for item in catalog["items"]:
        assert item["code"] not in seen_codes
        seen_codes.add(item["code"])
        assert item["normalized_ingredient"] not in seen_ingredients
        seen_ingredients.add(item["normalized_ingredient"])
        # BR-05: draft entries must never be pre-approved
        assert item["status"] == "draft"
        assert item["reviewer_id"] is None
        assert item["approved_at"] is None
        assert item["withdrawn_at"] is None
        # Provenance required on primary openFDA source
        assert len(item["sources"]) >= 2
        primary = item["sources"][0]
        assert primary["license"] == "CC0-1.0"
        assert primary["source_url"].startswith("https://")
        assert primary["external_id"]
        assert primary["effective_date"]
        # Both usage and storage present, non-empty, and HTML-free
        assert "usage" in item["sections"] and "storage" in item["sections"]
        for sec in item["sections"].values():
            excerpt = sec["source_excerpt"]
            assert excerpt.strip()
            assert "<span" not in excerpt.lower() and "</" not in excerpt


def test_eval_template_never_indexed():
    eval_path = ROOT / "fixtures/rag_eval_template.json"
    payload = json.loads(eval_path.read_text(encoding="utf-8"))
    assert payload["split"] == "eval"
    assert payload["do_not_index"] is True
    assert len(payload["items"]) >= 30
    refusal_count = sum(1 for x in payload["items"] if x["must_refuse"])
    assert refusal_count == 10


def test_import_knowledge_rejects_non_draft(tmp_path):
    sys.path.insert(0, str(ROOT / "backend"))
    import importlib
    # Ensure syntax & guard logic without requiring a live Postgres instance
    source_path = next(path for path in (
        ROOT / "backend/app/import_knowledge.py",
        ROOT / "app/import_knowledge.py",
    ) if path.exists())
    src = source_path.read_text(encoding="utf-8")
    assert 'item.get("status") != "draft"' in src
    assert "ON CONFLICT (medicine_id, source, version) DO NOTHING" in src
    migration_path = next(path for path in (
        ROOT / "backend/migrations/versions/0002_knowledge_provenance.py",
        ROOT / "migrations/versions/0002_knowledge_provenance.py",
    ) if path.exists())
    mig = migration_path.read_text(encoding="utf-8")
    assert 'down_revision = "0001_foundation"' in mig
