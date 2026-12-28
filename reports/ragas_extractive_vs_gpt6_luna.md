# Báo cáo so sánh RAG: `extractive` vs `gpt-6-luna` (RAGAS)

- Tập mẫu: 20 câu hỏi thường (`EV-001`..`EV-020` từ `fixtures/rag_eval_template.json`)
- LLM Judge: `gpt-4o-mini` | Embeddings: `text-embedding-3-small`

## Tổng hợp các metric

| Mode | Faithfulness | Answer Relevancy | Context Precision | Context Recall | Answer Correctness | Semantic Similarity | Citation Pass | Avg Latency (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `extractive` | 0.8948 | 0.4853 | 0.9267 | 0.9500 | 0.5912 | 0.7024 | 100.0% | 0.0 |
| `gpt-6-luna (OpenAIGroundedGenerator)` | 0.9275 | 0.5859 | 0.9267 | 0.9500 | 0.7992 | 0.8884 | 100.0% | 2117.1 |
| `gpt-6-luna (OptionalGenerator)` | 0.9816 | 0.4864 | 0.9267 | 0.9500 | 0.6092 | 0.7453 | 100.0% | 2175.9 |

## Ví dụ câu trả lời tiêu biểu (EV-001)

### `extractive` (citation_valid=True, 0.0ms)
> Thông tin tham khảo từ tài liệu đã được duyệt: - **Paracetamol 500mg — Công dụng chung:** Paracetamol (acetaminophen) được dùng để giảm đau mức độ nhẹ đến vừa (đau đầu, đau răng, đau cơ) và hạ sốt. [CIT-1] - **Ibuprofen 400mg — Công dụng chung:** Ibuprofen là thuốc kháng viêm không steroid (NSAID) dùng để giảm đau, hạ sốt và giảm viêm trong đau khớp, đau bụng kinh, đau răng. [CIT-2] - **Esomeprazole 40mg — Công dụng chung:** Esomeprazole dùng để điều trị bệnh trào ngược dạ dày - thực quản (GERD), viêm thực quản trợt loét và hỗ trợ tiệt trừ H. pylori. [CIT-3]

### `gpt-6-luna (OpenAIGroundedGenerator)` (citation_valid=True, 1993.2ms)
> Paracetamol thường dùng để giảm đau nhẹ đến vừa, như đau đầu, đau răng, đau cơ và hạ sốt. [CIT-1]

### `gpt-6-luna (OptionalGenerator)` (citation_valid=True, 2152.2ms)
> - **Paracetamol:** Giảm đau nhẹ đến vừa (như đau đầu, đau răng, đau cơ) và hạ sốt. [CIT-1] - **Ibuprofen:** Giảm đau, hạ sốt và giảm viêm; dùng trong đau khớp, đau bụng kinh, đau răng. [CIT-2] - **Esomeprazole:** Điều trị GERD, viêm thực quản trợt loét và hỗ trợ tiệt trừ *H. pylori*. [CIT-3]
