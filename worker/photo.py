"""Local synthetic image drafts. No file storage, transactions or automatic lookup."""

from contextlib import ExitStack, asynccontextmanager
import re
from io import BytesIO
from threading import Lock, Timer

from fastapi import HTTPException
from fastapi.concurrency import run_in_threadpool
from PIL import Image, ImageOps

from .chat_extract import predict_page
from .local import server
from .catalog import fold
from .rx_layout import read_layout
from .rx_match import dose_key, separate, single_dose
from .dav_terms import QTY, split_package


class LocalReader:
    """One local worker, unloaded after a short idle period or twelve images."""

    def __init__(self):
        self.lock = Lock()
        self.stack = ExitStack()
        self.predict = None
        self.timer = None
        self.count = 0

    def _release(self):
        if self.timer:
            self.timer.cancel()
            self.timer = None
        self.predict = None
        self.count = 0
        self.stack.close()

    def close(self, expected=None):
        with self.lock:
            if expected is None or self.timer is expected:
                self._release()

    def read(self, raw, single=False):
        with self.lock:
            if self.timer:
                self.timer.cancel()
            try:
                if self.predict is None:
                    self.predict = self.stack.enter_context(server())
                result = predict_page(self.predict, raw, single)
            except Exception:
                self._release()
                raise
            self.count += 1
            if self.count >= 12:
                self._release()
            else:
                timer = Timer(60, lambda: self.close(timer))
                timer.daemon = True
                self.timer = timer
                timer.start()
            return result


reader = LocalReader()


@asynccontextmanager
async def lifespan(app):
    try:
        yield
    finally:
        await run_in_threadpool(reader.close)


gate = Lock()
LIMIT = 10_000_000


def clean_image(raw):
    try:
        with Image.open(BytesIO(raw), formats=["JPEG", "PNG"]) as im:
            if im.width * im.height > 20_000_000 or getattr(im, "n_frames", 1) != 1:
                raise ValueError()
            image = ImageOps.exif_transpose(im).convert("RGB")
            image.thumbnail((1920, 1920), Image.Resampling.LANCZOS)
            image.info.clear()
            buf = BytesIO()
            image.save(buf, format="PNG")
            return buf.getvalue()
    except (ValueError, OSError, Image.DecompressionBombError, SyntaxError):
        raise HTTPException(
            422, "Ảnh không hợp lệ. Dùng JPEG/PNG tối đa 20 triệu điểm ảnh."
        ) from None


def draft(result, evidence=()):
    rows = result.get("medications") if isinstance(result, dict) else None
    if not isinstance(rows, list) or not 1 <= len(rows) <= 30:
        raise ValueError()
    output = []
    for index, row in enumerate(rows):
        if not isinstance(row, dict):
            raise ValueError()

        def field(key):
            value = row.get(key) or ""
            if not isinstance(value, str) or len(value) > 255 or "|" in value:
                raise ValueError()
            return " ".join(value.split())

        name, dose, form = field("drug_name"), field("strength"), field("form")
        route = field("route")
        # Some models put the whole directions line in form.
        route_match = re.match(
            r"^(dùng ngoài(?: da)?|đường uống|uống|nhỏ mũi|nhỏ mắt|xịt mũi|súc miệng|bôi ngoài da|tiêm truyền|tiêm)\b",
            route or form,
            re.I,
        )
        route = route_match[1] if route_match else ""
        if not re.fullmatch(
            r"(viên (nén|nang|sủi|đặt)( bao phim| cứng| mềm)?|dung dịch( uống| nhỏ mắt| nhỏ mũi| tiêm truyền| tiêm)?|kem|gel|thuốc mỡ|hỗn dịch|bột|siro)",
            form,
            re.I,
        ):
            form = ""

        # Remove leaked instructions before the legacy free-text quantity parser sees them.
        unsafe = r"\b(?:sang|trua|chieu|toi|ghi chu|cach dung|uong\s+\d)\b"
        suspect = False
        for value in (name, dose):
            cut = re.search(unsafe, fold(value)) or QTY.search(fold(value))
            if cut:
                suspect = True
                if value == name:
                    name = name[: cut.start()].strip()
                else:
                    dose = dose[: cut.start()].strip()
        # Invoice cells often repeat the strength after a dash.
        left, sep, right = re.sub(r"\s*([–—]|\s-)\s*", " – ", name).rpartition(" – ")
        if sep and re.fullmatch(
            r"\d[\d.,\s]*[a-zA-Zµ%]+(?:\s*\+\s*\d[\d.,\s]*[a-zA-Zµ%]+)*", right
        ):
            name, dose = left.strip(), right
            if "+" in dose:
                parts = re.split(r"\s*\+\s*", dose)
                tail = "/".join(parts)
                if fold(name).replace(" ", "").endswith(fold(tail).replace(" ", "")):
                    name = re.sub(
                        r"\d[\d.,\s]*mg\s*/\s*\d[\d.,\s]*mg$", "", name, flags=re.I
                    ).strip()
        # Active ingredient (product) strength. Only use a repeated stem, never an arbitrary note.
        bracket = re.fullmatch(r"([^()]+)\s*\(([^()]+)\)\s*(.*)", name)
        if bracket and single_dose(dose) and dose_key(bracket[3]) == dose_key(dose):
            product, _, mismatch = separate(bracket[2], dose)
            if not mismatch and fold(product.split()[0]) == fold(bracket[1].split()[0]):
                name = product
        repeated = re.fullmatch(
            r"(\d+(?:[.,]\d+)?\s*mg)\s*/\s*(\d+(?:[.,]\d+)?\s*mg)\s*[-–—]\s*(.+)",
            dose,
            re.I,
        )
        if repeated and dose_key(repeated[1] + "+" + repeated[2]) == dose_key(
            repeated[3]
        ):
            dose = repeated[3]
        name, dose, conflict = separate(name, dose)
        fields = dict(drug_name=name, strength=dose, form=form)
        if route:
            fields["route"] = route
        proof = evidence[index] if len(evidence) == len(rows) else None
        pack = field("package_count")
        if proof and proof[0] and pack:
            count, unit = proof
            rest, number, label = split_package(pack)
            if (not rest and (number, label) == proof) or (
                pack.isdecimal() and int(pack) == count
            ):
                fields["package_count"] = f"{count} {unit}"
        fields["uncertain"] = bool(
            suspect
            or conflict
            or row.get("unreadable_fields")
            or not name
            or not dose
            or "package_count" not in fields
        )
        output.append(fields)
    return output


def extract_page(data):
    raw = clean_image(data)
    try:
        return draft(*read_layout(raw, reader.read))
    except (ValueError, KeyError, IndexError, TypeError):
        raise HTTPException(
            422, "Không đọc được danh sách. Hãy chụp lại hoặc nhập tay."
        ) from None
    except (OSError, RuntimeError):
        raise HTTPException(
            503, "VLM local chưa sẵn sàng. Hãy thử lại hoặc nhập tay."
        ) from None
