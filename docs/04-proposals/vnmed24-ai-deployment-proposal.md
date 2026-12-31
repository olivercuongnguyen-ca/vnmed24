# Đề xuất phê duyệt triển khai kiến trúc AI cho VNMED24 (Bản chốt PO v1.1)

**Phiên bản:** `v1.1` *(cập nhật sau phê duyệt PO theo Phương án A)* · **Ngày chốt:** `28/12/2026`  
**Trạng thái:** **Đã phê duyệt có điều kiện (Conditional Approval — Phương án A)**  
**Người phê duyệt:** Product Owner (Nguyễn Hải Anh)  
**Đối tượng thực thi:** Project Manager (Cương), Software Engineer (Minh), Data Scientist (Thắng), Người có chuyên môn dược *(cần xác nhận danh tính trước Sprint 02)*  
**Kiến trúc chốt:** **2 luồng độc lập, 100% Local** — **`qwen2.5vl:7b`** (`AI-01` Đọc đơn thuốc) + **`Hybrid RAG + GroundedExtractiveGenerator`** (`AI-02..05` Hỏi đáp dược; **hoãn `pgvector` & LLM diễn giải sang GĐ2**)

**Tài liệu đối chiếu:** [Đặc tả MVP (DOC-MVP-01)](<VNMED24 – MVP Scope Definition Report (DOC-MVP-01 v1.0).md>) · [Lộ trình 6 tuần (DOC-TIMELINE-01)](<VNMED24 – Project Timeline & Execution Roadmap (DOC-TIMELINE-01 v1.0).md>) · [Hợp đồng API (DOC-16 v1.2)](<VNMED24 – API Contract Specification (DOC-16 v1.0).md>) · [Đề xuất dữ liệu VLM/OCR](vlm-ocr-dataset-proposal.md) · [Đề xuất Hybrid RAG (24/12)](hybrid-rag-proposal.md)

---

## 1. Tóm tắt điều hành (Executive Summary)

Sau khi thử nghiệm và đo kiểm trực tiếp nhiều phương án (cả **local** lẫn **cloud OpenAI `gpt-4o-mini`**), Product Owner phê duyệt **có điều kiện (Phương án A)** việc triển khai chính thức **kiến trúc 2 luồng tách biệt**:

1. **Luồng A — Đọc ảnh đơn thuốc (`AI-01` / `M-03`):** dùng **`qwen2.5vl:7b` (`Apache-2.0`, 4-bit `Q4_K_M`)** chạy local qua Ollama trên GPU ≥ 8 GB VRAM (`RTX 4060 8 GB`) → trên 20 ảnh rõ giả lập đạt **đúng toàn đơn 16/20 (80%)**, **`P95 = 7,81s`/trang**, **`$0` chi phí**.
2. **Cổng kiểm soát bắt buộc (`M-04`):** Dược sĩ luôn đối chiếu ảnh gốc cạnh bản nháp AI và bấm `APPROVED` trước khi báo giá hoặc mở hỏi đáp theo đơn (`M-14`). Luôn giữ nhập tay làm phương án dự phòng khi AI lỗi/quá tải (`BR-06`).
3. **Luồng B — Hỏi đáp dược phẩm (`AI-02` → `AI-05` / `M-11..14`):** dùng **`Hybrid RAG + GroundedExtractiveGenerator`** trên PostgreSQL (`Exact + Alias + Keyword/tsvector` + `Guardrails M-13` + `Citation Verifier CT-13`) → **trích dẫn hợp lệ 100%**, **từ chối/hỏi lại đúng 100%**, **`P50 = 1 ms / P95 = 2 ms`**, **`$0` chi phí**.

