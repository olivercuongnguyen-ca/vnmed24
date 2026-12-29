# Lộ trình tối ưu & nâng cấp hệ thống RAG VNMED24 theo từng giai đoạn

Tài liệu này tổng hợp lộ trình cải tiến dựa trên kết quả đo đạc thực tế giữa `extractive`, `gpt-6-luna` và `gpt-4o-mini` trên `ragas==0.4.4` ([ragas_extractive_vs_gpt6_luna.md](file:///d:/ThuctapV/vnmed24/reports/ragas_extractive_vs_gpt6_luna.md), [ragas_run2_tuned_cost.md](file:///d:/ThuctapV/vnmed24/reports/ragas_run2_tuned_cost.md)).

## Baseline hiện tại (Run 2 — 20 câu mẫu `EV-001`..`EV-020`)

| Mode | Faithfulness | Answer Relevancy | Context Precision | Context Recall | Answer Correctness | Semantic Similarity | Avg Latency | Est. Cost / 1k q |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `extractive` | 0.8737 | 0.4850 | 0.9417 | 0.9500 | 0.5886 | 0.7024 | 0.0 ms | \$0.0000 |
| `gpt-6-luna` (`OpenAIGroundedGenerator`) | 0.9437 | 0.5790 | 0.9417 | 0.9500 | 0.8317 | 0.8960 | 2564.9 ms | \$0.0615 |
| `gpt-4o-mini` (`OpenAIGroundedGenerator`) | 0.9917 | 0.5995 | 0.9117 | 0.9500 | 0.8474 | 0.8766 | 1900.9 ms | \$0.0778 |

---

## Giai đoạn 1: Chuẩn hóa bộ đo RAGAS & dữ liệu kiểm định (Quick Win)

**Mục tiêu:** Loại bỏ sai số của công cụ đo để số liệu phản ánh đúng năng lực hệ thống.

1. **Sửa fixture `EV-017` trong harness đánh giá** ([eval_rag.py](file:///d:/ThuctapV/vnmed24/scripts/eval_rag.py#L81-L86), [eval_ragas_compare.py](file:///d:/ThuctapV/vnmed24/scripts/eval_ragas_compare.py)):
   - Hiện đơn giả lập luôn đặt `acetaminophen` ở vị trí 1, khiến câu hỏi *"Thuốc đầu tiên trong đơn..."* (`EV-017`) truy xuất `Paracetamol` trong khi `ground_truth` là `Cephalexin` (`Context Recall = 0.0`, `Answer Correctness = 0.096`).
   - Điều chỉnh thứ tự thuốc giả lập khớp với câu hỏi để tránh sai lệch 5% điểm toàn bộ.
2. **Đưa metadata nguồn (`title`, `source_version`) vào `contexts` khi chấm RAGAS**:
   - Tránh việc judge trừ nhầm `Faithfulness` (như `EV-011` = `0.80`, `EV-014` = `0.75` ở `gpt-6-luna`) khi model trích đúng tên tài liệu và mã phiên bản nguồn theo yêu cầu prompt.
3. **Tiêu chí hoàn tất (Exit Criteria):** Chạy lại RAGAS trên 20 câu mẫu không còn lỗi sai lệch fixture; `Context Recall` đạt `1.00` trên tập đơn giả lập.

---

## Giai đoạn 2: Tối ưu chất lượng trả lời & bảo toàn quyền riêng tư

**Mục tiêu:** Nâng `Answer Relevancy` và `Answer Correctness` của luồng production (`OptionalGenerator`) lên ngang `OpenAIGroundedGenerator` mà không lộ PII.

1. **Chuẩn hóa câu hỏi thay cho `"Tóm tắt theo nguồn: ..."` ở `OptionalGenerator`** ([reviewed.py](file:///d:/ThuctapV/vnmed24/backend/app/rag/reviewed.py#L52-L63)):
   - Giữ nguyên nguyên tắc không gửi free-text người dùng ra ngoài, nhưng dựng câu hỏi có cấu trúc từ metadata đã phân giải (ví dụ: `"Cho biết {topic_vi} của {medicine_name} {strength}"` kèm ý định hỏi nếu có như `nguồn/phiên bản`).
2. **Lọc nhiễu ngữ cảnh ở Retriever** ([retriever.py](file:///d:/ThuctapV/vnmed24/backend/app/rag/retriever.py)):
   - Khi đã xác định chính xác 1 hoạt chất/mã thuốc (`medicine_code`), chỉ truyền `top_1`–`top_2` chunk của thuốc đó thay vì nhồi đủ 3 chunk kèm thuốc khác (như `EV-001` đang lọt thêm `Ibuprofen`, `Esomeprazole`).
   - Kỳ vọng: tăng `Context Precision`, tăng `Answer Relevancy` của `extractive`, và giảm ~40–50% input tokens cho LLM.
3. **Tiêu chí hoàn tất:** `OptionalGenerator` đạt `Answer Correctness >= 0.80` và `Answer Relevancy >= 0.70` trên câu hỏi trực tiếp.

---

## Giai đoạn 3: Bật Vector Embedding thật & Kiểm định trên dữ liệu dược phẩm duyệt

**Mục tiêu:** Chuyển từ benchmark dữ liệu mẫu sang kiểm định trên dữ liệu thật và đủ 100 câu theo `SC-03`.

1. **Kích hoạt embedding `BGE-M3` trên worker** (khắc phục trạng thái `embedding: false` trên localhost) và nạp tài liệu đã duyệt chuyên môn (`approved_at IS NOT NULL`, khắc phục `approved: 0`).
2. **Mở rộng bộ kiểm định lên đủ 100 câu (`SC-03` + `M-13`)**:
   - Bổ sung `ground_truth` chuẩn cho 70+ câu mới và giữ 10 ca ngoại lệ bắt buộc từ chối (`EV-021`..`EV-030`).
   - Đo đồng thời: RAGAS metrics + `over_refusal_rate` + `refusal_detection_rate` + tỷ lệ pass `verify_citations`.
3. **Tiêu chí hoàn tất:** `refusal_detection_rate = 100%`, `citation_valid_rate = 100%`, `Faithfulness >= 0.94` trên tập 100 câu.

---

## Giai đoạn 4: Tối ưu chi phí & vận hành Production

**Mục tiêu:** Cân bằng giữa chi phí API, độ trễ và độ tin cậy khi triển khai diện rộng.

1. **Hybrid Routing theo độ phức tạp**:
   - Câu hỏi 1 ý đơn giản khớp 1 chunk duy nhất: có thể dùng `extractive` (\$0, `0 ms`).
   - Câu hỏi hội thoại / tổng hợp / đơn nhiều thuốc: định tuyến sang `gpt-6-luna` (\$0.0615 / 1k câu — rẻ hơn ~21% so với `gpt-4o-mini`) hoặc `gpt-4o-mini` (\$0.0778 / 1k câu — nhanh hơn ~26% và `Faithfulness = 0.9917`).
2. **Tận dụng Prompt Caching**:
   - Giữ cố định phần `system_prompt` và quy tắc `[CIT-n]` ở đầu request để hưởng mức giá `cached_input` của `gpt-6-luna` (\$0.01 / 1M tokens, giảm 90% so với uncached input).
3. **Đồng bộ cấu hình Docker & giám sát**:
   - Truyền đủ `RAG_GENERATOR_MODE`, `OPENAI_API_KEY`, `OPENAI_MODEL` vào [compose.yaml](file:///d:/ThuctapV/vnmed24/compose.yaml) (hiện chỉ có ở [compose.supabase.yaml](file:///d:/ThuctapV/vnmed24/compose.supabase.yaml)).
   - Ghi nhận log tỷ lệ fallback về `extractive` trong `rag_audit_logs` để phát hiện sớm lỗi API/timeout thay vì fallback âm thầm.
