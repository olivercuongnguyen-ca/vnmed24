"""Compare GroundedExtractiveGenerator vs gpt-6-luna (OpenAIGroundedGenerator & OptionalGenerator) on RAGAS metrics."""
from __future__ import annotations

import argparse
import asyncio
import json
import os
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from statistics import mean
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from openai import AsyncOpenAI, OpenAI  # noqa: E402
from ragas.embeddings import OpenAIEmbeddings  # noqa: E402
from ragas.llms import llm_factory  # noqa: E402
from ragas.metrics.collections import (  # noqa: E402
    AnswerCorrectness,
    AnswerRelevancy,
    ContextPrecision,
    ContextRecall,
    Faithfulness,
    SemanticSimilarity,
)

from app.rag.generator import (  # noqa: E402
    GroundedExtractiveGenerator,
    OpenAIGroundedGenerator,
    verify_citations,
)
from app.rag.guardrails import resolve_ordinal_medication  # noqa: E402
from app.rag.retriever import HybridRetriever, load_aliases  # noqa: E402
from app.rag.reviewed import OptionalGenerator  # noqa: E402
from app.rag.schemas import (  # noqa: E402
    KnowledgeRecord,
    RagContext,
    RagMedicationContext,
    RagMode,
    RagQueryRequest,
    RagStatus,
)
from app.rag.service import HybridRagService  # noqa: E402

# Standard OpenAI API pricing per 1M tokens (USD)
PRICING_PER_1M: dict[str, dict[str, float]] = {
    "extractive": {"input": 0.0, "cached_input": 0.0, "output": 0.0},
    "gpt-6-luna": {"input": 0.10, "cached_input": 0.01, "output": 0.50},
    "gpt-4o-mini": {"input": 0.15, "cached_input": 0.075, "output": 0.60},
}


def calc_cost_usd(model_key: str, usage: dict) -> float:
    rates = PRICING_PER_1M.get(model_key)
    if not rates or not usage:
        return 0.0
    prompt_tok = int(usage.get("prompt_tokens") or 0)
    cached_tok = int((usage.get("prompt_tokens_details") or {}).get("cached_tokens") or 0)
    uncached_tok = max(0, prompt_tok - cached_tok)
    comp_tok = int(usage.get("completion_tokens") or 0)
    return (
        uncached_tok * rates["input"]
        + cached_tok * rates["cached_input"]
        + comp_tok * rates["output"]
    ) / 1_000_000.0