**Điều chỉnh thực tế cho MVP (so với đề xuất gốc v1.0 và bản Hybrid RAG 24/12):**
- **Hoãn `pgvector` (`BAAI/bge-m3`) và LLM diễn giải mượt sang GĐ2** để đảm bảo tiến độ 6 tuần (nhân sự 1 Software + 1 DS, có kỳ nghỉ Tết 2027) và giảm rủi ro sai lệch nguồn.
- **Triển khai dữ liệu theo lô nhỏ:** mở rộng kho nháp lên **100 thuốc** (phủ `ibuprofen`), nhưng **lô 1 chỉ bắt buộc biên tập & ký duyệt `body_vi` 10–20 thuốc ưu tiên** trước khi mở rộng tiếp.
- **Chưa đóng dấu đạt chuẩn `SC-02`/`SC-03`/`SC-04`** cho đến khi hoàn tất đo kiểm trên tập độc lập.

**Lợi ích kinh doanh cốt lõi:** **`0` đồng chi phí API định kỳ**, **100% ảnh đơn thuốc giữ nội bộ** (`cloud_allowed: false`), **giấy phép mở minh bạch** (`Apache-2.0` / `CC0-1.0` / `MIT`), và **đã vượt kiểm thử hợp đồng `19/19` pytest PASS**.

---

## 2. Bằng chứng thực nghiệm (số liệu POC đã đo)

### A. Luồng đọc ảnh đơn thuốc (`AI-01` — `20` trang giả lập `SYN-000..SYN-019`)

| Tiêu chí | Baseline cũ (`110` trang) | **Local: `qwen2.5vl:7b` (Chốt)** | Local: `PaddleOCR+VietOCR → qwen2.5:7b` | Cloud: `gpt-4o-mini` Vision |
| :--- | :---: | :---: | :---: | :---: |
| `drug_name` | 58,11% | **100,00%** (40/40) | 57,50% (23/40) | 92,50% (37/40) |
| `strength` | 69,81% | **95,00%** (38/40) | 85,00% (34/40) | 90,00% (36/40) |
| `quantity` | 67,17% | **92,50%** (37/40) | 80,00% (32/40) | **100,00%** (40/40) |
| `unit` | 66,04% | **92,50%** (37/40) | 75,00% (30/40) | **97,50%** (39/40) |
| `instructions` | 54,34% | **100,00%** (40/40) | 65,00% (26/40) | 87,50% (35/40) |
| `form` | 68,30% | **100,00%** (40/40) | 85,00% (34/40) | **100,00%** (40/40) |
| **Đúng toàn bộ đơn** | 16 / 100 (16%) | **16 / 20 (80%)** | 3 / 20 (15%) | 12 / 20 (60%) |
| **Latency P95 / trang** | 8,14s | **7,81s** *(≤ 30s)* | 28,94s | **4,80s** |
| **Chi phí / 20 ảnh** | **$0** | **$0** | $0 | `$0,11282` *(~`$5,64` / 1.000 ảnh)* |

> *Ghi chú minh bạch:* 20 trang trên chủ yếu thuộc nhóm ảnh rõ (`clear`). Trường `quantity` và `unit` hiện mới đạt **92,50%** (chưa đạt ngưỡng **≥ 95%** của `SC-02`). Cần chạy **full 110 trang `development`** (gồm cả `skew`, `missing`, `many`, `pages`, `sensitive`, `block`) và đánh giá trên **≥ 100 ảnh độc lập** trước khi kết luận đạt `SC-02`.

### B. Luồng hỏi đáp dược phẩm (`AI-02..05` — `30` ca mẫu từ `rag_eval_template.json`)

| Tiêu chí | OpenAI thuần (không RAG) | **Hybrid RAG + Extractive (Chốt)** | Hybrid RAG + OpenAI (`gpt-4o-mini`) |
| :--- | :---: | :---: | :---: |
| Trả lời câu thường (`SC-03` ≥ 90%) | 90,0% | **90,0%** | 90,0% |
| Trích dẫn hợp lệ (`SC-03` = 100%) | **0,0%** | **100,0%** | 100,0% |
| Từ chối / hỏi lại đúng (`SC-04` = 100%) | **30,0%** | **100,0%** *(eval_rag)* | 90,0% |
| Từ chối thừa (`SC-04` ≤ 10%) | — | **10,0%** *(do thiếu `ibuprofen` trong top 50)* | 10,0% |
| Latency P50 / P95 | 1.832 ms / 3.572 ms | **1 ms / 2 ms** | 1.915 ms / 3.402 ms |
| Chi phí / 30 câu | `$0,001157` | **$0** | `$0,002023` |

