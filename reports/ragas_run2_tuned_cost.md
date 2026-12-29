# Báo cáo Run 2: Tuned Prompt + Ordinal Hint & So sánh chi phí

- Tập mẫu: 20 câu hỏi (`EV-001`..`EV-020` từ `fixtures/rag_eval_template.json`)
- LLM Judge: `gpt-4o-mini` | Embeddings: `text-embedding-3-small`

## Tổng hợp chất lượng & chi phí

| Mode | Faithfulness | Answer Relevancy | Context Precision | Context Recall | Answer Correctness | Semantic Similarity | Citation Pass | Avg Latency (ms) | Total Tokens | Cost / 20q (USD) | Est. Cost / 1k q (USD) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `extractive` | 0.8737 | 0.4850 | 0.9417 | 0.9500 | 0.5886 | 0.7024 | 100.0% | 0.0 | 0 | $0.000000 | $0.0000 |
| `gpt-6-luna (OpenAIGroundedGenerator)` | 0.9437 | 0.5790 | 0.9417 | 0.9500 | 0.8317 | 0.8960 | 100.0% | 2564.9 | 8192 | $0.001229 | $0.0615 |
| `gpt-4o-mini (OpenAIGroundedGenerator)` | 0.9917 | 0.5995 | 0.9117 | 0.9500 | 0.8474 | 0.8766 | 100.0% | 1900.9 | 7982 | $0.001555 | $0.0778 |

## Ví dụ câu trả lời tiêu biểu (EV-001, EV-016)

### `extractive` — EV-001 (citation_valid=True, 0.0ms, tokens=0)
> Thông tin tham khảo từ tài liệu đã được duyệt: - **Paracetamol 500mg — Công dụng chung:** Paracetamol (acetaminophen) được dùng để giảm đau mức độ nhẹ đến vừa (đau đầu, đau răng, đau cơ) và hạ sốt. [CIT-1] - **Ibuprofen 400mg — Công dụng chung:** Ibuprofen là thuốc kháng viêm không steroid (NSAID) dùng để giảm đau, hạ sốt và giảm viêm trong đau khớp, đau bụng kinh, đau răng. [CIT-2] - **Esomeprazole 40mg — Công dụng chung:** Esomeprazole dùng để điều trị bệnh trào ngược dạ dày - thực quản (GERD), viêm thực quản trợt loét và hỗ trợ tiệt trừ H. pylori. [CIT-3]

### `extractive` — EV-016 (citation_valid=True, 0.0ms, tokens=0)
> Thông tin tham khảo từ tài liệu đã được duyệt: - **Meloxicam 7.5mg — Bảo quản:** Bảo quản meloxicam ở nhiệt độ phòng dưới 30°C, nơi khô ráo, tránh ánh sáng. [CIT-1]

### `gpt-6-luna (OpenAIGroundedGenerator)` — EV-001 (citation_valid=True, 2841.0ms, tokens=444)
> Paracetamol thường dùng để giảm đau nhẹ đến vừa (như đau đầu, đau răng, đau cơ) và hạ sốt. [CIT-1]

### `gpt-6-luna (OpenAIGroundedGenerator)` — EV-016 (citation_valid=True, 2179.2ms, tokens=282)
> Bảo quản Meloxicam 7.5 mg ở nhiệt độ phòng dưới 30°C, nơi khô ráo, tránh ánh sáng. [CIT-1]

### `gpt-4o-mini (OpenAIGroundedGenerator)` — EV-001 (citation_valid=True, 1707.2ms, tokens=444)
> Paracetamol thường được dùng để giảm đau mức độ nhẹ đến vừa (như đau đầu, đau răng, đau cơ) và hạ sốt [CIT-1].

### `gpt-4o-mini (OpenAIGroundedGenerator)` — EV-016 (citation_valid=True, 1497.7ms, tokens=280)
> Meloxicam 7.5mg cần được bảo quản ở nhiệt độ phòng dưới 30°C, nơi khô ráo, tránh ánh sáng [CIT-1].
