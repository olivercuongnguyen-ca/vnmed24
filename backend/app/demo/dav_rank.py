"""Candidate ranking. Similarity alone never creates a selectable SKU."""
import re
from difflib import SequenceMatcher
from functools import lru_cache

from .catalog import DOSE, fold, identity
import os
if os.getenv("LOCAL_AI_URL"):
    from app.core.ai import nearby
else:
    from .dav_vectors import nearby


def groups(rows):
    # Never collapse distinct formulations or registrations, even with identical names.
    grouped = {}
    for row in rows:
        pack = re.sub(r"(\d)\s+(ml|mg|g)\b", r"\1\2",
                      fold(row.get("packaging") or "").strip(" ,;"))
        key = tuple(row.get(k) for k in ("name", "registration", "manufacturer", "ingredient",
                                        "strength", "form", "unit")) + (pack,)
        if not row.get("registration") or not pack:
            key += (row["sku"],)
        grouped.setdefault(key, []).append(row)
    choices = []
    for variants in grouped.values():
        item = identity(variants[0])
        item["reason"] = variants[0].get("reason")
        if item.get("packaging"):
            item["packaging"] = item["packaging"].strip(" ,;")
        if len(variants) > 1:
            item["variants"] = [dict(sku=r["sku"], wholesale=r.get("wholesale"),
                                     declared_at=r.get("declared_at"), source_id=r.get("source_id"))
                                for r in variants]
        choices.append(item)
    return choices


@lru_cache(maxsize=30000)
def label_key(name):
    label = " ".join(fold(name).split())
    doses = list(DOSE.finditer(label))
    if len(doses) == 1 and doses[0].end() == len(label):
        return label[:doses[0].start()].strip()
    return label


def suggest(rows, text, eligible):
    """Require lexical support even for dense hits to avoid unrelated medicines."""
    key = label_key(text)
    if len(key) < 4 or len(key) > 100:
        return []
    scores = nearby(text)
    ranked = []
    matcher = SequenceMatcher(None, "", key, autojunk=False)
    for row in rows:
        label = label_key(row["name"])
        dense = scores.get(row["name"], 0)
        if not dense and (label[:2] != key[:2] or abs(len(key)-len(label)) > 3):
            continue
        matcher.set_seq1(label)
        if matcher.quick_ratio() < .60 or not eligible(row):
            continue
        ratio = matcher.ratio()
        if ratio < .80 and not (ratio >= .60 and dense >= .75):
            continue
        reason = "Tên gần giống" + (" · BGE-M3" if dense else "")
        ranked.append((.65 * ratio + .35 * dense, dict(row, reason=reason)))
    ranked.sort(key=lambda pair: -pair[0])
    return [row for _, row in ranked[:30]]
