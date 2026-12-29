"""Constrain every RRF branch to a reviewed product and the authorized prescription."""
import logging
import os
import re

logger = logging.getLogger("vnmed24.rag")
from app.rag.generator import GroundedExtractiveGenerator,OpenAIGroundedGenerator,verify_citations
from app.rag.guardrails import resolve_ordinal_medication,detect_topic
from app.rag.retriever import HybridRetriever
from app.rag.schemas import RagMode
from app.demo.catalog import fold,strength
from app.demo.dav_terms import SYNONYMS,same_amount
from app.demo.rx_match import DOSE


class ReviewedRetriever(HybridRetriever):
    def retrieve(self,question,context,top_k=5,*,requested_topic=None):
        pool=self.records
        ordinal=resolve_ordinal_medication(question,context)
        if ordinal==-1:
            return [],"AMBIGUOUS_MEDICATION"
        if context.mode==RagMode.VERIFIED_PRESCRIPTION:
            meds=context.medications if ordinal is None else [context.medications[ordinal]]
            pool=[r for r in pool if any(m.drug_id==r.medicine_code and
                  strength(m.strength)==strength(r.strength) and fold(m.dosage_form)==fold(r.form) for m in meds)]
        q=fold(question)
        labels={r.normalized_ingredient for r in self.records}
        matches={v for k,v in SYNONYMS.items() if re.search(r"(?<!\w)"+re.escape(k)+r"(?!\w)",q)}
        matches.update(v for v in labels if re.search(r"(?<!\w)"+re.escape(v)+r"(?!\w)",q))
        brands={r.medicine_code for r in self.records if re.search(r"(?<!\w)"+re.escape(fold(r.medicine_name))+r"(?!\w)",q)}
        if brands:
            pool=[r for r in pool if r.medicine_code in brands]
        if matches:
            if len(matches)>1:
                return [],"AMBIGUOUS_MEDICATION"
            pool=[r for r in pool if r.normalized_ingredient in matches]
        if not brands and not matches and ordinal is None:
            return [],"MISSING_SOURCE"
        doses=DOSE.findall(q)
        for dose in doses:
            pool=[r for r in pool if strength(dose)==strength(r.strength) or same_amount(dose,r.strength)]
        if not pool:
            return [],"MISSING_SOURCE"
        if len({strength(r.strength) for r in pool})>1:
            return [],"AMBIGUOUS_STRENGTH"
        if len({r.medicine_code for r in pool})>1:
            return [],"AMBIGUOUS_MEDICATION"
        topic=requested_topic or detect_topic(question)
        if not topic:
            return [],"MISSING_SOURCE"
        subset=HybridRetriever(pool,aliases=self.aliases,embedder=self.embedder,vectors=self.vectors)
        return subset.retrieve(question,context,top_k,requested_topic=topic)


class OptionalGenerator(GroundedExtractiveGenerator):
    _TOPIC_VI = {
        "usage": "công dụng chung",
        "storage": "cách bảo quản",
        "administration": "cách dùng",
        "warnings": "lưu ý thận trọng",
        "contra": "chống chỉ định",
        "effects": "tác dụng phụ",
    }
    _COMPLEX_HINTS = ("nguồn", "phiên bản", "trích", "so sánh", "tóm tắt", "tổng hợp", "giải thích", "khác gì", "thứ ", "đầu tiên")

    def __init__(self):
        self.last_generator = "extractive"
        self.last_usage: dict = {}

    def _should_use_llm(self, mode: str, question: str, chunks: list) -> bool:
        if mode == "openai":
            return True
        if mode != "hybrid":
            return False
        q_low = (question or "").lower()
        return len(chunks) > 1 or any(h in q_low for h in self._COMPLEX_HINTS)

    def generate(self,question,chunks):
        # Build a provider query exclusively from reviewed metadata. Never forward free text.
        mode=os.getenv("RAG_GENERATOR_MODE","extractive").strip().lower()
        self.last_usage={}
        if chunks and self._should_use_llm(mode, question, chunks):
            try:
                primary=chunks[0]
                topic_label=self._TOPIC_VI.get(primary.topic,primary.topic)
                med=f"{primary.medicine_name} {primary.strength}".strip()
                prompt=f"Cho biết {topic_label} của {med} dựa trên nguồn đã duyệt."
                q_low=(question or "").lower()
                if any(k in q_low for k in ("nguồn","phiên bản","trích")):
                    prompt+=" Nêu rõ tên tài liệu và mã phiên bản nguồn."
                gen=OpenAIGroundedGenerator()
                answer,citations=gen.generate(prompt,chunks)
                self.last_usage=gen.last_usage
                if verify_citations(answer,citations,{r.document_id for r in chunks}):
                    self.last_generator="hybrid_openai" if mode=="hybrid" else "openai"
                    return answer,citations
                logger.warning("rag_invalid_citation_fallback mode=%s", mode)
            except Exception as exc:
                logger.warning("rag_openai_fallback mode=%s error=%s", mode, type(exc).__name__)
            self.last_generator="fallback_extractive"
            return super().generate(question,chunks)
        self.last_generator="hybrid_extractive" if mode=="hybrid" else "extractive"
        return super().generate(question,chunks)

