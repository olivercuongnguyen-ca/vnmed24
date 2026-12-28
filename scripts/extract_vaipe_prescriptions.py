"""Selectively extract ONLY public_train/prescription/ from VAIPE zip archive.

Skips the 20,504 pill images to save disk space. Keeps data local under dataset/ (.gitignore).
"""
from __future__ import annotations

import argparse
import json
import zipfile
from collections import Counter
from pathlib import Path


def extract_prescriptions(zip_path: Path, out_dir: Path, stats_only: bool = False) -> dict:
    if not zip_path.exists():
        raise FileNotFoundError(f"VAIPE archive not found: {zip_path}")
    out_dir.mkdir(parents=True, exist_ok=True)

    prefix = "public_train/prescription/"
    label_counts: Counter[str] = Counter()
    extracted_images = 0
    extracted_labels = 0

    with zipfile.ZipFile(zip_path) as z:
        members = [i for i in z.infolist() if i.filename.startswith(prefix) and not i.is_dir()]
        for info in members:
            rel = info.filename[len(prefix):]
            if rel.lower().endswith(".png"):
                extracted_images += 1
            elif rel.lower().endswith(".json"):
                extracted_labels += 1
                raw = json.loads(z.read(info).decode("utf-8", errors="replace"))
                if isinstance(raw, list):
                    for box in raw:
                        if isinstance(box, dict):
                            label_counts[str(box.get("label", "unknown"))] += 1
            if not stats_only:
                dest = out_dir / rel
                dest.parent.mkdir(parents=True, exist_ok=True)
                with z.open(info) as src, dest.open("wb") as dst:
                    dst.write(src.read())

    summary = {
        "zip_path": str(zip_path),
        "out_dir": str(out_dir),
        "stats_only": stats_only,
        "prescription_images": extracted_images,
        "prescription_labels": extracted_labels,
        "ocr_box_label_counts": dict(label_counts.most_common()),
    }
    report_path = out_dir / "vaipe_prescription_summary.json"
    report_path.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    return summary


def main():
    parser = argparse.ArgumentParser(description="Extract only VAIPE prescription images + OCR labels.")
    parser.add_argument("--zip", default="dataset/VLM/vaipi.zip")
    parser.add_argument("--out", default="dataset/VLM/vaipe_prescription")
    parser.add_argument("--stats-only", action="store_true")
    args = parser.parse_args()
    print(json.dumps(extract_prescriptions(Path(args.zip), Path(args.out), args.stats_only), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
