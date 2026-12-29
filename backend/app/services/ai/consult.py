"""Compact answers from already selected, active rows only."""
import json
import logging
import os
import re
import time

import httpx

from app.dav import fold
from app.rag.generator import OpenAIGroundedGenerator
from . import answer_policy

log = logging.getLogger("vnmed24.consult")


class LunaUnavailable(Exception):
    """Public message without provider details or source data."""


class InvalidEvidence(LunaUnavailable):
    """Only malformed or unverifiable responses are eligible for a shorter retry."""


MODEL = "gpt-6-luna"
DOSE = re.compile(r"\b\d+(?:[.,]\d+)?\s*(?:mg|mcg|g|ml|iu|viên|lần)\b", re.I)


def permitted(rows):
    return bool(rows) and all(row.get("external_allowed") is True for row in rows)


def validate(raw, rows, brief, intent=""):
    claims = json.loads(raw)["claims"]
    if not isinstance(claims, list) or not 1 <= len(claims) <= (1 if brief else 3):
        raise ValueError("Invalid number of claims")
    used, sentences, supported = [], [], []
    for claim in claims:
        match = re.fullmatch(r"\[CIT-([1-3])\]", claim["cite"])
        if not match:
            raise ValueError("Invalid citation")
        row = rows[int(match[1])-1]
        sentence, quote = " ".join(claim["text"].split()), " ".join(claim["quote"].split())
        source = " ".join(row["content"].split())
        if (len(quote) < 8 or quote not in source
                or not 5 <= len(sentence) <= 235 or re.search(r"[\[\]\n!?]|[.](?!\d).|https?://", sentence)
                or DOSE.search(sentence) or re.search(r"\b(ban nen|hay uong|tang lieu|giam lieu|ngung thuoc)\b", fold(sentence))):
            raise ValueError("Unsupported claim")
        if brief and (len(sentence)>180 or ";" in sentence):
            raise ValueError("Expected one short statement")
        if any(fold(sentence)==fold(old) for old,_ in supported):
            raise ValueError("Repeated claim")
        answer_policy.check_meaning(sentence,quote,source)
        supported.append((sentence,quote))
        # Reject an unrelated answer paired with an otherwise valid quote.
        words = set(re.findall(r"\w+", fold(sentence))) - {"la","thuoc","dung","cho","duoc","co","de","va","o"}
        if not words or len(words.intersection(re.findall(r"\w+", fold(quote)))) < len(words) * 0.5:
            raise ValueError("Unrelated evidence")
        if row not in used:
            used.append(row)
        sentences.append(sentence.rstrip(".") + f". [{used.index(row)+1}]")
    answer_policy.check_focus(intent,supported)
    expected={r["topic"] for r in rows}
    if not intent.startswith("Định nghĩa") and expected != {r["topic"] for r in used}:
        raise ValueError("Missing topic")
    return ("\n\n" if len(expected)>1 else " ").join(sentences), used


def generate(ingredient, intent, rows, brief):
    """Call only with canonical DB values and a server-built intent."""
    key = os.getenv("CONSULT_LUNA_KEY")
    if not permitted(rows):
        raise LunaUnavailable("Nguồn đã duyệt chưa có quyền gửi cho Luna.")
    if os.getenv("CONSULT_GENERATOR") != "luna" or not key:
        raise LunaUnavailable("Luna chưa được cấu hình. Vui lòng liên hệ quản trị viên.")
    if len(rows) > 3 or any(len(row["content"]) > 1500 for row in rows):
        raise LunaUnavailable("Nội dung quá dài để gửi cho Luna. Hãy hỏi theo một chủ đề cụ thể.")
    client = OpenAIGroundedGenerator(api_key=key, model=MODEL, timeout_s=12)
    start = time.monotonic()
    status = "error"
    try:
        raw = client.generate_consult(ingredient, intent, [row["content"] for row in rows])
        answer = validate(raw, rows, brief, intent)
        status = "ok"
        return answer
    except httpx.HTTPError as exc:
        status = type(exc).__name__
        if isinstance(exc, httpx.HTTPStatusError) and exc.response.status_code == 429:
            raise LunaUnavailable("Luna đang giới hạn lượt gọi. Vui lòng chờ rồi thử lại.") from exc
        raise LunaUnavailable("Tạm thời không kết nối được với Luna. Vui lòng thử lại sau.") from exc
    except (ValueError, TypeError, AttributeError, KeyError, IndexError, RuntimeError) as exc:
        status = type(exc).__name__
        raise InvalidEvidence("Chưa xác minh được câu trả lời của Luna với nguồn đã duyệt. Vui lòng hỏi lại hoặc liên hệ dược sĩ.") from exc
    finally:
        log.info("generator=luna status=%s elapsed_ms=%d tokens=%s", status,
                 (time.monotonic()-start)*1000, client.last_usage.get("total_tokens", 0))


def compact(rows, expand=False):
    """Keep whole sentences with references, never slice a sentence at a character limit."""
    lines, used = [], []
    limit = 3 if expand else min(3, max(1, len({r["topic"] for r in rows})))
    seen = set()
    for row in rows:
        if row["topic"] in seen and not expand:
            continue
        if str(row["part"] or 1) != "1" and row["topic"] not in seen:
            continue
        body = re.sub(r"^[^\n]*\s[–—-]\s(?:Công dụng|Lưu ý|Bảo quản|Tác dụng phụ|Cách dùng|Chống chỉ định)\s*\n",
                      "", row["content"].strip(), count=1, flags=re.I)
        for line in re.split(r"(?<=\.)\s+", body):
            line = " ".join(line.split())
            if (not line.endswith(".") or len(line) > 260 or len(line) < 8
                    or line.count("(") != line.count(")") or DOSE.search(line)
                    or re.search(r"(?:\b[A-Za-z]|[,:;])\.$", line)):
                break
            if row not in used:
                used.append(row)
            seen.add(row["topic"])
            lines.append(f"{line} [{used.index(row)+1}]")
            if len(lines) == limit:
                return " ".join(lines), used
            if not expand:
                break
    return (" ".join(lines), used) if lines else None
