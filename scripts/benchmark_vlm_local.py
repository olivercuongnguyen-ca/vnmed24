"""Local dual-provider VLM comparison harness (Method 1: ollama_vl vs Method 2: ocr_llm).

Strictly respects `cloud_allowed: false` by running 100% locally against Ollama / PaddleOCR / VietOCR.
Outputs:
  - reports/vlm_upgrade_benchmark.json
  - reports/vlm_upgrade_benchmark.md
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import time
from datetime import date
from importlib.util import find_spec
from pathlib import Path
from uuid import uuid4

import httpx

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.extraction.schemas import ExtractionRequest, ExtractionStatus  # noqa: E402
from app.extraction.service import ExtractionService, build_extractor  # noqa: E402


def check_environment() -> dict:
    ollama_bin = shutil.which("ollama")
    ollama_running = False
    ollama_models: list[str] = []
    if ollama_bin:
        try:
            with httpx.Client(timeout=2.0) as c:
                r = c.get("http://localhost:11434/api/tags")
                if r.status_code == 200:
                    ollama_running = True
                    ollama_models = [m.get("name", "") for m in r.json().get("models", [])]
        except Exception:
            pass
    gpu = None
    if shutil.which("nvidia-smi"):
        try:
            res = subprocess.run(
                ["nvidia-smi", "--query-gpu=name,memory.total", "--format=csv,noheader"],
                capture_output=True,
                text=True,
                timeout=5,
            )
            if res.returncode == 0:
                gpu = res.stdout.strip()
        except Exception:
            pass
    return {
        "gpu": gpu,
        "ollama_installed": bool(ollama_bin),
        "ollama_running": ollama_running,
        "ollama_models": ollama_models,
        "pil_installed": find_spec("PIL") is not None,
        "cv2_installed": find_spec("cv2") is not None,
        "paddleocr_installed": find_spec("paddleocr") is not None,
        "vietocr_installed": find_spec("vietocr") is not None,
        "torch_installed": find_spec("torch") is not None,
    }


def list_dev_images(dataset_dir: Path, max_pages: int) -> list[tuple[str, str]]:
    manifest = dataset_dir / "manifest.jsonl"
    orig_dir = dataset_dir / "private" / "originals"
    items: list[tuple[str, str]] = []
    if not manifest.exists() or not orig_dir.exists():
        return items
    for line in manifest.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        row = json.loads(line)
        if row.get("split") != "development":
            continue
        fname = f"{row['id']}.png"
        if (orig_dir / fname).exists():
            items.append((row["id"], fname))
        if max_pages > 0 and len(items) >= max_pages:
            break
    return items


def percentile(values: list[float], p: float) -> float:
    if not values:
        return 0.0
    s = sorted(values)
    idx = min(len(s) - 1, int(round((p / 100.0) * (len(s) - 1))))
    return round(s[idx], 2)


def run_provider(provider: str, dataset_dir: Path, pages: list[tuple[str, str]]) -> dict:
    orig_dir = dataset_dir / "private" / "originals"
    extractor = build_extractor(provider)
    svc = ExtractionService(image_dir=orig_dir, extractor=extractor)

    ok = 0
    partial = 0
    failed = 0
    meds_total = 0
    latencies_s: list[float] = []
    for pid, fname in pages:
        t0 = time.perf_counter()
        resp = svc.parse(ExtractionRequest(request_id=uuid4(), prescription_id=1, image_reference=fname))
        latencies_s.append(time.perf_counter() - t0)
        if resp.status == ExtractionStatus.SUCCESS:
            ok += 1
        elif resp.status == ExtractionStatus.PARTIAL:
            partial += 1
        else:
            failed += 1
        meds_total += len(resp.data.medications)

    return {
        "provider": provider,
        "model": extractor.model_name,
        "pages": len(pages),
        "success": ok,
        "partial": partial,
        "failed": failed,
        "medications_extracted": meds_total,
        "p50_seconds": percentile(latencies_s, 50),
        "p95_seconds": percentile(latencies_s, 95),
        "max_seconds": round(max(latencies_s), 2) if latencies_s else 0.0,
    }


def load_baseline_summary(dataset_dir: Path) -> dict:
    p = dataset_dir / "results" / "development.json"
    if not p.exists():
        return {}
    d = json.loads(p.read_text(encoding="utf-8"))
    return {
        "pages_expected": d.get("pages_expected"),
        "correct_documents": d.get("correct_documents"),
        "field_accuracy_pct": d.get("field_accuracy_pct"),
        "p95_seconds": d.get("p95_seconds"),
        "max_seconds": d.get("max_seconds"),
    }


def render_markdown(report: dict) -> str:
    env = report["environment"]
    base = report.get("baseline") or {}
    lines = [
        "# So sánh môi trường & kết quả nâng cấp VLM local (Phương án 1 vs Phương án 2)",
        "",
        f"Ngày kiểm tra: **{report['generated_at']}** · GPU: **`{env.get('gpu') or 'Không phát hiện'}`** · `cloud_allowed`: **`false`** (100% local)",
        "",
        "## 1. Trạng thái môi trường thực thi",
        "",
        "| Thành phần | Trạng thái | Ghi chú |",
        "| :--- | :---: | :--- |",
        f"| `Pillow` (PIL) + `OpenCV` (cv2) + `httpx` | {'✅ Sẵn sàng' if env['pil_installed'] and env['cv2_installed'] else '❌ Thiếu'} | Dùng resize ảnh ≤1600px & gọi HTTP local |",
        f"| `Ollama` CLI | {'✅ Đã cài' if env['ollama_installed'] else '❌ Chưa cài'} | Cần để chạy `qwen2.5vl:7b` và `qwen2.5:7b` |",
        f"| `Ollama` Server (`localhost:11434`) | {'✅ Đang chạy' if env['ollama_running'] else '⏸ Chưa chạy'} | Models: `{', '.join(env['ollama_models']) or 'trống'}` |",
        f"| `PaddleOCR` + `VietOCR` + `torch` | {'✅ Đã cài' if env['paddleocr_installed'] and env['vietocr_installed'] and env['torch_installed'] else '❌ Chưa cài'} | Chỉ cần cho Phương án 2 (`ocr_llm`) |",
        "",
        "## 2. Kết quả so sánh trên tập `development`",
        "",
        "| Chỉ số | Baseline cũ (`development.md`) | Phương án 1 (`ollama_vl`: `qwen2.5vl:7b`) | Phương án 2 (`ocr_llm`: `PaddleOCR+VietOCR -> qwen2.5:7b`) |",
        "| :--- | :---: | :---: | :---: |",
    ]
    r1 = report["runs"].get("ollama_vl")
    r2 = report["runs"].get("ocr_llm")

    def cell(r, key, suffix=""):
        if not r:
            return "Chờ cài môi trường"
        return f"{r[key]}{suffix}"

    def spf(r):
        return f"{r['success']}/{r['partial']}/{r['failed']}" if r else "Chờ cài môi trường"

    lines.extend([
        f"| Trang đã chạy | {base.get('pages_expected', '—')} | {cell(r1, 'pages')} | {cell(r2, 'pages')} |",
        f"| `SUCCESS` / `PARTIAL` / `FAILED` | đúng toàn đơn: {base.get('correct_documents', '—')} | {spf(r1)} | {spf(r2)} |",
        f"| Latency P95 / trang | {base.get('p95_seconds', '—')}s | {cell(r1, 'p95_seconds', 's')} | {cell(r2, 'p95_seconds', 's')} |",
        f"| Latency tối đa / trang | {base.get('max_seconds', '—')}s | {cell(r1, 'max_seconds', 's')} | {cell(r2, 'max_seconds', 's')} |",
        "",
        "## 3. Lệnh cài đặt & chạy so sánh trực tiếp",
        "",
        "```powershell",
        "# 1. Cài Ollama (https://ollama.com/download/windows) và kéo 2 model Apache-2.0:",
        "ollama pull qwen2.5vl:7b",
        "ollama pull qwen2.5:7b",
        "",
        "# 2. (Chỉ cho Phương án 2) Cài OCR tiếng Việt:",
        r".\.venv\Scripts\pip.exe install paddlepaddle paddleocr vietocr torch",
        "",
        "# 3. Chạy so sánh song song trên 20 trang đầu (an toàn VRAM 8 GB):",
        r".\.venv\Scripts\python.exe scripts/benchmark_vlm_local.py --provider both --max-pages 20",
        "```",
    ])
    return "\n".join(lines) + "\n"


def main():
    parser = argparse.ArgumentParser(description="Compare local VLM Method 1 (ollama_vl) vs Method 2 (ocr_llm).")
    parser.add_argument("--dataset-dir", default="dataset/vlm_benchmark/synthetic")
    parser.add_argument("--provider", choices=["check", "ollama_vl", "ocr_llm", "both"], default="check")
    parser.add_argument("--max-pages", type=int, default=20)
    parser.add_argument("--out-dir", default="reports")
    args = parser.parse_args()

    dataset_dir = Path(args.dataset_dir)
    env = check_environment()
    runs: dict[str, dict] = {}
    pages = list_dev_images(dataset_dir, args.max_pages)

    if args.provider in ("ollama_vl", "both"):
        if env["ollama_running"] and any("qwen2.5vl" in m for m in env["ollama_models"]):
            runs["ollama_vl"] = run_provider("ollama_vl", dataset_dir, pages)
        else:
            print("SKIP ollama_vl: Ollama server not running or qwen2.5vl:7b not pulled.")

    if args.provider in ("ocr_llm", "both"):
        if env["ollama_running"] and env["paddleocr_installed"] and env["vietocr_installed"]:
            runs["ocr_llm"] = run_provider("ocr_llm", dataset_dir, pages)
        else:
            print("SKIP ocr_llm: Requires Ollama server + paddleocr + vietocr installed.")

    report = {
        "generated_at": str(date.today()),
        "dataset_dir": str(dataset_dir),
        "environment": env,
        "baseline": load_baseline_summary(dataset_dir),
        "runs": runs,
    }
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    jpath = out_dir / "vlm_upgrade_benchmark.json"
    mpath = out_dir / "vlm_upgrade_benchmark.md"
    jpath.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    mpath.write_text(render_markdown(report), encoding="utf-8")
    print(f"SAVED: {jpath}")
    print(f"SAVED: {mpath}")
    print(json.dumps(env, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