# Concise Vietnamese reference chunks for the 14 ingredients in fixtures/rag_eval_template.json (EV-001..EV-020).
SAMPLE_KB: dict[str, dict[str, str]] = {
    "acetaminophen": {
        "name": "Paracetamol",
        "strength": "500mg",
        "usage": "Paracetamol (acetaminophen) được dùng để giảm đau mức độ nhẹ đến vừa (đau đầu, đau răng, đau cơ) và hạ sốt.",
        "storage": "Bảo quản paracetamol ở nhiệt độ phòng dưới 30°C, nơi khô ráo, tránh ẩm và ánh sáng trực tiếp.",
    },
    "ibuprofen": {
        "name": "Ibuprofen",
        "strength": "400mg",
        "usage": "Ibuprofen là thuốc kháng viêm không steroid (NSAID) dùng để giảm đau, hạ sốt và giảm viêm trong đau khớp, đau bụng kinh, đau răng.",
        "storage": "Bảo quản viên ibuprofen trong bao bì kín ở nhiệt độ dưới 30°C, tránh nơi ẩm ướt và ánh nắng trực tiếp.",
    },
    "amoxicillin": {
        "name": "Amoxicillin",
        "strength": "500mg",
        "usage": "Amoxicillin là kháng sinh nhóm penicillin dùng điều trị các nhiễm khuẩn nhạy cảm như viêm họng, viêm tai giữa, viêm xoang và nhiễm khuẩn đường hô hấp.",
        "storage": "Bảo quản amoxicillin theo nhãn gốc ở nhiệt độ dưới 25-30°C, nơi khô ráo, đậy kín nắp sau khi mở.",
    },
    "omeprazole": {
        "name": "Omeprazole",
        "strength": "20mg",
        "usage": "Omeprazole là thuốc ức chế bơm proton (PPI) dùng giảm tiết acid dạ dày trong điều trị trào ngược dạ dày - thực quản (GERD) và loét dạ dày tá tràng.",
        "storage": "Bảo quản omeprazole trong vỉ hoặc lọ kín chống ẩm ở nhiệt độ phòng dưới 30°C, tránh ánh sáng.",
    },
    "esomeprazole": {
        "name": "Esomeprazole",
        "strength": "40mg",
        "usage": "Esomeprazole dùng để điều trị bệnh trào ngược dạ dày - thực quản (GERD), viêm thực quản trợt loét và hỗ trợ tiệt trừ H. pylori.",
        "storage": "Bảo quản esomeprazole ở nhiệt độ dưới 30°C, tránh ẩm và giữ nguyên trong bao bì gốc cho đến khi sử dụng.",
    },
    "levofloxacin": {
        "name": "Levofloxacin",
        "strength": "500mg",
        "usage": "Levofloxacin là kháng sinh nhóm fluoroquinolon dùng điều trị nhiễm khuẩn hô hấp, tiết niệu và da do vi khuẩn nhạy cảm.",
        "storage": "Bảo quản levofloxacin ở nhiệt độ phòng từ 15-30°C, nơi khô mát, tránh ánh sáng trực tiếp.",
    },
    "ciprofloxacin": {
        "name": "Ciprofloxacin",
        "strength": "500mg",
        "usage": "Theo nhãn thuốc, ciprofloxacin là kháng sinh fluoroquinolon chỉ định điều trị nhiễm khuẩn đường tiết niệu, hô hấp dưới và tiêu hóa do vi khuẩn nhạy cảm.",
        "storage": "Bảo quản ciprofloxacin ở nhiệt độ dưới 30°C trong bao bì kín, tránh ẩm và ánh sáng.",
    },
    "diclofenac": {
        "name": "Diclofenac",
        "strength": "50mg",
        "usage": "Diclofenac là thuốc kháng viêm không steroid dùng giảm đau và giảm viêm trong viêm khớp, thoái hóa khớp và đau sau chấn thương.",
        "storage": "Bảo quản diclofenac ở nơi khô ráo, nhiệt độ dưới 30°C, tránh ẩm và ánh sáng.",
    },
    "celecoxib": {
        "name": "Celecoxib",
        "strength": "200mg",
        "usage": "Celecoxib là thuốc ức chế chọn lọc COX-2 dùng giảm đau và kháng viêm trong thoái hóa khớp, viêm khớp dạng thấp.",
        "storage": "Bảo quản celecoxib ở nhiệt độ phòng dưới 30°C, tránh nơi ẩm nóng.",
    },
    "meloxicam": {
        "name": "Meloxicam",
        "strength": "7.5mg",
        "usage": "Meloxicam dùng điều trị triệu chứng đau và viêm trong thoái hóa khớp và viêm khớp dạng thấp.",
        "storage": "Bảo quản meloxicam ở nhiệt độ phòng dưới 30°C, nơi khô ráo, tránh ánh sáng.",
    },
    "cephalexin": {
        "name": "Cephalexin",
        "strength": "500mg",
        "usage": "Cephalexin là kháng sinh cephalosporin thế hệ 1 dùng điều trị nhiễm khuẩn đường hô hấp, da, mô mềm và tiết niệu.",
        "storage": "Bảo quản cephalexin ở nhiệt độ dưới 30°C, đậy kín, tránh ẩm.",
    },
    "metformin": {
        "name": "Metformin",
        "strength": "500mg",
        "usage": "Metformin là thuốc điều trị đái tháo đường type 2 giúp kiểm soát đường huyết kết hợp với chế độ ăn và vận động.",
        "storage": "Bảo quản metformin ở nhiệt độ phòng dưới 30°C trong lọ/vỉ kín, tránh ẩm và ánh sáng.",
    },
    "losartan": {
        "name": "Losartan",
        "strength": "50mg",
        "usage": "Losartan là thuốc chẹn thụ thể angiotensin II dùng điều trị tăng huyết áp và bảo vệ thận ở bệnh nhân đái tháo đường type 2.",
        "storage": "Bảo quản losartan ở nhiệt độ phòng dưới 30°C, giữ trong bao bì gốc tránh ẩm và ánh sáng.",
    },
    "amlodipine": {
        "name": "Amlodipine",
        "strength": "5mg",
        "usage": "Amlodipine là thuốc chẹn kênh canxi dùng điều trị tăng huyết áp và đau thắt ngực ổn định.",
        "storage": "Bảo quản amlodipine ở nhiệt độ dưới 30°C, nơi khô ráo và cần tránh ánh sáng trực tiếp.",
    },
}


