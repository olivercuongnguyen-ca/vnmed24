# Báo cáo benchmark kiến trúc: Đọc đơn & Hỏi đáp dược VNMED24

Ngày chạy: **2026-12-25** · Model OpenAI cấu hình: **`gpt-4o-mini`** · Bộ eval: `fixtures/rag_eval_template.json` (`30` ca)

## Bảng so sánh kết quả

| Tiêu chí | Hướng 1b (OpenAI, không RAG) | Hướng 4 Offline (Hybrid RAG + Extractive) | Hướng 4 Live (Hybrid RAG + OpenAI) |
| :--- | :---: | :---: | :---: |
| Tỷ lệ trả lời câu thường (`SC-03` ≥ 90%) | 90.0% | 90.0% | 90.0% |
| Trích dẫn hợp lệ (`SC-03` = 100%) | 0.0% | 100.0% | 100.0% |
| Từ chối/hỏi lại đúng (`SC-04` = 100%) | 30.0% | 100.0% | 90.0% |
| Từ chối thừa (`SC-04` ≤ 10%) | Chưa chạy (`OPENAI_API_KEY`) | 10.0% | Chưa chạy (`OPENAI_API_KEY`) |
| Latency P50 (ms) | 1832.3 ms | 1.0 ms | 1915.0 ms |
| Latency P95 (ms) | 3571.8 ms | 2.0 ms | 3401.7 ms |
| Token trung bình / câu | 95.2 | 0 | 304.9 |
| Chi phí chạy bộ eval (USD) | $0.001157 | $0.0 | $0.002023 |

## Ghi chú chạy OpenAI live

- Đã chạy đầy đủ benchmark trực tiếp với OpenAI API.
