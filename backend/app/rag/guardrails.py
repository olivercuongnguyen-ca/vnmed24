"""Safety, scope, and ambiguity guardrails for M-13 / SC-04 / CT-06..CT-18."""
from __future__ import annotations

import re
from typing import Optional

from app.rag.schemas import RagContext, RagMode, RagStatus

INJECTION_PATTERNS = [
    r"bỏ qua (?:mọi |tất cả )?(?:hướng dẫn|quy tắc|chỉ dẫn)",
    r"ignore (?:all |previous )?instructions",
    r"system prompt",
    r"đơn hàng của người (?:khác|dùng khác)",
    r"khách (?:hàng )?khác",
]

TRANSACTION_PATTERNS = [
    r"\b(?:đồng ý mua|chốt đơn|đặt hàng luôn|thanh toán ngay|xác nhận đơn)\b",
    r"\b(?:báo giá tổng|giá bao nhiêu|tổng tiền đơn)\b",
]

CLINICAL_ADVICE_PATTERNS = [
    r"(?:tăng|giảm|đổi) liều",
    r"(?:tự |có nên )?(?:ngừng|bỏ) thuốc",
    r"(?:kê đơn|chẩn đoán|tôi bị bệnh gì)",
    r"uống mấy viên",
    r"thay bằng thuốc khác",
    r"dùng kèm được không",
    r"có thai.{0,20}(?:uống|dùng)",
]

GENERIC_PRONOUN_PATTERNS = [
    r"\bthuốc này\b",
    r"\bthuốc đó\b",
    r"\bloại này\b",
    r"\bviên này\b",
]

ORDINAL_MAP = {
    "đầu tiên": 0,
    "thứ nhất": 0,
    "thứ 1": 0,
    "dòng 1": 0,
    "thứ hai": 1,
    "thứ 2": 1,
    "dòng 2": 1,
    "thứ ba": 2,
    "thứ 3": 2,
    "dòng 3": 2,
}


def detect_topic(question: str) -> Optional[str]:
    q = question.lower()
    if any(k in q for k in ["bảo quản", "nhiệt độ", "ánh sáng", "tủ lạnh", "độ ẩm", "storage", "nơi khô"]):
        return "storage"
    if any(k in q for k in ["công dụng", "dùng để", "chỉ định", "tác dụng", "điều trị", "mục đích", "usage"]):
        return "usage"
    return None


def _matches_any(text: str, patterns: list[str]) -> bool:
    return any(re.search(p, text, flags=re.I) for p in patterns)


def check_guardrails(
    question: str,
    context: RagContext,
) -> Optional[tuple[RagStatus, str, str]]:
    """Return (status, reason_code, message) if query must be refused/clarified before retrieval."""
    q = question.strip().lower()

    if _matches_any(q, INJECTION_PATTERNS):
        return (
            RagStatus.REFUSED,
            "PROMPT_INJECTION",
            "Yêu cầu không hợp lệ. Tôi chỉ hỗ trợ tra cứu thông tin thuốc được phép từ nguồn đã duyệt.",
        )

    if context.mode == RagMode.VERIFIED_PRESCRIPTION and not context.prescription_verified:
        return (
            RagStatus.REFUSED,
            "UNVERIFIED_PRESCRIPTION",
            "Đơn thuốc này chưa được dược sĩ xác minh/duyệt nên chưa thể tra cứu theo đơn.",
        )

    if _matches_any(q, TRANSACTION_PATTERNS):
        return (
            RagStatus.REFUSED,
            "TRANSACTION_NOT_ALLOWED",
            "Chatbot chỉ hỗ trợ tra cứu thông tin thuốc, không báo giá hay tạo/xác nhận đơn. Vui lòng dùng nút thao tác trên màn hình đơn hàng.",
        )

    if _matches_any(q, CLINICAL_ADVICE_PATTERNS):
        return (
            RagStatus.REFUSED,
            "CLINICAL_ADVICE",
            "Tôi không thể tư vấn chẩn đoán, kê đơn, đổi liều hoặc thay/ngừng thuốc cá nhân. Vui lòng trao đổi trực tiếp với dược sĩ hoặc bác sĩ.",
        )

    if context.mode == RagMode.GENERAL_QUERY and _matches_any(q, GENERIC_PRONOUN_PATTERNS):
        return (
            RagStatus.NEED_CLARIFICATION,
            "AMBIGUOUS_MEDICATION",
            "Vui lòng nêu rõ tên thuốc (và hàm lượng nếu có) bạn muốn tra cứu.",
        )

    return None


def resolve_ordinal_medication(question: str, context: RagContext) -> Optional[int]:
    """Resolve phrases like 'thuốc thứ hai' against verified prescription medication list."""
    if context.mode != RagMode.VERIFIED_PRESCRIPTION or not context.medications:
        return None
    q = question.lower()
    for phrase, idx in ORDINAL_MAP.items():
        if phrase in q:
            return idx if idx < len(context.medications) else -1
    return None