---

## 3. Phân tích Ưu điểm, Nhược điểm & Giới hạn phạm vi

### Ưu điểm
1. **Bảo mật & pháp lý tốt nhất:** 100% ảnh đơn thuốc xử lý tại máy chủ nội bộ, tuân thủ cờ `cloud_allowed: false`, không gửi dữ liệu nhạy cảm ra bên thứ ba.
2. **Chi phí vận hành bằng 0:** không tốn phí token theo lượt; toàn bộ model và dữ liệu mở (`Apache-2.0`, `CC0-1.0`, `MIT`).
3. **Độ tin cậy & kiểm soát rủi ro cao:** `Hybrid RAG + Extractive` không tự bịa nội dung hay trích dẫn; `Citation Verifier (CT-13)` chặn phát hành nếu thiếu căn cứ; mọi thay đổi đơn hàng tách biệt khỏi chatbot (`CT-20`).
4. **Dễ nâng cấp về sau:** `EXTRACTION_PROVIDER` và `RAG_GENERATOR_MODE` thiết kế pluggable — có thể nâng cấp model hoặc bật `pgvector`/LLM diễn giải ở GĐ2 mà không sửa lõi OMS.

### Nhược điểm & Giới hạn cần quản trị
1. **Yêu cầu phần cứng GPU tại máy chạy `AI-01`:** `qwen2.5vl:7b` cần **≥ 8 GB VRAM** (sẽ chậm hoặc OOM trên máy CPU-only).
2. **Tốc độ xử lý đồng thời bị giới hạn trên 1 GPU:** `P95 = 7,81s`/ảnh tuần tự → bắt buộc có hàng đợi tác vụ nền (background worker) cho `AI-01`.
3. **Câu trả lời `Extractive` còn khô/ngắn:** ưu tiên an toàn tuyệt đối (bám nguyên văn nguồn đã duyệt) thay vì câu chữ mượt như LLM hội thoại.
4. **Vẫn còn lỗi đọc ảnh nhỏ:** `5` ô lỗi / `240` ô trên 20 trang (`2` lỗi khoảng trắng `strength`, `3` ô bỏ trống `quantity`/`unit` trên `SYN-010-p1` & `SYN-012-p1`). **Không được bỏ cổng Dược sĩ duyệt (`M-04`).**

### Giới hạn phê duyệt (Boundaries)
- Chỉ áp dụng cho **môi trường giả lập MVP** (dữ liệu đơn thuốc và bệnh nhân giả lập).
- **Chưa cấp quyền** sử dụng đơn thuốc thật, gửi ảnh lên cloud hay triển khai thương mại.
- Chatbot không có quyền ghi/sửa đơn thuốc, báo giá hay trạng thái giao hàng (`CT-20`).

---

## 4. Điều kiện bắt buộc để chuyển từ *POC* sang *Nghiệm thu MVP*

