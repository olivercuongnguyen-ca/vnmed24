# Báo cáo Run 3: Giai đoạn 1 + Giai đoạn 2 (RAGAS & Chi phí)

- Tập mẫu: 20 câu hỏi (`EV-001`..`EV-020` từ `fixtures/rag_eval_template.json`)
- LLM Judge: `gpt-4o-mini` | Embeddings: `text-embedding-3-small`

## Tổng hợp chất lượng & chi phí

| Mode | Faithfulness | Answer Relevancy | Context Precision | Context Recall | Answer Correctness | Semantic Similarity | Citation Pass | Avg Latency (ms) | Total Tokens | Cost / 20q (USD) | Est. Cost / 1k q (USD) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `extractive` | 0.7901 | 0.5599 | 1.0000 | 1.0000 | 0.8622 | 0.7929 | 100.0% | 0.0 | 0 | $0.000000 | $0.0000 |
| `gpt-6-luna (OpenAIGroundedGenerator)` | 0.9400 | 0.5658 | 0.9500 | 0.9500 | 0.8173 | 0.8727 | 95.0% | 3432.4 | 5353 | $0.000885 | $0.0442 |
| `gpt-6-luna (OptionalGenerator)` | 0.9083 | 0.5594 | 1.0000 | 1.0000 | 0.9157 | 0.8832 | 100.0% | 3656.4 | 0 | $0.000000 | $0.0000 |

## Ví dụ câu trả lời tiêu biểu (EV-001, EV-016)

### `extractive` — EV-001 (citation_valid=True, 0.0ms, tokens=0)
> Thông tin tham khảo từ tài liệu đã được duyệt: - **Paracetamol 500mg — Công dụng chung:** Paracetamol (acetaminophen) được dùng để giảm đau mức độ nhẹ đến vừa (đau đầu, đau răng, đau cơ) và hạ sốt. [CIT-1]

### `extractive` — EV-016 (citation_valid=True, 0.0ms, tokens=0)
> Thông tin tham khảo từ tài liệu đã được duyệt: - **Meloxicam 7.5mg — Bảo quản:** Bảo quản meloxicam ở nhiệt độ phòng dưới 30°C, nơi khô ráo, tránh ánh sáng. [CIT-1]

### `gpt-6-luna (OpenAIGroundedGenerator)` — EV-001 (citation_valid=True, 3563.0ms, tokens=266)
> Paracetamol thường dùng để giảm đau nhẹ đến vừa như đau đầu, đau răng, đau cơ và hạ sốt. [CIT-1]

### `gpt-6-luna (OpenAIGroundedGenerator)` — EV-016 (citation_valid=True, 2309.4ms, tokens=281)
> Meloxicam 7.5 mg bảo quản ở nhiệt độ phòng dưới 30°C, nơi khô ráo, tránh ánh sáng. [CIT-1]

### `gpt-6-luna (OptionalGenerator)` — EV-001 (citation_valid=True, 2113.1ms, tokens=0)
> Paracetamol 500mg được dùng để giảm đau nhẹ đến vừa (như đau đầu, đau răng, đau cơ) và hạ sốt. [CIT-1]

### `gpt-6-luna (OptionalGenerator)` — EV-016 (citation_valid=True, 1985.0ms, tokens=0)
> Bảo quản Meloxicam 7.5mg ở nhiệt độ phòng dưới 30°C, nơi khô ráo và tránh ánh sáng. [CIT-1]
