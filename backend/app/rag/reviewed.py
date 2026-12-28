"""Constrain every RRF branch to a reviewed product and the authorized prescription."""
import re
import os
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
    def generate(self,question,chunks):
        # Build a provider query exclusively from reviewed metadata. Never forward free text.
        if os.getenv("RAG_GENERATOR_MODE")=="openai":
            try:
                prompt="Tóm tắt theo nguồn: "+", ".join(f"{r.medicine_name} {r.topic}" for r in chunks[:3])
                answer,citations=OpenAIGroundedGenerator().generate(prompt,chunks)
                if verify_citations(answer,citations,{r.document_id for r in chunks}):
                    return answer,citations
            except Exception:
                pass
        return super().generate(question,chunks)