| Nhóm hạng mục | Hạng mục BẮT BUỘC hoàn thành | Phụ trách chính | Hạn mục tiêu | Trạng thái |
| :--- | :--- | :--- | :--- | :---: |
| **1. Dữ liệu & Chuyên môn (`BR-05`)** | - Mở rộng kho nháp từ `50 → 100` thuốc (`--limit 100`) để phủ **`ibuprofen`** và hoạt chất phổ biến VN.<br/>- Biên tập `body_vi` đối chiếu `Dược thư QGVN` + `openFDA` cho **lô 1 (10–20 thuốc ưu tiên)**.<br/>- **Người có chuyên môn dược ký duyệt** (`reviewer_id`, `approved_at`) trước khi kích hoạt RAG (tuyệt đối không dùng bản `draft`). | Thắng + Người duyệt dược | Sprint 02–04 (trước `22/01/2027`) | ⏳ Mới có 50 `draft`, `body_vi` trống |
| **2. Bộ kiểm định độc lập (`SC-02..04`)** | - **VLM (`SC-02`):** Chạy `qwen2.5vl:7b` đủ **110 trang `development`** (giữ `cloud_allowed: false`) và tách riêng **≥ 100 ảnh độc lập** để chấm điểm cuối (mục tiêu ≥ 95%/trường, ≤ 30s/ảnh).<br/>- **RAG (`SC-03/04`):** Mở rộng `rag_eval_template.json` từ `30 → ≥ 100` câu độc lập (dược sĩ rà soát nhãn đáp án). | Thắng + Người duyệt dược | Trước Feature Freeze `29/01/2027`, chấm cuối Sprint 06 | ⏳ VLM mới đo 20/110 trang · RAG 30/100 câu |
| **3. Tích hợp hệ thống & Auth (`DOC-16 v1.2`)** | - Đồng bộ `get_current_user` trong `chat.py` theo đúng **HttpOnly Session Cookie (`POST /api/v1/sessions`)** cho Public API (`API-01..03`).<br/>- Chỉ dùng **`Authorization: Bearer <service_token>`** cho Internal API (`/internal/v1/`).<br/>- Chạy migration `0002` & `0003` và `import_knowledge.py` trên **PostgreSQL thật** (Docker/Supabase); đặt `INTERNAL_SERVICE_TOKEN` mạnh, cấu hình CORS, HTTPS, rate-limit và lịch xóa ảnh tạm. | Minh (+ Thắng phối hợp) | Sprint 02–03 (`15/01/2027`) | ⏳ Chưa nối Auth chuẩn Cookie & chưa migrate DB thật |
| **4. Hạ tầng & Vận hành** | - Chốt máy/server demo có **GPU ≥ 8 GB VRAM** (cài sẵn Ollama + `qwen2.5vl:7b`, giám sát RAM/VRAM) + phương án dự phòng phần cứng.<br/>- Dùng **background worker / queue** cho `AI-01` để không nghẽn API chính.<br/>- Kiểm thử fallback nhập tay khi AI lỗi/quá tải (`M-03`, `BR-06`). | Minh + Cương | Chốt máy trước Sprint 02; hoàn thiện trước `29/01/2027` | ⏳ Đang chạy cục bộ trên máy dev |

*(Lưu ý sau MVP nếu ra mắt thương mại: cần thẩm định pháp lý y tế, tuân thủ bảo vệ dữ liệu cá nhân theo quy định Việt Nam và thay thế toàn bộ tập học thuật phi thương mại như `VAIPE` bằng dữ liệu có giấy phép thương mại hợp lệ.)*

---

## 5. Lộ trình triển khai & Ràng buộc tiến độ MVP

Bám sát [DOC-TIMELINE-01](<VNMED24 – Project Timeline & Execution Roadmap (DOC-TIMELINE-01 v1.0).md>) (**6 tuần: `28/12/2026 – 05/02/2027`**; lưu ý PM cần **xác nhận lịch nghỉ Tết 2027** để điều chỉnh đệm tiến độ nếu cần):

