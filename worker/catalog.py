import json
from . import ROOT

ALIASES = json.loads(
    (ROOT / "backend/app/services/matching/alias_vn_usan.json").read_text(
        encoding="utf8"
    )
)
import re, unicodedata


def fold(text):
    plain = unicodedata.normalize("NFD", (text or "").lower().replace("đ", "d"))
    return "".join(c for c in plain if not unicodedata.combining(c))


DOSE = re.compile(
    r"\b\d+(?:[.,]\d+)?\s*(?:mg|mcg|ug|g|ml|iu|%)(?!\w)(?:\s*/\s*(?:\d+\s*)?(?:ml|g|l)\b)?"
)


def strength(text):
    return re.sub(r"\s+", "", fold(text)).replace(",", ".")
