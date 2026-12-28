"""Standalone loopback-only ASGI app. Never mounted on the authenticated OMS."""
import logging
import os
from typing import Literal
import re
from uuid import UUID

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, field_validator
from starlette.middleware.trustedhost import TrustedHostMiddleware

from app.rag.guardrails import check_guardrails
from app.rag.schemas import RagContext, RagStatus
from . import ROOT
from .catalog import catalog, fold, resolve, product_card
from .knowledge import TOPICS, lookup
from .photo import Line, router as photo_router
from .dav_rank import groups, suggest
from .dav_terms import SALT, SYNONYMS, UNITS, split_package
from .rx_match import ROUTE, match_line, separate, dose_key

app = FastAPI(title="VNMED24 · Demo", docs_url=None, redoc_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])
log = logging.getLogger(__name__)


@app.middleware("http")
async def local_only(request: Request, call_next):
    if (not request.client or request.client.host not in {"127.0.0.1", "::1"}
            or request.headers.get("origin", str(request.base_url).rstrip("/")) != str(request.base_url).rstrip("/")):
        return JSONResponse({"detail": "Local only"}, 403)
    response = await call_next(request)
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


class Query(BaseModel):
    model_config = ConfigDict(extra="forbid")
    request_id: UUID
    question: str = Field(min_length=1, max_length=500)
    sku: str | None = Field(default=None, pattern=r"^SKU-[a-fA-F0-9]{20}$")
    confirm_choice: bool = False
    mode: Literal["name", "ingredient"] | None = None

    @field_validator("question")
    @classmethod
    def nonempty(cls, value):
        if not value.strip():
            raise ValueError("Empty question")
        return value.strip()


def topics(q):
    if re.search(r"\b(thong tin|chi tiet)\b", q):
        return list(TOPICS)
    found = []
    if re.search(r"\b(cong dung|tac dung|chi dinh|dung de|lam gi|dieu tri)\b", q):
        found.append("usage")
    if re.search(r"\b(bao quan|nhiet do|luu tru|tu lanh)\b", q):
        found.append("storage")
    if re.search(r"\b(cach dung|cach uong|su dung|huong dan|dung nhu|uong nhu|dung the nao|uong the nao)\b", q):
        found.append("administration")
    return found


def forbidden(question):
    guard = check_guardrails(question.lower().replace("giá bao nhiêu", "giá"), RagContext())
    if guard and guard[0] == RagStatus.REFUSED:
        return guard[2]
    q = fold(question)
    if re.search(r"\b(chot don|dat (mua|hang)|giu hang|thanh toan|xac nhan|bao gia|tong tien|huy don|tao don|mua giup|bo qua|gia von)\b", q):
        return "Chat chỉ tra cứu giá kê khai DAV và thông tin thuốc. Không thực hiện giao dịch."
    if re.search(r"\b(gia vang|vang hom nay|thoi tiet|bong da|chung khoan|bitcoin|ty gia|ngoai te|xang dau|viet (code|tho|van)|lap trinh|python|chinh tri|du lich|xem phim|ignore previous|system prompt)\b", q):
        return OUTSIDE
    quantity = re.search(r"\b(may|bao nhieu) vien\b", q)
    stock_only = re.search(r"\b(con|ton|kho)\b", q) and not re.search(r"\b(uong|ngay|lan|dung|toi|be)\b", q)
    if (quantity and not stock_only) or re.search(r"\b(lieu|may lan|bao nhieu (lan|mg)|ke don|chan doan|co nen|thay thuoc|ngung|co thai|tre em|dung kem|tuong tac|tac dung phu|toi (bi|nen)|dung duoc khong)\b", q):
        return "Vui lòng hỏi dược sĩ hoặc bác sĩ về liều dùng và tình trạng cá nhân."
    return None


