"""Score local VLM Method 1 (ollama_vl) vs Method 2 (ocr_llm) against synthetic ground truth.

Strictly follows quickstart.md / SC-02 rules:
  - Case + whitespace normalization only (no strength/unit conversion)
  - 1-to-1 line pairing by order
  - Denominator = expected_lines + extra_predicted_lines
  - 100% local (cloud_allowed: false)
Outputs:
  - reports/vlm_accuracy_comparison.json
  - reports/vlm_accuracy_comparison.md
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import time
from datetime import date
from pathlib import Path
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.extraction.schemas import ExtractionRequest  # noqa: E402
from app.extraction.service import ExtractionService, build_extractor  # noqa: E402

FIELDS = [
    ("drug_name", "drug_name"),
    ("strength", "strength"),
    ("quantity", "quantity"),
    ("unit", "unit"),
    ("instructions", "instructions"),
    ("form", "dosage_form"),
]
WS_RE = re.compile(r"\s+")


def norm(val) -> str:
    if val is None:
        return ""
    return WS_RE.sub(" ", str(val).strip().lower())


def list_dev_pages(dataset_dir: Path, max_pages: int) -> list[str]:
    manifest = dataset_dir / "manifest.jsonl"
    orig_dir = dataset_dir / "private" / "originals"
    exp_dir = dataset_dir / "private" / "expected"
    ids: list[str] = []
    for line in manifest.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        row = json.loads(line)
        if row.get("split") != "development":
            continue
        pid = row["id"]
        if (orig_dir / f"{pid}.png").exists() and (exp_dir / f"{pid}.json").exists():
            ids.append(pid)
        if max_pages > 0 and len(ids) >= max_pages:
            break
    return ids


def score_provider(provider: str, dataset_dir: Path, page_ids: list[str]) -> dict:
    orig_dir = dataset_dir / "private" / "originals"
    exp_dir = dataset_dir / "private" / "expected"
    extractor = build_extractor(provider)
    svc = ExtractionService(image_dir=orig_dir, extractor=extractor)

    correct_counts = {gt_k: 0 for gt_k, _ in FIELDS}
    total_denom = 0
    total_expected_lines = 0
    total_pred_lines = 0
    correct_docs = 0
    latencies: list[float] = []
    sample_diffs: list[dict] = []

    for pid in page_ids:
        expected = json.loads((exp_dir / f"{pid}.json").read_text(encoding="utf-8")).get("medications", [])
        t0 = time.perf_counter()
        resp = svc.parse(ExtractionRequest(request_id=uuid4(), prescription_id=1, image_reference=f"{pid}.png"))
        latencies.append(time.perf_counter() - t0)
        preds = [m.model_dump() for m in resp.data.medications]

        extra = max(0, len(preds) - len(expected))
        page_denom = len(expected) + extra
        total_denom += page_denom
        total_expected_lines += len(expected)
        total_pred_lines += len(preds)

        doc_perfect = (len(preds) == len(expected))
        for i, gt_row in enumerate(expected):
            pr_row = preds[i] if i < len(preds) else None
            row_diff = {}
            for gt_k, pr_k in FIELDS:
                gv = norm(gt_row.get(gt_k))
                pv = norm(pr_row.get(pr_k)) if pr_row else ""
                if gv == pv:
                    correct_counts[gt_k] += 1
                else:
                    doc_perfect = False
                    if len(sample_diffs) < 10:
                        row_diff[gt_k] = {"gt": gt_row.get(gt_k), "pred": pr_row.get(pr_k) if pr_row else None}
            if row_diff and len(sample_diffs) < 10:
                sample_diffs.append({"page": pid, "line": i + 1, "diffs": row_diff})
        if doc_perfect and page_denom > 0:
            correct_docs += 1

    lat_sorted = sorted(latencies)
    p95 = round(lat_sorted[min(len(lat_sorted) - 1, int(round(0.95 * (len(lat_sorted) - 1))))], 2) if lat_sorted else 0.0
    field_pct = {
        k: round((correct_counts[k] / total_denom) * 100.0, 2) if total_denom else 0.0
        for k, _ in FIELDS
    }
    return {
        "provider": provider,
        "model": extractor.model_name,
        "pages": len(page_ids),
        "expected_lines": total_expected_lines,
        "predicted_lines": total_pred_lines,
        "denominator": total_denom,
        "correct_documents": correct_docs,
        "correct_counts": correct_counts,
        "field_accuracy_pct": field_pct,
        "p95_seconds": p95,
        "max_seconds": round(max(latencies), 2) if latencies else 0.0,
        "sample_diffs": sample_diffs,
    }


def render_markdown(report: dict) -> str:
    base = report.get("baseline") or {}
    bf = base.get("field_accuracy_pct") or {}
    r1 = report["runs"].get("ollama_vl", {})
    r2 = report["runs"].get("ocr_llm", {})
    f1 = r1.get("field_accuracy_pct", {})
    f2 = r2.get("field_accuracy_pct", {})
    c1 = r1.get("correct_counts", {})
    c2 = r2.get("correct_counts", {})

    lines = [
        "# Chấm điểm Exact Match từng trường: Baseline vs Phương án 1 vs Phương án 2",
        "",
        f"Ngày chấm: **{report['generated_at']}** · Số trang đối chiếu: **`{report['pages_evaluated']}`** (`development`, `cloud_allowed: false`)",
        f"Quy tắc chấm: chuẩn hóa hoa/thường + khoảng trắng, ghép 1–1 theo thứ tự dòng, mẫu số = dòng chuẩn + dòng thừa (`SC-02` ≥ 95% từng trường).",
        "",
        "| Trường | Baseline cũ (`110` trang) | Phương án 1: `qwen2.5vl:7b` | Phương án 2: `PaddleOCR+VietOCR → qwen2.5:7b` |",
        "| :--- | :---: | :---: | :---: |",
    ]
    for gt_k, _ in FIELDS:
        d1 = r1.get("denominator", 0)
        d2 = r2.get("denominator", 0)
        s1 = f"**{f1.get(gt_k, 0):.2f}%** ({c1.get(gt_k, 0)}/{d1})" if r1 else "—"
        s2 = f"**{f2.get(gt_k, 0):.2f}%** ({c2.get(gt_k, 0)}/{d2})" if r2 else "—"
        sb = f"{bf.get(gt_k, '—')}%" if gt_k in bf else "—"
        lines.append(f"| `{gt_k}` | {sb} | {s1} | {s2} |")

    lines.extend([
        f"| **Đúng toàn bộ đơn** | 16 / 100 | **{r1.get('correct_documents', 0)} / {r1.get('pages', 0)}** | **{r2.get('correct_documents', 0)} / {r2.get('pages', 0)}** |",
        f"| **Latency P95 / trang** | {base.get('p95_seconds', '—')}s | **{r1.get('p95_seconds', '—')}s** | **{r2.get('p95_seconds', '—')}s** |",
        f"| **Latency tối đa / trang** | {base.get('max_seconds', '—')}s | **{r1.get('max_seconds', '—')}s** | **{r2.get('max_seconds', '—')}s** |",
        "",
        "## Nhận định mẫu lỗi (top diffs)",
        "",
        f"- **Phương án 1 (`qwen2.5vl:7b`):** `expected_lines={r1.get('expected_lines')}`, `predicted_lines={r1.get('predicted_lines')}`",
        f"- **Phương án 2 (`ocr_llm`):** `expected_lines={r2.get('expected_lines')}`, `predicted_lines={r2.get('predicted_lines')}`",
    ])
    return "\n".join(lines) + "\n"


def main():
    parser = argparse.ArgumentParser(description="Score local VLM extractors against ground truth.")
    parser.add_argument("--dataset-dir", default="dataset/vlm_benchmark/synthetic")
    parser.add_argument("--provider", choices=["ollama_vl", "ocr_llm", "both"], default="both")
    parser.add_argument("--max-pages", type=int, default=20)
    parser.add_argument("--out-dir", default="reports")
    args = parser.parse_args()

    dataset_dir = Path(args.dataset_dir)
    page_ids = list_dev_pages(dataset_dir, args.max_pages)
    base_path = dataset_dir / "results" / "development.json"
    baseline = json.loads(base_path.read_text(encoding="utf-8")) if base_path.exists() else {}

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    jpath = out_dir / "vlm_accuracy_comparison.json"
    mpath = out_dir / "vlm_accuracy_comparison.md"

    # Preserve previous runs when evaluating a single provider
    runs: dict[str, dict] = {}
    if args.provider != "both" and jpath.exists():
        try:
            runs = json.loads(jpath.read_text(encoding="utf-8")).get("runs", {})
        except Exception:
            runs = {}

    if args.provider in ("ollama_vl", "both"):
        runs["ollama_vl"] = score_provider("ollama_vl", dataset_dir, page_ids)
    if args.provider in ("ocr_llm", "both"):
        runs["ocr_llm"] = score_provider("ocr_llm", dataset_dir, page_ids)

    report = {
        "generated_at": str(date.today()),
        "pages_evaluated": len(page_ids),
        "page_ids": page_ids,
        "baseline": {
            "field_accuracy_pct": baseline.get("field_accuracy_pct"),
            "p95_seconds": baseline.get("p95_seconds"),
            "max_seconds": baseline.get("max_seconds"),
        },
        "runs": runs,
    }
    jpath.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    mpath.write_text(render_markdown(report), encoding="utf-8")
    print(f"SAVED: {jpath}")
    print(f"SAVED: {mpath}")


if __name__ == "__main__":
    main()
