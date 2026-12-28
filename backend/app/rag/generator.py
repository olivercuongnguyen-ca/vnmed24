"""Grounded answer generator + strict citation verifier (M-12 / CT-13)."""
from __future__ import annotations

import os
import re
from typing import Optional, Protocol

import httpx

from app.rag.schemas import Citation, KnowledgeRecord

CIT_REF_RE = re.compile(r"\[(CIT-\d+)\]")


class AnswerGenerator(Protocol):
    def generate(self, question: str, chunks: list[KnowledgeRecord]) -> tuple[str, list[Citation]]:
        ...


class GroundedExtractiveGenerator:
    """Zero-cost, deterministic grounded generator with strict source attribution."""

    @staticmethod
    def reviewed_sections(rows):
        """Preserve complete V2 sections, with one numbered reference per chunk."""
        return [f"{row['section_title']} [{i}]\n{row['content']}"
                for i,row in enumerate(rows,1)]

    def generate(self, question: str, chunks: list[KnowledgeRecord]) -> tuple[str, list[Citation]]:
        lines: list[str] = []
        citations: list[Citation] = []
        for idx, rec in enumerate(chunks[:3], start=1):
            cid = f"CIT-{idx}"
            label = "Công dụng chung" if rec.topic == "usage" else "Bảo quản"
            content = (rec.body_vi or rec.source_excerpt or "").strip()
            snippet = content[:600] + ("..." if len(content) > 600 else "")
            strength_part = f" {rec.strength}" if rec.strength else ""
            lines.append(f"- **{rec.medicine_name}{strength_part} — {label}:** {snippet} [{cid}]")
            citations.append(
                Citation(
                    citation_id=cid,
                    source_id=rec.document_id,
                    title=rec.title,
                    source_version=rec.source_version,
                    section=rec.topic,
                    source_url=rec.source_url,
                    license=rec.license,
                    excerpt=snippet,
                )
            )
        answer = "Thông tin tham khảo từ tài liệu đã được duyệt:\n" + "\n".join(lines)
        return answer, citations


class OpenAIGroundedGenerator:
    """OpenAI REST API generator via httpx, grounded strictly in approved retrieved chunks.

    Reads OPENAI_API_KEY and OPENAI_MODEL (default: gpt-4o-mini) from environment.
    Never logs keys or sends patient identifiers.
    """

    def __init__(
        self,
        api_key: Optional[str] = None,
        model: Optional[str] = None,
        base_url: str = "https://api.openai.com/v1",
        timeout_s: float = 28.0,
    ):
        self.api_key = api_key or os.getenv("OPENAI_API_KEY", "")
        self.model = model or os.getenv("OPENAI_MODEL", "gpt-4o-mini")
        self.base_url = base_url.rstrip("/")
        self.timeout_s = timeout_s
        self.last_usage: dict = {}

    def generate(self, question: str, chunks: list[KnowledgeRecord]) -> tuple[str, list[Citation]]:
        if not self.api_key:
            raise RuntimeError("OPENAI_API_KEY is not configured")
        selected = chunks[:3]
        citations: list[Citation] = []
        context_blocks: list[str] = []
        for idx, rec in enumerate(selected, start=1):
            cid = f"CIT-{idx}"
            content = (rec.body_vi or rec.source_excerpt or "").strip()[:1200]
            citations.append(
                Citation(
                    citation_id=cid,
                    source_id=rec.document_id,
                    title=rec.title,
                    source_version=rec.source_version,
                    section=rec.topic,
                    source_url=rec.source_url,
                    license=rec.license,
                    excerpt=content[:600],
                )
            )
            context_blocks.append(
                f"[{cid}] Thuốc: {rec.medicine_name} {rec.strength} | Mục: {rec.topic} | Nguồn: {rec.title} ({rec.source_version})\n{content}"
            )

        system_prompt = (
            "Bạn là trợ lý tra cứu thông tin thuốc VNMED24. "
            "CHỈ được trả lời dựa trên các đoạn nguồn được cung cấp bên dưới. "
            "Trả lời ngắn gọn, trực tiếp đúng trọng tâm câu hỏi bằng tiếng Việt và BẮT BUỘC gắn mã trích dẫn như [CIT-1] sau mỗi ý. "
            "Nếu câu hỏi yêu cầu tên tài liệu, đoạn trích hoặc mã phiên bản nguồn, hãy nêu rõ từ thông tin nguồn đi kèm. "
            "Không chẩn đoán, không kê đơn, không tự suy liều dùng cá nhân."
        )
        user_prompt = f"Nguồn đã duyệt:\n\n" + "\n\n".join(context_blocks) + f"\n\nCâu hỏi: {question}"
        body = {
            "model": self.model,
            "temperature": 0,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }
        headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
        with httpx.Client(timeout=self.timeout_s) as client:
            resp = client.post(f"{self.base_url}/chat/completions", headers=headers, json=body)
            if resp.status_code == 400 and "temperature" in resp.text:
                body.pop("temperature", None)
                resp = client.post(f"{self.base_url}/chat/completions", headers=headers, json=body)
            resp.raise_for_status()
        data = resp.json()
        self.last_usage = data.get("usage") or {}
        answer_text = data["choices"][0]["message"]["content"].strip()
        return answer_text, citations


def verify_citations(answer: str, citations: list[Citation], allowed_doc_ids: set[str]) -> bool:
    """CT-13: Block release if answer cites unknown/unapproved IDs or has zero valid citations."""
    if not answer or not citations:
        return False
    cit_map = {c.citation_id: c for c in citations}
    referenced = CIT_REF_RE.findall(answer)
    if not referenced:
        return False
    for ref in referenced:
        c = cit_map.get(ref)
        if c is None or c.source_id not in allowed_doc_ids:
            return False
    return True
