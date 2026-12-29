"""Hybrid RAG orchestration service (AI-03) with privacy-safe audit logging."""
from __future__ import annotations

import time
from typing import Callable, Optional

from app.rag.generator import AnswerGenerator, GroundedExtractiveGenerator, verify_citations
from app.rag.guardrails import check_guardrails, resolve_ordinal_medication
from app.rag.retriever import HybridRetriever
from app.rag.schemas import (
    KnowledgeRecord,
    RagMetadata,
    RagQueryRequest,
    RagResponse,
    RagStatus,
)

RAG_VERSION = "hybrid-rag-1.0.0"
DEFAULT_KB_VERSION = "vnmed24-kb-draft-1.0"


class HybridRagService:
    def __init__(
        self,
        retriever: HybridRetriever,
        generator: Optional[AnswerGenerator] = None,
        kb_version: str = DEFAULT_KB_VERSION,
        audit_sink: Optional[Callable[[dict], None]] = None,
    ):
        self.retriever = retriever
        self.generator: AnswerGenerator = generator or GroundedExtractiveGenerator()
        self.kb_version = kb_version
        self.audit_sink = audit_sink

    def _metadata(self) -> RagMetadata:
        return RagMetadata(
            rag_version=RAG_VERSION,
            knowledge_base_version=self.kb_version,
            embedding_model=self.retriever.embedder.model_name,
        )

    def _audit(self, req: RagQueryRequest, resp: RagResponse):
        if self.audit_sink is None:
            return
        # Privacy-safe: never record raw question text, images, tokens, or patient IDs.
        self.audit_sink({
            "request_id": str(req.request_id),
            "mode": req.context.mode.value,
            "status": resp.status.value,
            "reason_code": resp.reason_code,
            "rag_version": RAG_VERSION,
            "knowledge_base_version": self.kb_version,
            "processing_time_ms": resp.processing_time_ms,
            "generator_mode": getattr(self.generator, "last_generator", type(self.generator).__name__),
        })

    def answer(self, req: RagQueryRequest) -> RagResponse:
        t0 = time.perf_counter()

        guard = check_guardrails(req.question, req.context)
        if guard is not None:
            status, reason_code, msg = guard
            resp = RagResponse(
                request_id=req.request_id,
                status=status,
                answer=msg,
                citations=[],
                reason_code=reason_code,
                processing_time_ms=int((time.perf_counter() - t0) * 1000),
                metadata=self._metadata(),
            )
            self._audit(req, resp)
            return resp

        hits, issue = self.retriever.retrieve(req.question, req.context, top_k=5)
        if issue in ("AMBIGUOUS_MEDICATION", "AMBIGUOUS_STRENGTH"):
            msg = (
                "Vui lòng chọn rõ hàm lượng/dòng thuốc bạn muốn tra cứu vì có nhiều lựa chọn trùng tên."
                if issue == "AMBIGUOUS_STRENGTH"
                else "Chưa xác định được dòng thuốc trong đơn. Vui lòng chọn rõ dòng thuốc cần hỏi."
            )
            resp = RagResponse(
                request_id=req.request_id,
                status=RagStatus.NEED_CLARIFICATION,
                answer=msg,
                citations=[],
                reason_code=issue,
                processing_time_ms=int((time.perf_counter() - t0) * 1000),
                metadata=self._metadata(),
            )
            self._audit(req, resp)
            return resp

        if not hits:
            resp = RagResponse(
                request_id=req.request_id,
                status=RagStatus.REFUSED,
                answer="Chưa có đủ tài liệu đã được duyệt chuyên môn để trả lời câu hỏi này. Vui lòng liên hệ dược sĩ.",
                citations=[],
                reason_code=issue or "INSUFFICIENT_EVIDENCE",
                processing_time_ms=int((time.perf_counter() - t0) * 1000),
                metadata=self._metadata(),
            )
            self._audit(req, resp)
            return resp

        chunks: list[KnowledgeRecord] = [r for r, _ in hits]
        allowed_doc_ids = {
            r.document_id for r in chunks if r.approved_at is not None and r.withdrawn_at is None
        }
        ordinal = resolve_ordinal_medication(req.question, req.context)
        gen_question = req.question
        if ordinal is not None and ordinal >= 0 and chunks:
            med_label = f"{chunks[0].medicine_name} {chunks[0].strength}".strip()
            gen_question = f"{req.question} (Thuốc tương ứng trong đơn: {med_label})"
        answer_text, citations = self.generator.generate(gen_question, chunks)

        if not verify_citations(answer_text, citations, allowed_doc_ids):
            resp = RagResponse(
                request_id=req.request_id,
                status=RagStatus.REFUSED,
                answer="Không thể phát hành câu trả lời vì trích dẫn chưa hợp lệ hoặc chưa được duyệt.",
                citations=[],
                reason_code="INVALID_CITATION",
                processing_time_ms=int((time.perf_counter() - t0) * 1000),
                metadata=self._metadata(),
            )
            self._audit(req, resp)
            return resp

        resp = RagResponse(
            request_id=req.request_id,
            status=RagStatus.ANSWERED,
            answer=answer_text,
            citations=citations,
            reason_code=None,
            processing_time_ms=int((time.perf_counter() - t0) * 1000),
            metadata=self._metadata(),
        )
        self._audit(req, resp)
        return resp
