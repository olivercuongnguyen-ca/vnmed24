"""Controlled name and measurement normalization. No clinical substitution."""

import re
from fractions import Fraction
from functools import lru_cache

from .catalog import ALIASES, fold

SALT = "sodium chloride"
SYNONYMS = {**ALIASES, **{v: v for v in ALIASES.values()}}
SYNONYMS.update(
    dict.fromkeys(
        (
            "nacl",
            "natri clorid",
            "natri chlorid",
            "natri chloride",
            "natri clorua",
            "sodium chloride",
            "sodium clorid",
            "sodium chlorid",
            "nuoc muoi sinh ly",
        ),
        SALT,
    )
)
SYNONYMS.update(dict.fromkeys(("acetaminofen", "paracetamolum"), "acetaminophen"))
SYNONYMS["vitamin c"] = "ascorbic acid"
UNITS = {
    "lo": "lọ",
    "chai": "chai",
    "goi": "gói",
    "vien": "viên",
    "ong": "ống",
    "hop": "hộp",
    "vi": "vỉ",
    "tui": "túi",
}
QTY = re.compile(r"(?<![\w.,])(\d{1,6})\s*(" + "|".join(UNITS) + r")\b")
NUMBER = r"\d+(?:\.\d+)?"
RATIO = re.compile(rf"({NUMBER})(mg|g)/({NUMBER})?ml")
PERCENT = re.compile(rf"({NUMBER})%(\(w/v\)|\(kl/tt\))?")
SALT_CONTENT = re.compile(
    rf"(?:moi\s*({NUMBER})\s*ml(?: dung dich)? chua:\s*)?"
    r"(?:natri chl?orid|natri clorid|sodium chloride|nacl)\s*(.*)"
)


def split_package(text):
    """Keep dosage forms such as Viên nén, only peel a count and unit."""
    normalized = fold(text)
    match = QTY.search(normalized)
    if not match:
        return text, None, ""
    return (
        (text[: match.start()] + " " + text[match.end() :]).strip(" ,;|-"),
        int(match[1]),
        UNITS[match[2]],
    )


def concentration(value, saline=False):
    """Exact mass/volume in mg/ml, only compare percent on a known w/v basis."""
    compact = re.sub(r"\s+", "", fold(value)).replace(",", ".")
    ratio = RATIO.fullmatch(compact)
    if ratio:
        volume = Fraction(ratio[3] or 1)
        if volume:
            return Fraction(ratio[1]) * (1000 if ratio[2] == "g" else 1) / volume
    percent = PERCENT.fullmatch(compact)
    if percent and (saline or percent[2]):
        return Fraction(percent[1]) * 10
    return None


@lru_cache(maxsize=30000)
def mass(value):
    """Exact mass in mg. Never treat a ratio or a combined strength as one mass."""
    match = re.fullmatch(
        rf"({NUMBER})(mg|g|mcg|ug|µg|μg)",
        re.sub(r"\s+", "", fold(value)).replace(",", "."),
    )
    if match:
        return Fraction(match[1]) * {"mg": 1, "g": 1000}.get(
            match[2], Fraction(1, 1000)
        )


@lru_cache(maxsize=30000)
def ingredient_parts(ingredient):
    """Keep the denominator from a DAV 'Mỗi 5 ml chứa' declaration."""
    text = " ".join(fold(ingredient).replace(",", ".").split())
    prefix = re.match(
        rf"^moi\s+(?:({NUMBER})?\s*ml(?: dung dich| hon dich)?|(?:goi|vien|ong|lo|chai)(?: nen| nang)?(?: {NUMBER}\s*g)?)\s+chua\s*:?\s*",
        text,
    )
    volume = None
    if prefix:
        if "ml" in prefix[0]:
            volume = prefix[1] or "1"
        text = text[prefix.end() :]
    text = re.sub(r" \(duoi dang [a-z0-9 -]+\)", "", text)
    match = re.fullmatch(
        rf"([a-z][a-z0-9 -]*?)\s+({NUMBER}\s*(?:mg|mcg|[µμu]g|g|iu|%)(?:\s*/\s*(?:{NUMBER}\s*)?ml)?)",
        text,
    )
    label, amount = match.groups() if match else (text, "")
    if not re.fullmatch(r"[a-z][a-z0-9 -]*", label) or re.search(
        r"\b(?:va|and|plus)\b", label
    ):
        return None, ""
    if volume:
        if mass(amount) is None:
            return None, ""
        amount += "/" + volume + "ml"
    return SYNONYMS.get(label, label), amount


@lru_cache(maxsize=30000)
def single_ingredient(ingredient):
    """Do not infer a single substance from a substring of a combination."""
    text = " ".join(fold(ingredient).replace(",", ".").split())
    salt = SALT_CONTENT.fullmatch(text)
    if salt:
        volume, amount = salt.groups()
        if not amount:
            return SALT, None
        if volume and re.fullmatch(rf"{NUMBER}\s*(mg|g)", amount):
            amount += "/" + volume + "ml"
        value = concentration(amount, True)
        if value is not None:
            return SALT, value
        return None, None
    label, _ = ingredient_parts(ingredient)
    return label, None


def same_amount(stated, printed, saline=False):
    if not saline and mass(stated) is not None:
        return mass(stated) == mass(printed)
    a = concentration(stated, saline)
    return a is not None and a == concentration(printed, saline)


def salt_amount(row):
    # Some DAV labels put "9mg" in strength and the denominator in ingredient.
    substance, content = single_ingredient(row["ingredient"])
    if substance != SALT:
        return None
    label = fold(row["name"]).replace(",", ".")
    dose = fold(row["strength"]).replace(",", ".")
    values = {content, concentration(dose, True)}
    for percent in re.findall(rf"{NUMBER}\s*%", label + " " + dose):
        values.add(concentration(percent, True))
    values.discard(None)
    if len(values) == 1:
        return values.pop()
