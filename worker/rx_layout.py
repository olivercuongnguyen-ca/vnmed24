"""Local evidence for row boundaries and dispensing counts. Never use a dosing schedule."""

import re
from dataclasses import dataclass
from functools import lru_cache
from io import BytesIO

import numpy as np
from PIL import Image

from .catalog import fold
from .dav_terms import UNITS


@dataclass(frozen=True)
class Box:
    x: float
    y: float
    h: float
    text: str


@lru_cache(maxsize=1)
def engine():
    from rapidocr_onnxruntime import RapidOCR

    return RapidOCR(intra_op_num_threads=3, inter_op_num_threads=1)


def boxes(image):
    scale = min(3, max(1, 1080 / image.width), 2400 / image.height)
    resized = image.resize((round(image.width * scale), round(image.height * scale)))
    hits, _ = engine()(np.asarray(resized), use_cls=False)
    result = []
    for quad, text, score in hits or []:
        if score < 0.60:
            continue
        a, b = quad[0], quad[2]
        result.append(
            Box(
                (a[0] + b[0]) / (2 * scale),
                (a[1] + b[1]) / (2 * scale),
                abs(b[1] - a[1]) / scale,
                re.sub(r"\s+", "", fold(text)),
            )
        )
    return result


def rules(mask):
    indices = np.flatnonzero(mask)
    return [
        int(group.mean())
        for group in np.split(indices, np.where(np.diff(indices) > 1)[0] + 1)
        if group.size
    ]


def grid(image, hits):
    """Recognize STT / Thuốc / Đơn vị / Số lượng, excluding totals and other columns."""
    ink = np.asarray(image.convert("L")) < 150
    ys = rules(ink.mean(axis=1) > 0.69)
    for top, bottom in zip(ys, ys[1:]):
        if bottom - top < 8:
            continue
        xs = rules(ink[top:bottom].mean(axis=0) > 0.84)
        if len(xs) < 5:
            continue

        def cell(col, y1, y2):
            return "".join(
                b.text
                for b in sorted(hits, key=lambda v: v.y)
                if xs[col] < b.x < xs[col + 1] and y1 < b.y < y2
            )

        if cell(0, top, bottom) != "stt" or "thuoc" not in cell(1, top, bottom):
            continue
        has_count = "donvi" in cell(2, top, bottom) and "lu" in cell(3, top, bottom)
        rows = []
        for end in ys[ys.index(bottom) + 1 :]:
            name = cell(1, bottom, end)
            if (
                "tongcong" in name
                or "tongtien" in name
                or ink[bottom:end, xs[1]].mean() < 0.65
            ):
                break
            if end - bottom < 6:
                break
            count = cell(3, bottom, end) if has_count else ""
            unit = cell(2, bottom, end)
            pack = (
                (int(count), UNITS[unit])
                if unit in UNITS and re.fullmatch(r"\d{1,6}", count)
                else None
            )
            rows.append((name, pack, (xs[1] + 1, bottom + 1, xs[2], end)))
            bottom = end
        return rows
    return []


def key(text):
    return re.sub(r"[^a-z0-9]", "", fold(text))


def anchored(name, text):
    prefix = key(name)[:8]
    return len(prefix) >= 3 and re.sub(r"^\d+[.)]?", "", key(text)).startswith(prefix)


def evidence(name, hits):
    anchors = [b for b in hits if anchored(name, b.text)]
    if len(anchors) != 1:
        return None
    (a,) = anchors
    matches = []
    for b in hits:
        if b.x <= a.x or abs(a.y - b.y) > 0.5 * a.h:
            continue
        m = re.fullmatch(r"(sl[:.]?)?(\d{1,6})([a-z]+|l0)", b.text)
        if not m:
            continue
        if not m[1] and not any(
            h.y < a.y
            and abs(h.x - b.x) < 2 * a.h
            and re.fullmatch("s[o06]lur?ong", h.text)
            for h in hits
        ):
            continue
        unit = UNITS.get(m[3].replace("l0", "lo"))
        if unit:
            matches.append((int(m[2]), unit))
    return matches[0] if len(matches) == 1 else None


def read_layout(raw, read):
    image = Image.open(BytesIO(raw)).convert("RGB")
    hits = boxes(image)
    cells = grid(image, hits)
    if image.width < 900:
        scale = min(3, 1080 / image.width, 1920 / image.height)
        buf = BytesIO()
        image.resize(
            (round(image.width * scale), round(image.height * scale)),
            Image.Resampling.LANCZOS,
        ).save(buf, format="PNG")
        raw = buf.getvalue()
    result = read(raw)
    rows = result.get("medications", []) if isinstance(result, dict) else []
    if not isinstance(rows, list) or not all(
        isinstance(r, dict) and isinstance(r.get("drug_name") or "", str) for r in rows
    ):
        raise ValueError()
    if not cells:
        return result, [evidence(r.get("drug_name") or "", hits) for r in rows]
    if len(cells) > 30:
        raise ValueError()
    if len(rows) != len(cells) or any(
        not anchored(r.get("drug_name") or "", c[0]) for r, c in zip(rows, cells)
    ):
        # Only retry a bounded number of cells. No re-use of a merged prediction.
        if len(cells) > 12:
            raise ValueError()
        rows = []
        for name, _, rect in cells:
            buf = BytesIO()
            crop = image.crop(rect)
            factor = min(5, max(1, 660 // crop.width))
            crop.resize(
                (crop.width * factor, crop.height * factor), Image.Resampling.LANCZOS
            ).save(buf, format="PNG")
            single = read(buf.getvalue(), single=True).get("medications", [])
            if len(single) != 1 or not anchored(single[0].get("drug_name") or "", name):
                raise ValueError()
            item = dict(single[0], package_count=None, route=None, form=None)
            # Only normalize repeated numeric suffixes confirmed by the original cell.
            repeated = re.fullmatch(
                r"(\d+)(mg)?\s*[-–—]\s*\1mg", item.get("strength") or "", re.I
            )
            if repeated and name.endswith(fold(repeated[0]).replace(" ", "")):
                if not repeated[2] and not item["drug_name"].endswith(repeated[1]):
                    item["drug_name"] += " " + repeated[1]
                item["strength"] = repeated[1] + "mg"
            rows.append(item)
    return {"medications": rows}, [c[1] for c in cells]