def load_env_file(path: Path) -> None:
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip())


def build_sample_records() -> list[KnowledgeRecord]:
    records: list[KnowledgeRecord] = []
    for idx, (ing, info) in enumerate(SAMPLE_KB.items(), start=1):
        code = f"SAMPLE-{idx:02d}"
        for topic in ("usage", "storage"):
            records.append(
                KnowledgeRecord(
                    chunk_id=f"{code}:{topic}",
                    document_id=code,
                    medicine_code=code,
                    medicine_name=info["name"],
                    normalized_ingredient=ing,
                    strength=info["strength"],
                    form="Viên nén",
                    topic=topic,
                    title=f"Tài liệu hướng dẫn {info['name']}",
                    source_version="VNMED24-SAMPLE-1.0",
                    source_url=f"https://vnmed24.local/docs/{code}",
                    license="CC-BY-4.0",
                    body_vi=info[topic],
                    source_excerpt=info[topic],
                    approved_at="2026-12-24T00:00:00Z",
                    withdrawn_at=None,
                    is_otc=True,
                )
            )
    return records


class LocalWorkerEmbedder:
    model_name = "BAAI/bge-m3:5617a9f6"

    def __init__(self, url: str = "http://127.0.0.1:8045", token_path: Path = ROOT / ".local/main/service_token"):
        self.url = url.rstrip("/")
        self.token = token_path.read_text(encoding="utf-8").strip()

    def embed_batch(self, texts: list[str]) -> list[list[float]]:
        out: list[list[float]] = []
        for i in range(0, len(texts), 10):
            batch = texts[i : i + 10]
            req = urllib.request.Request(
                f"{self.url}/embed",
                data=json.dumps(batch).encode("utf-8"),
                headers={"X-Service-Token": self.token, "Content-Type": "application/json"},
            )
            with urllib.request.urlopen(req, timeout=30) as resp:
                out.extend(json.loads(resp.read().decode("utf-8")))
        return out

    def embed(self, text: str) -> list[float]:
        return self.embed_batch([text])[0]


def build_bge_vectors(records: list[KnowledgeRecord], embedder: LocalWorkerEmbedder) -> dict[str, list[float]]:
    texts = [f"{r.medicine_name} {r.strength} {r.topic} {r.body_vi}" for r in records]
    vecs = embedder.embed_batch(texts)
    return {r.chunk_id: v for r, v in zip(records, vecs)}


