"""Normalize a medication line without treating its contents as chat instructions."""
import re
from enum import IntEnum
from functools import lru_cache

from .catalog import fold, identity, product_card, strength
from .dav_rank import groups, suggest
from app.services.ai.local_reader import nearby
from .dav_terms import (SALT, SYNONYMS, UNITS, concentration, salt_amount, same_amount,
                        ingredient_parts, mass, split_package)

# Only peel a standalone dose at the end. Embedded brand numbers stay intact.
DOSE = re.compile(r"(?<!\w)\d+(?:[.,]\d+)?\s*(?:mcg|[µμu]g|mg|g|ml|iu|%)"
                  r"(?:\s*/\s*(?:\d+(?:[.,]\d+)?\s*)?(?:ml|g|l))?(?!\w)", re.I)


def clean(value):
    return " ".join(value.split())


def dose_key(value):
    return strength(value).replace("µg", "mcg").replace("μg", "mcg")


def single_dose(text):
    """Collapse only whitespace-separated copies, never a combination or ratio."""
    parts = list(DOSE.finditer(text))
    if not parts or DOSE.sub("", text).strip():
        return None
    if len({dose_key(p.group()) for p in parts}) == 1:
        return parts[0].group().lower()
    return None


def separate(name, stated):
    name, stated = clean(name), clean(stated)
    stated = single_dose(stated) or stated
    parts = list(DOSE.finditer(name))
    if not parts or parts[-1].end() != len(name):
        return name, stated, False
    prefix = name[:parts[0].start()].rstrip()
    embedded = single_dose(name[parts[0].start():])
    if not prefix or not embedded or prefix.endswith(("+", "/", ";", ",")):
        return name, stated, False
    if stated and dose_key(embedded) != dose_key(stated) and not same_amount(embedded, stated, SYNONYMS.get(fold(prefix)) == SALT):
        return name, stated, True
    return prefix, stated or embedded, False


@lru_cache(maxsize=30000)
def catalog_key(name, dose):
    # Compare a repeated combination only if both ordered components agree.
    pair = re.fullmatch(r"(\d+(?:\.\d+)?mg);(\d+(?:\.\d+)?mg)", dose_key(dose))
    suffix = re.search(r"\s+(\d+(?:[.,]\d+)?\s*mg)\s*/\s*(\d+(?:[.,]\d+)?\s*mg)$",name,re.I)
    if pair and suffix and tuple(map(dose_key,suffix.groups())) == pair.groups():
        return fold(name[:suffix.start()]), "+".join(pair.groups()), False
    base, value, conflict = separate(name, dose)
    return fold(base), dose_key(value), conflict


class FormRank(IntEnum):
    EXACT = 0
    CONFIRM = 1
    COMPARE = 2
    EXCLUDE = 3


ROUTE = re.compile(r"\b(?:dung dich dung ngoai|dung ngoai(?: da)?|boi ngoai da|"
                   r"nho mui|xit mui|suc mieng|nho mat|duong uong|dung duong uong)\b")
ORAL = {"uong", "duong uong", "dung duong uong"}
EXTERNAL = {"dung ngoai", "dung ngoai da", "boi ngoai da", "dung dich dung ngoai"}
LOCAL_USE = ("nho mui", "xit mui", "suc mieng", "nho mat")
INJECTABLE = re.compile(r"\b(?:tiem|truyen|tinh mach|injection|infusion)\b")


def form_rank(kind, row):
    """Do not infer a specific route from the container or a generic label."""
    actual = fold(clean(row["form"])).strip(" ,;.")
    if not kind:
        return FormRank.EXACT
    pack = fold(row.get("packaging") or "")
    if kind in EXTERNAL or kind in LOCAL_USE:
        if INJECTABLE.search(" ".join((actual, pack, fold(row["name"])))):
            return FormRank.EXCLUDE
    if kind in LOCAL_USE:
        pack_routes = {route for route in LOCAL_USE if route in pack}
        if pack_routes and kind not in pack_routes:
            return FormRank.EXCLUDE
    if kind == actual:
        return FormRank.EXACT
    if kind in EXTERNAL:
        if kind == "dung ngoai" and ("dung ngoai" in actual or "boi ngoai da" in actual):
            return FormRank.CONFIRM
        if kind == "dung ngoai" and any(route in actual or route in pack for route in LOCAL_USE):
            return FormRank.COMPARE
        if "dung ngoai" in actual or "boi" in actual:
            return FormRank.COMPARE
        return FormRank.EXCLUDE
    if kind in LOCAL_USE:
        if kind in pack or (kind in actual and not any(t in actual for t in LOCAL_USE if t != kind)):
            return FormRank.CONFIRM
        return FormRank.EXCLUDE
    if kind in ORAL:
        if INJECTABLE.search(actual) or any(x in actual for x in (*EXTERNAL, *LOCAL_USE)):
            return FormRank.EXCLUDE
        if re.search(r"\b(?:dat|boi|xit|nho|hit|pha tiem|truc trang|am dao)\b", actual):
            return FormRank.EXCLUDE
        if actual.startswith(("vien nen", "vien nang")):
            return FormRank.CONFIRM
        if "uong" in actual:
            return FormRank.CONFIRM
        if re.search(r"\b(?:com|bot)\b", actual):
            return FormRank.COMPARE
        return FormRank.EXCLUDE
    if kind in {"vien nen", "vien nang", "kem", "gel", "thuoc mo"} and actual.startswith(kind + " "):
        return FormRank.CONFIRM
    return FormRank.COMPARE


