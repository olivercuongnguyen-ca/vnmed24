"""Hybrid Retriever: Hard Metadata Filter (BR-05) + Exact/Alias + Keyword + Optional Vector (RRF)."""
from __future__ import annotations

import json
import math
import re
from pathlib import Path
from typing import Optional, Protocol

from app.rag.guardrails import detect_topic, resolve_ordinal_medication
from app.rag.schemas import KnowledgeRecord, RagContext, RagMode

SALT_WORDS = {
    "natri", "sodium", "kali", "potassium", "calci", "calcium",
    "hydroclorid", "hydrochloride", "hcl", "maleat", "maleate",
    "besylat", "besylate", "tartrat", "tartrate", "succinat", "succinate",
    "fumarat", "fumarate", "sulfat", "sulfate", "acetat", "acetate",
    "citrat", "citrate", "mesylat", "mesylate", "dihydrat", "dihydrate",
    "monohydrat", "monohydrate", "trihydrat", "trihydrate", "khan", "anhydrous",
    "proxetil", "axetil",
}
WORD_RE = re.compile(r"[a-z0-9à-ỹ]+", re.I)


def load_aliases(alias_path: Optional[Path] = None) -> dict[str, str]:
    if alias_path is None:
        module_path = Path(__file__).resolve()
        candidates = [module_path.parents[3] / "scripts" / "alias_vn_usan.json"]
        if len(module_path.parents) > 2:
            candidates.append(module_path.parents[2] / "scripts" / "alias_vn_usan.json")
        path = next((candidate for candidate in candidates if candidate.exists()), candidates[0])
    else:
        path = alias_path
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def tokenize(text: str) -> list[str]:
    return [t.lower() for t in WORD_RE.findall(text or "")]


