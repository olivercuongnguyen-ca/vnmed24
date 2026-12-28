"""One read-only snapshot per turn. No client-provided SQL or connection settings."""
import re
import unicodedata
from functools import lru_cache

import psycopg
from dotenv import dotenv_values
from psycopg.rows import dict_row

from app.rag.retriever import load_aliases
from . import ROOT

ALIASES = load_aliases()


@lru_cache(maxsize=1)
def _snapshot():
    from app.dav import load
    _, meds, packs = load(ROOT / "dataset/data_bo_yte/data")
    medicines = {m[0]:m for m in meds}
    rows = []
    for sku, med, pack, unit, source, _, _, declared, _, price in sorted(packs):
        m = medicines[med]
        rows.append(dict(sku=sku, name=m[1], strength=m[3], form=m[4], ingredient=m[7],
                         registration=m[6], manufacturer=m[8], packaging=pack, unit=unit,
                         wholesale=int(price), declared_at=declared, source_id=source))
    return rows


def catalog():
    if not (ROOT / ".env").exists():
        return [p.copy() for p in _snapshot()]
    env = dotenv_values(ROOT / ".env")
    with psycopg.connect(host="127.0.0.1", port=int(env.get("DAV_PORT") or 5438),
                         dbname="vnmed24", user="vnmed24", password=env["DAV_PASSWORD"],
                         row_factory=dict_row, connect_timeout=3,
                         options="-c default_transaction_read_only=on -c statement_timeout=3000") as db:
        return db.execute("""
            SELECT p.sku_code AS sku, m.name, m.strength, m.form, m.ingredient,
                   m.registration, m.manufacturer, p.pack AS packaging, p.unit,
                   p.wholesale, p.declared_at, p.external_id AS source_id
            FROM public.dav_catalog m JOIN public.dav_packages p ON p.medicine_id=m.id
            ORDER BY p.sku_code
        """).fetchall()


def identity(row):
    return {k: row.get(k) for k in ("sku", "name", "strength", "form", "ingredient",
                                    "registration", "packaging", "unit", "manufacturer")}


def fold(text):
    plain = unicodedata.normalize("NFD", (text or "").lower().replace("đ", "d"))
    return "".join(c for c in plain if not unicodedata.combining(c))


DOSE = re.compile(r"\b\d+(?:[.,]\d+)?\s*(?:mg|mcg|ug|g|ml|iu|%)(?!\w)(?:\s*/\s*(?:\d+\s*)?(?:ml|g|l)\b)?")
FILLER = set("""cho minh toi hoi xin xem tim kiem tra cuu ve thuoc san pham loai nay do kia con co khong
kho ton hang bao nhieu gia ban tien mot hop vi vien cai chai tui mua duoc don la gi va voi nao
the sao cong dung tac chi dinh de lam cach su uong huong dan thong tin quan nhiet tiet
can nhu kha nhung trong o nha sl so luong het giup nhe a cua lieu tinh trang hay vay ko k thi
luu tru tu lanh hien tai dang biet ay day chua oi may dieu tri muc dich
buon ke khai du kien dong vnd nhi ah ma toan bo muon le moi ben""".split())


def strength(text):
    return re.sub(r"\s+", "", fold(text)).replace(",", ".")


def words(text):
    return tuple(ALIASES.get(w, w) for w in re.findall("[a-z0-9]+", DOSE.sub(" ", fold(text))))


def signature(text):
    """Preserve compound strengths as printed on the label, including % and ratios."""
    tokens = re.findall(r"[a-z]+|\d+(?:[.,]\d+)?|[%/+]", fold(text))
    return tuple(t.replace(",", ".") for t in tokens if t not in FILLER)


@lru_cache(maxsize=45000)
def terms(name, ingredient):
    return set(words(name)), set(words(ingredient)), signature(name)


def resolve(rows, question, selected, *, mode=None, evidence=None):
    """Rank product name and ingredient independently. Keep IDs inside the service."""
    if evidence is None:
        evidence = {}
    evidence.update(match="none", alias=False, context=False)
    q = fold(question)
    explicit = re.search(r"\bsku-[a-z0-9]+\b", q)
    key = explicit.group().upper() if explicit else (selected or "").upper()
    current = next((r for r in rows if r["sku"].upper() == key), None) if key else None
    if explicit:
        evidence.update(match="sku")
        return [current] if current else []
    doses = [strength(d) for d in DOSE.findall(q)]
    tokens = set(words(q)) - FILLER
    label = signature(q)
    evidence["alias"] = any(ALIASES.get(t, t) != t for t in label)
    if len(label) > 1 and len(set(label)) == 1:
        evidence["match"] = "vague"
        return []
    if not tokens:
        if not current:
            return []
        if not doses or doses == [strength(current["strength"])]:
            evidence.update(match="context", context=True)
            return [current]
        ingredient = current["ingredient"] or ""
        if not ingredient or ";" in ingredient or "+" in ingredient:
            return []
        tokens = set(words(ingredient.split("(")[0]))
        if not tokens:
            return []
    exact, names, ingredients = [], [], []
    for r in rows:
        name, ingredient, printed = terms(r["name"], r["ingredient"])
        # Manufacturer notes and addresses are not part of the searchable brand.
        if label and label == printed:
            exact.append(r)
        if doses and doses != [strength(r["strength"])]:
            continue
        if tokens <= name and tokens <= set(words(r["name"].split("(")[0])):
            names.append(r)
        if tokens <= ingredient:
            ingredients.append(r)

    brands = exact or names
    active = ingredients
    if not mode and brands and active and {x["sku"] for x in brands} != {x["sku"] for x in active}:
        evidence.update(match="name_ingredient_conflict")
        return list({r["sku"]: r for r in brands + active}.values())
    if mode == "ingredient" or (not mode and not brands):
        evidence["match"] = "ingredient" if active else "none"
        return active
    evidence["match"] = "exact_name" if exact else ("partial_name" if names else "none")
    return brands


def product_card(row):
    return dict(identity(row), wholesale=row.get("wholesale"), declared_at=row.get("declared_at"),
                stock_status="UNKNOWN")