@lru_cache(maxsize=40000)
def declared_amount(ingredient, actual):
    label, amount = ingredient_parts(ingredient)
    if not amount:
        return label, actual
    if not actual or dose_key(amount) == actual or same_amount(amount, actual):
        return label, dose_key(amount)
    # A numerator-only strength does not override "Mỗi 5 ml chứa ...".
    if "/" in amount and same_amount(amount.split("/")[0], actual):
        return label, dose_key(amount)
    return label, None


def match_line(rows, line, mode=None):
    raw_name, count, unit = split_package(clean(line.drug_name))
    raw_form, form_count, form_unit = split_package(clean(line.form))
    if not form_unit and " " in raw_form and fold(raw_form.split()[-1]) in UNITS:
        raw_form, tail = raw_form.rsplit(" ", 1)
        form_unit = UNITS[fold(tail)]
    if fold(raw_form) in UNITS and not form_unit:
        form_unit, raw_form = UNITS[fold(raw_form)], ""
    elif form_unit and fold(raw_form) == fold(form_unit):
        raw_form = ""
    if not raw_form:
        route = ROUTE.search(fold(raw_name))
        if route:
            raw_form = raw_name[route.start():route.end()]
            raw_name = raw_name[:route.start()] + " " + raw_name[route.end():]
    name, dose, conflict = separate(raw_name, line.strength)
    key, wanted, kind = fold(name), dose_key(dose), fold(raw_form).strip(" ,;.")
    route = getattr(line, "route", "")
    rest, supplied, supplied_unit = split_package(getattr(line, "package_count", ""))
    package = supplied_unit or form_unit or unit
    parsed = dict(drug_name=name, strength=dose, form=raw_form, quantity=supplied or form_count or count, unit=package)
    if route:
        parsed["route"] = route
    if rest or supplied == 0 or (supplied and (form_count or count or
            (form_unit or unit) and (form_unit or unit) != supplied_unit)):
        return dict(status="NOT_FOUND", parsed=parsed, choices=[], warning="Kiểm tra lại trường SL.")
    if ((unit and form_unit and unit != form_unit) or count == 0 or form_count == 0 or
            (count and form_count and count != form_count)):
        return dict(status="NOT_FOUND", parsed=parsed, choices=[], warning="Kiểm tra lại số lượng và đơn vị.")
    if conflict or not key or single_dose(key):
        return dict(status="NOT_FOUND", parsed=parsed, choices=[],
                    warning="Kiểm tra tên và hàm lượng. Không để hai hàm lượng khác nhau cho cùng một thuốc.")

    canonical = SYNONYMS.get(key)
    if not canonical and mode != "name" and any(ingredient_parts(r["ingredient"])[0] == key for r in rows):
        canonical = key
    if mode == "name" and canonical != SALT:
        canonical = None
    saline = canonical == SALT
    if key == "nuoc muoi sinh ly" and not dose:
        return dict(status="NOT_FOUND", parsed=parsed, choices=[],
                    warning="Hãy kiểm tra và nhập nồng độ nước muối trên nhãn.")
    target = concentration(dose, saline)
    if saline and dose and (target is None or (key == "nuoc muoi sinh ly" and target != 9)):
        return dict(status="NOT_FOUND", parsed=parsed, choices=[],
                    warning="Kiểm tra nồng độ và đơn vị thể tích trên nhãn NaCl.")
    if canonical:
        parsed["ingredient"] = canonical

    oral = kind in ORAL or fold(route) in ORAL

    def eligible(row):
        _, actual, inconsistent = catalog_key(row["name"], row["strength"])
        if inconsistent:
            return False
        label, amount = declared_amount(row["ingredient"], actual)
        if canonical and label != canonical:
            return False
        if wanted and mass(wanted) is not None and not label:
            return False
        return not wanted or (amount is not None and (amount == wanted or same_amount(wanted, amount)))

    def rank(row):
        level = form_rank(kind, row)
        if route:
            level = max(level, form_rank(fold(route), row))
        if package and fold(row["unit"]) != fold(package):
            if saline or level == FormRank.EXCLUDE:
                return FormRank.EXCLUDE
            return FormRank.COMPARE
        return level

    exact, similar, comparisons, missing_volume = [], [], [], []
    for row in rows:
        base, actual, inconsistent = catalog_key(row["name"], row["strength"])
        same_name = (base == key or ("+" in actual and fold(row["name"]) == key)) and not inconsistent
        if saline:
            measured = salt_amount(row)
            if measured is None or (wanted and measured != target):
                continue
            reason = "Trùng tên" if same_name else "Cùng hoạt chất NaCl"
            if wanted:
                reason += " · Cùng nồng độ"
        else:
            if inconsistent:
                continue
            alias = canonical and ingredient_parts(row["ingredient"])[0] == canonical
            if not same_name and not alias:
                if (not canonical and mode != "ingredient" and len(key) >= 4 and
                        (base.startswith(key + " ") or (wanted and len(base) >= 4 and key.startswith(base + " ")))
                        and eligible(row) and rank(row) != FormRank.EXCLUDE):
                    similar.append(dict(row, reason="Tên gần giống · Chỉ để đối chiếu"))
                continue
            if same_name and wanted and "/" not in wanted:
                amount = declared_amount(row["ingredient"], actual)[1]
                if (amount and "/" in amount and same_amount(wanted, amount.split("/")[0])
                        and rank(row) != FormRank.EXCLUDE):
                    missing_volume.append(dict(row, reason="DAV ghi " + amount))
                    continue
            if (mode == "ingredient" and not alias) or not eligible(row):
                continue
            reason = "Trùng tên" if same_name else "Cùng hoạt chất"
            if wanted:
                reason += " · Khớp hàm lượng"
                amount = declared_amount(row["ingredient"], actual)[1]
                if amount and "/" in amount and "/" not in actual:
                    reason += " theo thành phần " + amount

        level = rank(row)
        if level == FormRank.EXCLUDE:
            continue
        if level == FormRank.COMPARE:
            note = "Chưa xác minh đường uống" if oral and form_rank("uong", row) == FormRank.COMPARE else "Kiểm tra dạng thuốc và đơn vị"
            comparisons.append(dict(row, reason=reason + " · " + note))
            continue
        if level == FormRank.CONFIRM:
            reason += " · Cần xác nhận đường dùng hoặc dạng thuốc"
        elif kind:
            reason += " · Trùng dạng thuốc"
        exact.append(dict(row, reason=reason, form_rank=level))


    if line.sku:
        exact = [row for row in exact if row["sku"] == line.sku]
        if not exact:
            return dict(status="NOT_FOUND", parsed=parsed, choices=[],
                        warning="Quy cách đã chọn không khớp dòng này. Hãy kiểm tra lại.")
    comparisons.sort(key=lambda r: (not r["reason"].startswith("Trùng tên"), r["name"]))
    if not exact and comparisons:
        warning = "Tên và hàm lượng khớp, nhưng dạng thuốc hoặc đơn vị khác với DAV."
        if oral:
            warning = "Có kết quả cần đối chiếu. Kiểm tra đường uống, dạng thuốc và đơn vị trên nhãn trước khi chọn."
        if kind in EXTERNAL or fold(route) in EXTERNAL:
            warning = ("“Dùng ngoài” chưa xác định được đường dùng cụ thể. "
                       "Đối chiếu với ảnh rồi ghi rõ dạng hoặc đường dùng trước khi tra lại.")
        return dict(status="AMBIGUOUS" if oral or kind in EXTERNAL or fold(route) in EXTERNAL else "NOT_FOUND",
                    parsed=parsed, choices=[], warning=warning, suggestions=groups(comparisons)[:5])
    if not exact and missing_volume:
        return dict(status="NOT_FOUND", parsed=parsed, choices=[],
                    warning="DAV ghi hàm lượng theo thể tích. Cần xác minh nồng độ trước khi chọn.",
                    suggestions=groups(missing_volume)[:5])
    if not exact:
        similar.sort(key=lambda r: r["name"])
        if not similar and not canonical and mode != "ingredient":
            similar = suggest(rows, name, lambda r: rank(r) <= FormRank.CONFIRM and eligible(r))
        warning = None
        if similar:
            warning = "Tên gần giống, chưa xác nhận đúng thuốc. Hãy kiểm tra lại tên trên ảnh."
        elif saline:
            warning = "Chưa khớp NaCl theo nồng độ, dạng và đơn vị đã nhập. Hãy kiểm tra lại nhãn."
        return dict(status="NOT_FOUND", parsed=parsed, choices=[],
                    warning=warning, suggestions=groups(similar)[:5])
    scores = nearby(name) if canonical and len({r["name"] for r in exact}) > 1 else {}
    exact.sort(key=lambda r: (r["form_rank"], not r["reason"].startswith("Trùng tên"), -scores.get(r["name"], 0),
                              r["form"], r.get("packaging") or ""))
    if not line.sku and (len(exact) > 1 or package or saline or comparisons or
                         exact[0]["form_rank"] == FormRank.CONFIRM or
                         not exact[0]["reason"].startswith("Trùng tên")):
        return dict(status="AMBIGUOUS", parsed=parsed, choices=groups(exact)[:50],
                    suggestions=groups(comparisons)[:5])
    return dict(status="MATCHED", parsed=parsed, product=product_card(exact[0]))