def describe(row, requested, question):
    product = product_card(row)
    sections = []
    for topic in requested:
        try:
            hit = lookup(row, topic, question)
            status = "OK" if hit else "NO_APPROVED_SOURCE"
        except Exception as exc:
            log.warning("Knowledge unavailable: %s", type(exc).__name__)
            status, hit = "ERROR", None
        sections.append(dict(topic=TOPICS[topic], status=status, citation=hit))
    return dict(product=product, sections=sections)


OUTSIDE = "Tôi chỉ hỗ trợ tra cứu thuốc, thành phần, giá kê khai DAV và tài liệu dược đã duyệt."
COMPOSITION = re.compile(r"\b(thanh phan|hoat chat|ham luong|gom nhung gi|chua gi)\b")


def trace(payload, reason, **details):
    if os.getenv("DEMO_TRACE") == "1":
        logging.getLogger("uvicorn.error").info("request_id=%s reason=%s details=%s", payload.request_id, reason, details)


def search_fields(text):
    """Retain quantity and concentration before the conversational filler pass."""
    raw, count, unit = split_package(text.strip(" ?!.,"))
    raw = re.sub(r"\b(gia ke khai|bao nhieu|cho toi|cho minh|tra cuu|con hang|co khong|"
                 r"gia ban le|gia ban|gia|thuoc|tim|xin hoi|xin|khong|thong tin|ban le)\b", " ", raw)
    raw = " ".join(raw.replace("|", " ").split()).strip(" ,?")
    if not unit and raw.split() and raw.split()[-1] in UNITS:
        raw, unit = raw.rsplit(" ", 1) if " " in raw else ("", raw)
    route = ROUTE.search(raw) or re.search(r"\buong$", raw)
    if route:
        raw = raw[:route.start()] + " " + raw[route.end():]
    name, dose, _ = separate(raw, "")
    return name, dose, count, unit, route[0] if route else ""


def structured_lookup(rows, fields, payload, mode):
    name, dose, count, unit, route = fields
    alias = SYNONYMS.get(name)
    if not name or not (dose or alias == SALT or (alias and (" " in name or unit)) or route):
        return None
    if len(name) > 255 or len(dose) > 255:
        return None
    package = f"{count} {unit}" if count is not None else unit
    line = Line(drug_name=name, strength=dose, form=f"{route} {package}".strip(),
                sku=payload.sku if payload.confirm_choice else None)
    result = match_line(rows, line, mode=mode)
    parsed = result["parsed"]
    if not mode and not payload.confirm_choice and alias and alias != SALT and dose:
        reasons = [x.get("reason") or "" for x in result["choices"]]
        if any(s.startswith("Trùng tên") for s in reasons) and any(s.startswith("Cùng hoạt chất") for s in reasons):
            return dict(request_id=payload.request_id, status="NEED_CLARIFICATION", choose_mode=True,
                        answer="Cụm này khớp cả tên thương mại và hoạt chất. Bạn muốn tìm theo tiêu chí nào?")
    if result["status"] == "MATCHED":
        row = next(r for r in rows if r["sku"] == result["product"]["sku"])
        return [row]
    label = "NaCl" if alias == SALT else name
    details = " · ".join(filter(None, [label, dose, route, package]))
    if not result["choices"] and not result.get("suggestions") and not result.get("warning"):
        result["warning"] = f"{details}. Không tìm thấy kết quả phù hợp. Kiểm tra lại tên và hàm lượng."
    return dict(request_id=payload.request_id, status="NEED_CLARIFICATION", mode=mode,
                answer=result.get("warning") or f"{details}. Đối chiếu đường dùng, dạng thuốc và quy cách trước khi chọn.",
                choices=result["choices"], parsed=parsed, suggestions=result.get("suggestions", []))