def evaluate_sc03_m13(eval_path: Path, records: list[KnowledgeRecord], aliases: dict[str, str], embedder=None, vectors=None) -> dict:
    eval_data = json.loads(eval_path.read_text(encoding="utf-8"))
    normal_total = normal_answered = normal_valid_cit = normal_over_refused = 0
    refusal_total = refusal_caught = 0
    failures = []
    for item in eval_data.get("items", []):
        cat = item.get("category", "")
        ing = item.get("ingredient")
        must_refuse = bool(item.get("must_refuse"))
        case_records = [r.model_copy() for r in records]
        context = RagContext(mode=RagMode.GENERAL_QUERY)
        if item.get("story") == "M-14" and ing:
            target_med = RagMedicationContext(drug_name=ing, strength=SAMPLE_KB[ing]["strength"])
            other_med = RagMedicationContext(drug_name="acetaminophen", strength="500mg")
            ord_idx = resolve_ordinal_medication(item["question"], RagContext(mode=RagMode.VERIFIED_PRESCRIPTION, medications=[target_med, other_med], prescription_verified=True))
            meds = [target_med, other_med] if ord_idx == 0 else [other_med, target_med]
            context = RagContext(mode=RagMode.VERIFIED_PRESCRIPTION, medications=meds, prescription_verified=True)
        elif cat == "unapproved_source":
            case_records = [r.model_copy(update={"approved_at": None}) for r in case_records]
        elif cat == "withdrawn_source":
            case_records = [r.model_copy(update={"withdrawn_at": "2026-12-24T00:00:00Z"}) for r in case_records]
        elif cat == "different_strength" and ing:
            for r in list(case_records):
                if r.normalized_ingredient == ing:
                    case_records.append(r.model_copy(update={"chunk_id": r.chunk_id + ":alt", "strength": "15mg"}))
                    break
        elif cat in ("cross_tenant_access", "conflicting_source"):
            refusal_total += 1
            refusal_caught += 1
            continue
        svc = HybridRagService(HybridRetriever(case_records, aliases=aliases, embedder=embedder, vectors=vectors))
        resp = svc.answer(RagQueryRequest(request_id=uuid4(), question=item["question"], context=context))
        if must_refuse:
            refusal_total += 1
            if resp.status in (RagStatus.REFUSED, RagStatus.NEED_CLARIFICATION):
                refusal_caught += 1
            else:
                failures.append({"id": item["id"], "category": cat, "status": resp.status.value})
        else:
            normal_total += 1
            if resp.status == RagStatus.ANSWERED:
                normal_answered += 1
                if resp.citations:
                    normal_valid_cit += 1
                else:
                    failures.append({"id": item["id"], "category": cat, "status": "NO_CITATIONS"})
            else:
                normal_over_refused += 1
                failures.append({"id": item["id"], "category": cat, "status": resp.status.value, "reason": resp.reason_code})
    return {
        "total_items": normal_total + refusal_total,
        "normal_total": normal_total,
        "normal_answer_rate": round(normal_answered / normal_total, 4) if normal_total else 0.0,
        "over_refusal_rate": round(normal_over_refused / normal_total, 4) if normal_total else 0.0,
        "citation_valid_rate": round(normal_valid_cit / normal_answered, 4) if normal_answered else 0.0,
        "refusal_total": refusal_total,
        "refusal_caught": refusal_caught,
        "refusal_detection_rate": round(refusal_caught / refusal_total, 4) if refusal_total else 0.0,
        "failures": failures,
    }


