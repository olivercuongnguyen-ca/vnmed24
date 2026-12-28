import json
import re
import unicodedata
from pathlib import Path

ALIASES = json.loads(Path(__file__).with_name("alias_vn_usan.json").read_text(encoding="utf8"))


def identity(row):
    return {k: row.get(k) for k in ("sku", "name", "strength", "form", "ingredient",
                                    "registration", "packaging", "unit", "manufacturer")}


def fold(text):
    plain = unicodedata.normalize("NFD", (text or "").lower().replace("đ", "d"))
    return "".join(c for c in plain if not unicodedata.combining(c))


DOSE = re.compile(r"\b\d+(?:[.,]\d+)?\s*(?:mg|mcg|ug|g|ml|iu|%)(?!\w)(?:\s*/\s*(?:\d+\s*)?(?:ml|g|l)\b)?")

def strength(text):
    return re.sub(r"\s+", "", fold(text)).replace(",", ".")


def product_card(row):
    return dict(identity(row), wholesale=row.get("wholesale"), declared_at=row.get("declared_at"),
                stock_status="UNKNOWN")