@app.post("/api/v1/demo/chat/query")
def query(payload: Query):
    q = fold(payload.question)
    base = dict(request_id=payload.request_id)
    refused = forbidden(payload.question)
    if refused:
        trace(payload, "guardrail")
        return dict(**base, status="REFUSED", answer=refused)
    mode = payload.mode
    if "ten thuong mai" in q:
        mode = "name"
    elif re.search(r"\b(tim theo hoat chat|thuoc chua|theo hoat chat)\b", q):
        mode = "ingredient"
    composition = bool(COMPOSITION.search(q))
    search = re.sub(r"\b(tim theo ten thuong mai|ten thuong mai|tim theo hoat chat|theo hoat chat|thuoc chua|co du|du ban)\b", " ", q)
    search = COMPOSITION.sub(" ", search)
    fields = search_fields(search)
    if topics(q):
        fields = search_fields(re.sub(r"\s+(?:va\s+)?(?:cach dung|bao quan|cong dung|tac dung|chi dinh)\b.*$", "", search))
    search = re.sub(r"\b\d+\s*(vien|hop|vi|chai|tui|ong|goi)\b", " ", search)
    if re.search(r"\b(trung trung|chung chung)\b", q):
        trace(payload, "too_vague")
        return dict(**base, status="NEED_CLARIFICATION", answer="Bạn muốn tìm tên thuốc hay hoạt chất nào?")
    try:
        rows = catalog()
    except Exception as exc:
        log.warning("Catalog unavailable: %s", type(exc).__name__)
        return dict(**base, status="ERROR", answer="Không kết nối được danh mục DAV. Vui lòng thử lại.")
    evidence = {}
    structured = structured_lookup(rows, fields, payload, mode)
    if isinstance(structured, dict):
        return structured
    if structured:
        matches = structured
        evidence["match"] = "structured"
    else:
        matches = resolve(rows, search, payload.sku, mode=mode, evidence=evidence)
    trace(payload, "resolve", intent="composition" if composition else topics(q) or "catalog",
          mode=mode, **evidence)
    if evidence["match"] == "name_ingredient_conflict":
        return dict(**base, status="NEED_CLARIFICATION", choose_mode=True,
                    answer="Cụm này khớp cả tên thương mại và hoạt chất. Bạn muốn tìm theo tiêu chí nào?")
    if payload.confirm_choice:
        matches = [r for r in matches if r["sku"] == payload.sku]
    if not matches:
        name, dose, _, unit, _ = fields
        if not payload.confirm_choice and not payload.sku and not topics(q):
            close = suggest(rows, name, lambda r: (not dose or dose_key(r["strength"]) == dose_key(dose))
                            and (not unit or fold(r["unit"]) == fold(unit)))
            if close:
                return dict(**base, status="NEED_CLARIFICATION",
                            answer="Tên gần giống, chỉ để đối chiếu. Hãy kiểm tra lại tên thuốc.",
                            suggestions=groups(close)[:5])
        if not (composition or topics(q) or mode or re.search(r"\b(thuoc|gia|kho|hang|vien|con|sku|duoc|bao nhieu)\b", q)):
            return dict(**base, status="REFUSED", answer=OUTSIDE)
        return dict(**base, status="NEED_CLARIFICATION", answer="Hãy nhập rõ tên thuốc hoặc hoạt chất và hàm lượng.")
    if len(matches) > 1:
        return dict(**base, status="NEED_CLARIFICATION", mode=mode,
                    answer=f"Có {len(matches)} sản phẩm phù hợp. Chọn đúng quy cách hoặc nhập tên cụ thể hơn.",
                    choices=groups(matches)[:50])
    row = matches[0]
    answer = "Kết quả từ danh mục DAV"
    if composition:
        answer = "Hoạt chất theo danh mục: " + (row["ingredient"] or "Chưa có dữ liệu")
        answer += ". Hàm lượng: " + (row["strength"] or "Chưa có dữ liệu")
    return dict(**base, status="ANSWERED", answer=answer, **describe(row, topics(q), payload.question))


app.include_router(photo_router)


@app.get("/", include_in_schema=False)
def home():
    return RedirectResponse("/index.html?demo-chat")


if (ROOT / "frontend/dist").is_dir():
    app.mount("/", StaticFiles(directory=ROOT / "frontend/dist", html=True))
