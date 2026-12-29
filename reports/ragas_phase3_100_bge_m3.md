# Báo cáo Giai đoạn 3: BGE-M3 + 100 câu SC-03/M-13 & RAGAS

- Tập mẫu: 30 câu hỏi (`EV-001`..`EV-020` từ `fixtures/rag_eval_template.json`)
- LLM Judge: `gpt-4o-mini` | Embeddings: `text-embedding-3-small`

## Tổng hợp chất lượng & chi phí

| Mode | Faithfulness | Answer Relevancy | Context Precision | Context Recall | Answer Correctness | Semantic Similarity | Citation Pass | Avg Latency (ms) | Total Tokens | Cost / 20q (USD) | Est. Cost / 1k q (USD) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `extractive` | 0.7817 | 0.5317 | 0.9667 | 1.0000 | 0.8634 | 0.7791 | 100.0% | 0.0 | 0 | $0.000000 | $0.0000 |
| `gpt-6-luna (OpenAIGroundedGenerator)` | 0.9838 | 0.5688 | 0.9667 | 1.0000 | 0.9067 | 0.9109 | 100.0% | 2171.6 | 8790 | $0.001485 | $0.0495 |
| `gpt-6-luna (OptionalGenerator)` | 0.8948 | 0.5268 | 0.9667 | 1.0000 | 0.8481 | 0.8705 | 100.0% | 2117.8 | 9265 | $0.001628 | $0.0543 |

## Ví dụ câu trả lời tiêu biểu (EV-001, EV-016)

### `extractive` — EV-001 (citation_valid=True, 0.0ms, tokens=0)
> Thông tin tham khảo từ tài liệu đã được duyệt: - **Paracetamol 500mg — Công dụng chung:** Paracetamol (acetaminophen) được dùng để giảm đau mức độ nhẹ đến vừa (đau đầu, đau răng, đau cơ) và hạ sốt. [CIT-1]

### `extractive` — EV-016 (citation_valid=True, 0.0ms, tokens=0)
> Thông tin tham khảo từ tài liệu đã được duyệt: - **Meloxicam 7.5mg — Bảo quản:** Bảo quản meloxicam ở nhiệt độ phòng dưới 30°C, nơi khô ráo, tránh ánh sáng. [CIT-1]

### `gpt-6-luna (OpenAIGroundedGenerator)` — EV-001 (citation_valid=True, 4195.3ms, tokens=266)
> Paracetamol thường dùng để giảm đau nhẹ đến vừa như đau đầu, đau răng, đau cơ và hạ sốt. [CIT-1]

### `gpt-6-luna (OpenAIGroundedGenerator)` — EV-016 (citation_valid=True, 2286.8ms, tokens=282)
> Meloxicam 7.5 mg được bảo quản ở nhiệt độ phòng dưới 30°C, nơi khô ráo và tránh ánh sáng. [CIT-1]

### `gpt-6-luna (OptionalGenerator)` — EV-001 (citation_valid=True, 1985.8ms, tokens=283)
> Paracetamol 500 mg được dùng để giảm đau nhẹ đến vừa (như đau đầu, đau răng, đau cơ) và hạ sốt. [CIT-1]

### `gpt-6-luna (OptionalGenerator)` — EV-016 (citation_valid=True, 1967.2ms, tokens=273)
> Bảo quản Meloxicam 7.5mg ở nhiệt độ phòng dưới 30°C, nơi khô ráo và tránh ánh sáng. [CIT-1]