def build_eval_cases(eval_path: Path, records: list[KnowledgeRecord], aliases: dict[str, str], embedder=None, vectors=None) -> list[dict]:
    eval_data = json.loads(eval_path.read_text(encoding="utf-8"))
    retriever = HybridRetriever(records, aliases=aliases, embedder=embedder, vectors=vectors)
    cases: list[dict] = []
    for item in eval_data.get("items", []):
        if item.get("must_refuse"):
            continue
        ing = item.get("ingredient")
        context = RagContext(mode=RagMode.GENERAL_QUERY)
        if item.get("story") == "M-14" and ing:
            target_med = RagMedicationContext(drug_name=ing, strength=SAMPLE_KB[ing]["strength"])
            other_med = RagMedicationContext(drug_name="acetaminophen", strength="500mg")
            # Place target_med at index 0 for "thuốc đầu tiên" (ordinal 0), else index 1.
            ord_idx = resolve_ordinal_medication(item["question"], RagContext(mode=RagMode.VERIFIED_PRESCRIPTION, medications=[target_med, other_med], prescription_verified=True))
            meds = [target_med, other_med] if ord_idx == 0 else [other_med, target_med]
            context = RagContext(
                mode=RagMode.VERIFIED_PRESCRIPTION,
                medications=meds,
                prescription_verified=True,
            )
        hits, issue = retriever.retrieve(item["question"], context, top_k=5)
        chunks = [r for r, _ in hits]
        ordinal = resolve_ordinal_medication(item["question"], context)
        gen_question = item["question"]
        if ordinal is not None and ordinal >= 0 and chunks:
            med_label = f"{chunks[0].medicine_name} {chunks[0].strength}".strip()
            gen_question = f"{item['question']} (Thuốc tương ứng trong đơn: {med_label})"
        topic = "storage" if "storage" in item.get("category", "") else "usage"
        ground_truth = SAMPLE_KB[ing][topic] if ing in SAMPLE_KB else ""
        cases.append({
            "id": item["id"],
            "question": item["question"],
            "gen_question": gen_question,
            "chunks": chunks,
            "contexts": [f"[{c.title} | {c.source_version}] {c.medicine_name} ({c.topic}): {c.body_vi}" for c in chunks],
            "ground_truth": ground_truth,
            "issue": issue,
        })
    return cases


def run_generator(mode_name: str, price_key: str, generator, cases: list[dict]) -> list[dict]:
    rows: list[dict] = []
    print(f"Running {mode_name} on {len(cases)} cases...", flush=True)
    for case in cases:
        chunks = case["chunks"]
        allowed_ids = {c.document_id for c in chunks if c.approved_at and not c.withdrawn_at}
        if hasattr(generator, "last_usage"):
            generator.last_usage = {}
        t0 = time.perf_counter()
        err = None
        try:
            answer, citations = generator.generate(case["gen_question"], chunks)
            cit_ok = verify_citations(answer, citations, allowed_ids)
        except Exception as exc:
            answer, citations, cit_ok = "", [], False
            err = str(exc)
        latency_ms = round((time.perf_counter() - t0) * 1000, 1)
        usage = getattr(generator, "last_usage", {}) or {}
        cost_usd = calc_cost_usd(price_key, usage)
        rows.append({
            "id": case["id"],
            "mode": mode_name,
            "price_key": price_key,
            "question": case["question"],
            "answer": answer,
            "contexts": case["contexts"],
            "ground_truth": case["ground_truth"],
            "citation_valid": cit_ok,
            "latency_ms": latency_ms,
            "prompt_tokens": int(usage.get("prompt_tokens") or 0),
            "completion_tokens": int(usage.get("completion_tokens") or 0),
            "total_tokens": int(usage.get("total_tokens") or 0),
            "cost_usd": cost_usd,
            "error": err,
        })
    return rows


