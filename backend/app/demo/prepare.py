"""Build a separate pharmacist worksheet. No translations or approvals are inferred."""
import json
import zipfile
from collections import defaultdict

from . import ROOT, LOCAL
from .catalog import catalog, identity

FIELDS = {"storage": "storage_and_handling", "usage": "indications_and_usage",
          "administration": "dosage_and_administration"}

# Short translations tied to individual label revisions. Never part of the serving index.
TRANSLATIONS = {
    "68d71f70-ddc0-426e-9a01-643ab0909078": {
        "usage": "Theo nhãn tham khảo, các chỉ định của celecoxib dạng viên nang bao gồm thoái hóa khớp và viêm khớp dạng thấp.",
        "administration": "Viên nang dùng đường uống. Liều và thời gian sử dụng theo chỉ định của bác sĩ.",
        "storage": "Bảo quản ở nhiệt độ phòng từ 20 đến 25 °C. Nhãn cho phép nhiệt độ dao động tạm thời từ 15 đến 30 °C.",
    },
    "5c29629e-60ab-7e5c-e063-6394a90ac591": {
        "usage": "Một chỉ định của valsartan dạng viên nén là điều trị tăng huyết áp.",
        "administration": "Không tự thay thế viên nén bằng hỗn dịch uống theo cùng số miligam. Không phối hợp hai dạng này để đạt tổng liều.",
        "storage": "Để xa tầm tay trẻ em. Bảo quản từ 20 đến 25 °C, tránh ẩm. Nhãn cho phép nhiệt độ dao động tạm thời từ 15 đến 30 °C.",
    },
}


def prepare():
    items = json.loads((ROOT / "knowledge/processed/rag_catalog_draft.json").read_text("utf8"))["items"]
    files = defaultdict(dict)
    products = [identity(r) for r in catalog()]
    for item in items:
        src = item["sources"][0]
        files[src["partition_file"]][src["external_id"], src["effective_date"]] = item
    out = LOCAL / "drafts"
    out.mkdir(exist_ok=True, parents=True)
    (LOCAL / "products.json").write_text(json.dumps(products, ensure_ascii=False, indent=2), "utf8")
    count = 0
    for name, targets in files.items():
        with zipfile.ZipFile(ROOT / "dataset/openfda" / name) as z:
            records = json.loads(z.read(z.namelist()[0]))["results"]
        for r in records:
            key = (r.get("set_id") or r.get("id"), r.get("effective_time"))
            item = targets.get(key)
            if not item:
                continue
            info = r.get("openfda", {})
            translations = TRANSLATIONS.get(r["id"], {})
            data = dict(code=item["code"], ingredient=item["normalized_ingredient"],
                        source=item["sources"][0], label_id=r["id"],
                        evidence=" ".join(r.get("dosage_forms_and_strengths", []) + r.get("description", [])),
                        label_names=info.get("generic_name"), routes=info.get("route"),
                        candidate_skus=[p for p in products if p["registration"] in item["dav_sdk_samples"]],
                        sections={t: {"excerpt": " ".join(r[f]), "body_vi": translations.get(t, "")}
                                  for t, f in FIELDS.items() if r.get(f)})
            path = out / (item["code"] + ".json")
            if path.exists():
                old = json.loads(path.read_text("utf8"))
                if old["label_id"] != r["id"]:
                    raise ValueError(f"Review existing draft version before replacing {path}")
                for topic, section in old["sections"].items():
                    if section["body_vi"].strip():
                        data["sections"][topic]["body_vi"] = section["body_vi"]
            path.write_text(json.dumps(data, ensure_ascii=False, indent=2), "utf8")
            count += 1
        del records
    print(f"{count}/{len(items)} matched label versions. Existing drafts preserved.")


if __name__ == "__main__":
    prepare()