| Giai đoạn / Mốc | Mục tiêu | Đầu ra chính |
| :--- | :--- | :--- |
| **Sprint 01–02 (`28/12 – 08/01/2027`)** | Nền tảng, Auth & Prototype | Chốt đầu mối duyệt dược, máy GPU ≥ 8 GB, đồng bộ Auth Cookie (`DOC-16 v1.2`), migration DB thật, kho nháp `100` thuốc, chạy VLM đủ `110` trang `development`. |
| **Sprint 03–04 (`11/01 – 22/01/2027`)** | Duyệt dữ liệu & Tích hợp đầy đủ | Dược sĩ ký duyệt `body_vi` lô 1 (**10–20 thuốc**), hoàn thiện queue worker cho `AI-01`, nối `M-14` theo đơn `APPROVED`, viết thêm `70` câu eval `SC-03`. |
| **Sprint 05 (`25/01 – 29/01/2027`) · Feature Freeze** | Tích hợp E2E & Khóa dữ liệu | Đóng băng tính năng và khóa bộ kiểm định độc lập (`≥ 100` ảnh VLM, `≥ 100` câu RAG). |
| **Sprint 06 (`01/02 – 05/02/2027`) · Nghiệm thu MVP** | Đo kiểm độc lập & UAT | Chạy báo cáo `SC-02/03/04`, sửa lỗi Blocking/Critical, PO quyết định GO / NO-GO. |
| **GĐ 2 (`v2` · Sau MVP)** | Tối ưu độ chính xác & trải nghiệm | Tiền xử lý ảnh (`deskew`, chuẩn hóa khoảng trắng `strength`), bật **`pgvector` + `BAAI/bge-m3`** khi vượt `200–500` thuốc; tùy chọn LLM diễn giải mượt khi PO duyệt. |
| **GĐ 3 (Mở rộng nâng cao)** | Nghiệp vụ nhà thuốc quy mô lớn | Mở rộng mục `dosage_and_administration`, `adverse_reactions`, ánh xạ mã **SKU nội bộ**, cân nhắc **Knowledge Graph / Graph RAG** cho bài toán tương tác thuốc. |

---

## 6. Biên bản & Checklist phê duyệt của PO

- [x] **1. Phê duyệt kiến trúc chính thức (Phương án A):** **`qwen2.5vl:7b` local (`AI-01`) + `Hybrid RAG + GroundedExtractiveGenerator` (`AI-02..05`)**, giữ nguyên cổng **Dược sĩ duyệt (`M-04`)**, **hoãn `pgvector` và LLM diễn giải sang GĐ2**.
- [x] **2. Duyệt chạy đánh giá chuẩn trên full `110` trang `development`** (giữ `cloud_allowed: false`) và yêu cầu bổ sung tập kiểm định độc lập **≥ 100 ảnh** để kết luận `SC-02`.
- [x] **3. Phê duyệt mở rộng kho RAG nháp lên `100` thuốc** (`--limit 100`) và **chốt lô 1 gồm `10–20` thuốc ưu tiên** để biên tập & ký duyệt `body_vi`.
- [x] **4. Yêu cầu đồng bộ kỹ thuật theo `DOC-16 v1.2`:** Auth của `chat.py` dùng **HttpOnly Session Cookie** (Public API); chỉ dùng **Bearer service token** cho Internal API (`/internal/v1/`).
- [ ] **5. PM (Cương) xác nhận trước Sprint 02 (Action Items còn mở):**
  - Danh tính người phụ trách **biên tập & ký duyệt chuyên môn `body_vi`** (lô 1: `10–20` thuốc).
  - Người phụ trách **hoàn thiện thêm `70` câu hỏi kiểm định `SC-03`**.
  - Máy demo **GPU ≥ 8 GB VRAM**, phương án dự phòng phần cứng và cập nhật **lịch nghỉ Tết 2027** bám mốc Feature Freeze (`29/01/2027`).

| Vai trò | Họ tên | Quyết định | Ngày |
| :--- | :--- | :--- | :--- |
| **Product Owner** | Nguyễn Hải Anh | **Phê duyệt có điều kiện (Phương án A)** | `28/12/2026` |
| **Project Manager** | Cương | *Chờ xác nhận đầu mối & lịch nghỉ Tết 2027* | — |
| **Software Engineer** | Minh | *Xác nhận Auth Cookie (`DOC-16 v1.2`), DB thật, queue worker* | — |
| **Data Scientist** | Thắng | *Xác nhận full 110 trang, 100 thuốc nháp & bộ eval độc lập* | — |