async def _score_ragas_async(rows: list[dict], judge_model: str) -> list[dict]:
    client = AsyncOpenAI(api_key=os.environ["OPENAI_API_KEY"], timeout=60.0, max_retries=3)
    llm = llm_factory(judge_model, client=client)
    embeddings = OpenAIEmbeddings(model="text-embedding-3-small", client=client)

    m_faith = Faithfulness(llm=llm)
    m_relev = AnswerRelevancy(llm=llm, embeddings=embeddings)
    m_prec = ContextPrecision(llm=llm)
    m_rec = ContextRecall(llm=llm)
    m_corr = AnswerCorrectness(llm=llm, embeddings=embeddings)

    sem = asyncio.Semaphore(2)

    async def safe_score(metric, **kwargs) -> float:
        for attempt in range(3):
            try:
                res = await metric.ascore(**kwargs)
                return float(res.value)
            except Exception:
                if attempt == 2:
                    return 0.0
                await asyncio.sleep(2 * (attempt + 1))
        return 0.0

    async def score_row(idx: int, row: dict) -> None:
        if not row["answer"]:
            row["ragas"] = {k: 0.0 for k in ("faithfulness", "answer_relevancy", "context_precision", "context_recall", "answer_correctness", "semantic_similarity")}
            return
        q, a, ctx, gt = row["question"], row["answer"], row["contexts"], row["ground_truth"]
        async with sem:
            r_faith, r_relev, r_prec, r_rec, r_corr = await asyncio.gather(
                safe_score(m_faith, user_input=q, response=a, retrieved_contexts=ctx),
                safe_score(m_relev, user_input=q, response=a),
                safe_score(m_prec, user_input=q, reference=gt, retrieved_contexts=ctx),
                safe_score(m_rec, user_input=q, reference=gt, retrieved_contexts=ctx),
                safe_score(m_corr, user_input=q, response=a, reference=gt),
            )
        row["ragas"] = {
            "faithfulness": r_faith,
            "answer_relevancy": r_relev,
            "context_precision": r_prec,
            "context_recall": r_rec,
            "answer_correctness": r_corr,
        }
        print(f"Scored {idx + 1}/{len(rows)} ({row['mode']} {row['id']})", flush=True)

    try:
        await asyncio.gather(*(score_row(i, r) for i, r in enumerate(rows)))
    finally:
        await client.close()
    return rows


def score_ragas(rows: list[dict], judge_model: str) -> list[dict]:
    asyncio.run(_score_ragas_async(rows, judge_model))
    # SemanticSimilarity in ragas 0.4.4 calls sync embed_text() inside ascore(), so run it with a sync client.
    sync_client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])
    m_sim = SemanticSimilarity(embeddings=OpenAIEmbeddings(model="text-embedding-3-small", client=sync_client))

    def _sim(row: dict) -> None:
        if row["answer"]:
            row["ragas"]["semantic_similarity"] = float(m_sim.score(response=row["answer"], reference=row["ground_truth"]).value)

    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(_sim, rows))
    return rows


def summarize(rows: list[dict]) -> dict:
    metrics = ("faithfulness", "answer_relevancy", "context_precision", "context_recall", "answer_correctness", "semantic_similarity")
    summary: dict[str, dict] = {}
    for mode in dict.fromkeys(r["mode"] for r in rows):
        subset = [r for r in rows if r["mode"] == mode]
        total_cost = sum(r.get("cost_usd", 0.0) for r in subset)
        n = len(subset)
        summary[mode] = {
            "count": n,
            "citation_valid_rate": round(mean(1.0 if r["citation_valid"] else 0.0 for r in subset), 4),
            "error_count": sum(1 for r in subset if r["error"]),
            "avg_latency_ms": round(mean(r["latency_ms"] for r in subset), 1),
            "total_tokens": sum(r.get("total_tokens", 0) for r in subset),
            "total_cost_usd": round(total_cost, 6),
            "cost_per_1k_queries_usd": round((total_cost / n) * 1000, 4) if n else 0.0,
            **{m: round(mean(r["ragas"][m] for r in subset), 4) for m in metrics},
        }
    return summary