def cosine_similarity(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0.0 or nb == 0.0:
        return 0.0
    return dot / (na * nb)


class Embedder(Protocol):
    model_name: str

    def embed(self, text: str) -> list[float]:
        ...


class NullEmbedder:
    """Zero-dependency fallback embedder when heavy BGE-M3 weights are not installed."""

    model_name = "none (exact+keyword mode)"

    def embed(self, text: str) -> list[float]:
        return []


class BgeM3Embedder:
    """Optional local BAAI/bge-m3 (MIT, 1024-dim) embedder loaded lazily."""

    model_name = "BAAI/bge-m3"

    def __init__(self):
        self._model = None

    def _load(self):
        if self._model is None:
            from sentence_transformers import SentenceTransformer  # type: ignore

            self._model = SentenceTransformer(self.model_name)

    def embed(self, text: str) -> list[float]:
        self._load()
        vec = self._model.encode(text, normalize_embeddings=True)
        return [float(x) for x in vec]


def extract_mentioned_ingredients(question: str, aliases: dict[str, str], known_ingredients: set[str]) -> set[str]:
    tokens = [t for t in tokenize(question) if t not in SALT_WORDS]
    found: set[str] = set()
    for t in tokens:
        mapped = aliases.get(t, t)
        if mapped in known_ingredients:
            found.add(mapped)
        elif t in known_ingredients:
            found.add(t)
    return found


class HybridRetriever:
    """In-memory / repository-backed Hybrid Retriever implementing RRF over exact, keyword, and vector ranks."""

    def __init__(
        self,
        records: list[KnowledgeRecord],
        aliases: Optional[dict[str, str]] = None,
        embedder: Optional[Embedder] = None,
        vectors: Optional[dict[str, list[float]]] = None,
        rrf_k: int = 60,
        weights: tuple[float, float, float] = (2.0, 1.0, 1.2),
    ):
        self.records = records
        self.aliases = aliases if aliases is not None else load_aliases()
        self.embedder: Embedder = embedder or NullEmbedder()
        self.vectors = vectors or {}
        self.rrf_k = rrf_k
        self.w_exact, self.w_kw, self.w_vec = weights

    def _approved_pool(self, context: RagContext) -> tuple[list[KnowledgeRecord], Optional[str]]:
        """Apply strict BR-05 approval filter and M-14 prescription scope filter."""
        approved = [
            r for r in self.records
            if r.approved_at is not None and r.withdrawn_at is None
        ]
        if context.mode != RagMode.VERIFIED_PRESCRIPTION:
            return approved, None

        if not context.medications:
            return [], "EMPTY_PRESCRIPTION"

        allowed_names = {
            self.aliases.get(t, t)
            for m in context.medications
            for t in tokenize(m.drug_name)
            if t not in SALT_WORDS
        }
        allowed_codes = {m.drug_id for m in context.medications if m.drug_id}
        scoped = [
            r for r in approved
            if r.normalized_ingredient in allowed_names or r.medicine_code in allowed_codes
        ]
        return scoped, None

    def retrieve(
        self,
        question: str,
        context: RagContext,
        top_k: int = 5,
        *,
        requested_topic: str | None = None,
    ) -> tuple[list[tuple[KnowledgeRecord, float]], Optional[str]]:
        """Return (ranked [(record, score)], clarification_reason_code_or_none)."""
        pool, scope_err = self._approved_pool(context)
        if scope_err:
            return [], scope_err
        if not pool:
            return [], "NO_APPROVED_SOURCE"

        topic = requested_topic or detect_topic(question)

        # Ordinal resolution for M-14 (e.g., "thuốc thứ hai bảo quản thế nào?")
        ord_idx = resolve_ordinal_medication(question, context)
        if ord_idx == -1:
            return [], "AMBIGUOUS_MEDICATION"
        if ord_idx is not None:
            target_med = context.medications[ord_idx]
            target_tokens = {
                self.aliases.get(t, t)
                for t in tokenize(target_med.drug_name)
                if t not in SALT_WORDS
            }
            pool = [
                r for r in pool
                if r.normalized_ingredient in target_tokens
                or (target_med.drug_id and r.medicine_code == target_med.drug_id)
            ]
            if target_med.strength:
                norm_strength = target_med.strength.lower().replace(" ", "")
                strength_hits = [
                    r for r in pool
                    if norm_strength in r.strength.lower().replace(" ", "")
                ]
                if strength_hits:
                    pool = strength_hits
            if not pool:
                return [], "NO_APPROVED_SOURCE"

        known_ings = {r.normalized_ingredient for r in pool}
        mentioned = extract_mentioned_ingredients(question, self.aliases, known_ings)

        if len(mentioned) == 1:
            pool = [r for r in pool if r.normalized_ingredient in mentioned]

        # Detect same-name different-strength ambiguity when asking generally or on multi-strength order
        if len(mentioned) == 1 and ord_idx is None:
            ing = next(iter(mentioned))
            strengths = {
                r.strength.strip().lower()
                for r in pool
                if r.normalized_ingredient == ing and r.strength.strip()
            }
            if len(strengths) > 1 and not any(s in question.lower() for s in strengths):
                return [], "AMBIGUOUS_STRENGTH"

        # If user asks about a medication explicitly not found in approved pool -> avoid fuzzy hallucination
        if not mentioned and ord_idx is None:
            # Allow vector branch only if vectors are indexed and return strong matches
            if not self.vectors:
                return [], "MISSING_SOURCE"

        # Branch A1: Exact ingredient + topic match
        exact_hits: list[KnowledgeRecord] = []
        for r in pool:
            if (mentioned and r.normalized_ingredient in mentioned) or ord_idx is not None:
                if topic is None or r.topic == topic:
                    exact_hits.append(r)

        # Branch A2: Keyword overlap (lightweight BM25/TF proxy in Python, mirrors Postgres tsvector)
        q_tokens = set(tokenize(question)) | mentioned
        kw_scores: list[tuple[KnowledgeRecord, float]] = []
        for r in pool:
            if topic is not None and r.topic != topic:
                continue
            doc_tokens = set(tokenize(f"{r.medicine_name} {r.normalized_ingredient} {r.strength} {r.title} {r.body_vi} {r.source_excerpt}"))
            overlap = len(q_tokens & doc_tokens)
            if overlap > 0:
                kw_scores.append((r, float(overlap)))
        kw_scores.sort(key=lambda x: -x[1])

        # Branch B: Vector cosine similarity (when embedder + precomputed vectors exist)
        vec_scores: list[tuple[KnowledgeRecord, float]] = []
        if self.vectors:
            q_vec = self.embedder.embed(question)
            if q_vec:
                for r in pool:
                    if topic is not None and r.topic != topic:
                        continue
                    v = self.vectors.get(r.chunk_id)
                    if v:
                        sim = cosine_similarity(q_vec, v)
                        if sim >= 0.45:
                            vec_scores.append((r, sim))
                vec_scores.sort(key=lambda x: -x[1])

        # Reciprocal Rank Fusion (RRF)
        scores: dict[str, float] = {}
        by_id: dict[str, KnowledgeRecord] = {r.chunk_id: r for r in pool}

        for rank, r in enumerate(exact_hits, start=1):
            scores[r.chunk_id] = scores.get(r.chunk_id, 0.0) + self.w_exact / (self.rrf_k + rank)
        for rank, (r, _) in enumerate(kw_scores, start=1):
            scores[r.chunk_id] = scores.get(r.chunk_id, 0.0) + self.w_kw / (self.rrf_k + rank)
        for rank, (r, _) in enumerate(vec_scores, start=1):
            scores[r.chunk_id] = scores.get(r.chunk_id, 0.0) + self.w_vec / (self.rrf_k + rank)

        if not scores:
            return [], "MISSING_SOURCE"

        ranked = sorted(
            ((by_id[cid], sc) for cid, sc in scores.items()),
            key=lambda x: -x[1],
        )
        # Safety gate: if exact/ordinal did not hit and top vector/kw match is weak, refuse
        if not exact_hits and (not vec_scores or vec_scores[0][1] < 0.65):
            return [], "MISSING_SOURCE"

        return ranked[:top_k], None