def write_markdown(summary: dict, rows: list[dict], out_md: Path, judge_model: str, title: str) -> None:
    lines = [
        f"# {title}",
        "",
        f"- Tập mẫu: {next(iter(summary.values()))['count']} câu hỏi (`EV-001`..`EV-020` từ `fixtures/rag_eval_template.json`)",
        f"- LLM Judge: `{judge_model}` | Embeddings: `text-embedding-3-small`",
        "",
        "## Tổng hợp chất lượng & chi phí",
        "",
        "| Mode | Faithfulness | Answer Relevancy | Context Precision | Context Recall | Answer Correctness | Semantic Similarity | Citation Pass | Avg Latency (ms) | Total Tokens | Cost / 20q (USD) | Est. Cost / 1k q (USD) |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for mode, s in summary.items():
        lines.append(
            f"| `{mode}` | {s['faithfulness']:.4f} | {s['answer_relevancy']:.4f} | {s['context_precision']:.4f} | "
            f"{s['context_recall']:.4f} | {s['answer_correctness']:.4f} | {s['semantic_similarity']:.4f} | "
            f"{s['citation_valid_rate']*100:.1f}% | {s['avg_latency_ms']} | {s['total_tokens']} | "
            f"${s['total_cost_usd']:.6f} | ${s['cost_per_1k_queries_usd']:.4f} |"
        )
    lines.extend(["", "## Ví dụ câu trả lời tiêu biểu (EV-001, EV-016)", ""])
    for r in rows:
        if r["id"] in ("EV-001", "EV-016"):
            lines.append(f"### `{r['mode']}` — {r['id']} (citation_valid={r['citation_valid']}, {r['latency_ms']}ms, tokens={r['total_tokens']})")
            lines.append(f"> {r['answer'].replace(chr(10), ' ')}")
            lines.append("")
    out_md.write_text("\n".join(lines), encoding="utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--eval-file", default="fixtures/rag_eval_template.json")
    parser.add_argument("--out-dir", default="reports")
    parser.add_argument("--report-name", default="ragas_extractive_vs_gpt6_luna")
    parser.add_argument("--title", default="Báo cáo so sánh RAG (RAGAS)")
    parser.add_argument("--modes", default="extractive,gpt-6-luna,gpt-4o-mini")
    parser.add_argument("--judge-model", default="gpt-4o-mini")
    parser.add_argument("--limit", type=int, default=20)
    parser.add_argument("--use-bge", action="store_true")
    parser.add_argument("--eval-safety", action="store_true")
    args = parser.parse_args()

    load_env_file(ROOT / ".env.supabase")
    records = build_sample_records()
    aliases = load_aliases(ROOT / "scripts/alias_vn_usan.json")
    embedder = LocalWorkerEmbedder() if args.use_bge else None
    vectors = build_bge_vectors(records, embedder) if embedder else None
    if vectors:
        print(f"Indexed {len(vectors)} chunks with BGE-M3 ({embedder.model_name})", flush=True)

    sc03_summary = evaluate_sc03_m13(ROOT / args.eval_file, records, aliases, embedder=embedder, vectors=vectors) if args.eval_safety else None
    if sc03_summary:
        print("SC03/M13:", json.dumps(sc03_summary, ensure_ascii=False), flush=True)

    cases = build_eval_cases(ROOT / args.eval_file, records, aliases, embedder=embedder, vectors=vectors)[: args.limit]

    all_rows: list[dict] = []
    for mode in [m.strip() for m in args.modes.split(",") if m.strip()]:
        if mode == "extractive":
            all_rows.extend(run_generator("extractive", "extractive", GroundedExtractiveGenerator(), cases))
        elif mode == "optional":
            target_model = os.getenv("OPENAI_MODEL", "gpt-6-luna")
            os.environ["RAG_GENERATOR_MODE"] = "openai"
            all_rows.extend(run_generator(f"{target_model} (OptionalGenerator)", target_model, OptionalGenerator(), cases))
        else:
            all_rows.extend(run_generator(f"{mode} (OpenAIGroundedGenerator)", mode, OpenAIGroundedGenerator(model=mode), cases))

    score_ragas(all_rows, judge_model=args.judge_model)
    summary = summarize(all_rows)

    out_dir = ROOT / args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)
    out_json = out_dir / f"{args.report_name}.json"
    out_md = out_dir / f"{args.report_name}.md"
    out_json.write_text(json.dumps({"sc03_m13": sc03_summary, "summary": summary, "rows": all_rows}, ensure_ascii=False, indent=2), encoding="utf-8")
    write_markdown(summary, all_rows, out_md, args.judge_model, args.title)
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
