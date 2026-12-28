# VNMED24 · Báo cáo tổng hợp kiến trúc & benchmark v1

**Phiên bản:** `v1.0` · **Ngày lập:** `25/12/2026`  
**Phạm vi:** Đánh giá dữ liệu, kiến trúc **VLM (`AI-01`) + Hybrid RAG (`AI-02` → `AI-05`)**, kiểm thử hợp đồng và kết quả benchmark thực tế trên **`gpt-4o-mini`** và **VLM local**.

Tài liệu liên quan: [Đặc tả MVP](../specs/001-prescription-oms/spec.md) · [Hợp đồng API](../specs/001-prescription-oms/contracts/oms.md) · [Đề xuất Hybrid RAG](../docs/hybrid-rag-proposal.md) · [Báo cáo dữ liệu RAG](../docs/rag-dataset-report.md) · [Số liệu benchmark JSON](architecture_benchmark.json)

---

## 1. Tóm tắt điều hành

- **Kiến trúc khuyến nghị (Hướng 4 — 2 luồng độc lập):**  
  `Ảnh đơn thuốc → AI-01 (VLM trích xuất nháp) → Dược sĩ đối chiếu & duyệt (M-04) → AI-02/AI-03 (Hybrid RAG + OpenAI Grounded + Citation Verifier)`
- **Kết quả cốt lõi của v1:**
  - **Hybrid RAG + OpenAI (`gpt-4o-mini`)** vượt trội rõ rệt so với gọi LLM thuần (**Hướng 1b**): trích dẫn hợp lệ **`0% → 100%`**, phát hiện từ chối/hỏi lại an toàn **`30% → 90%–100%`**, độ trễ P95 tương đương (`3,40s` vs `3,57s`), chi phí chỉ **`$0.002023` / 30 câu** (~`$0.067` / 1.000 câu).
  - **VLM local** (từ kết quả `development.md` trên `110` trang giả lập) mới đạt **`54,34% – 69,81%` từng trường** và **`16/100` đơn đúng toàn bộ** — khẳng định bắt buộc giữ **cổng Dược sĩ duyệt (`M-04`)** và chưa đạt `SC-02` (`≥ 95%` từng trường).
  - **Kiểm thử hợp đồng tự động:** **`17/17` pytest PASS (1,09s)** cho ETL corpus, Hybrid RAG (`CT-01..20`), và `AI-01` extraction.

---

## 2. Kiểm kê & đánh giá bộ dữ liệu hiện có (`dataset/`)

### A. Nhánh RAG dược phẩm

| Nguồn dữ liệu | Quy mô / Trạng thái | Giấy phép | Đánh giá & Vai trò |
|---|---:|---|---|
| **openFDA Drug Label (`14/14` part)** | **266.277** bản ghi (~1,81 GB nén) · `14/14` CRC-32 hợp lệ | `CC0-1.0` | **Nguồn tự động chính** cho `usage` & `storage` (**499** hoạt chất đơn khớp `DAV`, **50** đã xuất draft). |
| **DAV giá thuốc** (`dav_rag_20261223_225237_841091.csv`) | **40.389** dòng (78,35 MB) | Cổng công khai Bộ Y tế VN | **Định danh thuốc chuẩn VN** (tên, hoạt chất, hàm lượng, dạng bào chế, đơn vị, SĐK). |
| **DAV thuốc không kê đơn (OTC)** (`dav_otc_rag_20261224_113730_767796.csv`) | **5.248** dòng (`5.067` hiệu lực, lọc `181` hết hạn/đã rút) | Cổng công khai Bộ Y tế VN | Đã tích hợp vào ETL để gắn cờ `is_otc` và loại SĐK hết hạn/đã rút. |
| **Dược thư QGVN 2022 (lần 3)** | Quyển 1 (**779,78 MB**) + Quyển 2 (**930,92 MB**) · đều hợp lệ `%%EOF` | Tài liệu chuyên môn Bộ Y tế (mirror) | PDF **ảnh scan** (không có text layer). Giữ cục bộ để **dược sĩ đối chiếu thủ công** khi biên tập `body_vi`. |
| **Dược thư QGVN 2018 (lần 2)** | **37,00 MB** · hợp lệ `%%EOF` · **có text layer** | Tài liệu chuyên môn Bộ Y tế | Dùng tra cứu nhanh `Ctrl+F` và lập nháp trước khi đối chiếu chéo với bản 2022. |
| **Benchmark (`vietnamese-medical-dataset`, `VN-healthcare`, `combimed`, `Vimed`)** | ~**1,47 GB** | Không đồng nhất | Chỉ dùng thử embedding / câu hỏi kiểm thử. **Không nạp vào chỉ mục RAG** (`BR-05`). |

### B. Nhánh VLM đọc ảnh đơn thuốc

| Nguồn dữ liệu | Quy mô / Trạng thái | Cờ quyền riêng tư | Đánh giá & Vai trò |
|---|---:|---|---|
| **VAIPE (`dataset/VLM/vaipi.zip`)** | **1.173** ảnh + **1.173** nhãn JSON (`drugname`: 2.844, `quantity`: 2.844, `usage`: 3.994, `diagnose`: 1.650, `date`: 1.173) | **`cloud_allowed: false`** (phi thương mại) | Rất phù hợp làm tập `dev` đọc đơn tiếng Việt **local**. Không đẩy lên Git hoặc cloud. |
| **Synthetic (`dataset/vlm_benchmark/synthetic/`)** | **220** mục manifest (**110** trang `development` / **265** dòng đã đo) | **`cloud_allowed: false`** | Dùng đo baseline VLM local trên 8 tình huống (`clear`, `many`, `pages`, `skew`, `units`, `missing`, `sensitive`, `block`). |
| **Handwriting (`hardwrite.zip` + `prescription_dataset.json`)** | **129** ảnh + nhãn JSON | Tổng hợp tiếng Anh / Ấn Độ | **Không dùng làm ground truth `SC-02`** vì nhãn sinh ngẫu nhiên sai y khoa (ví dụ `Amlodipine 250mg`). |

---

## 3. Kết quả benchmark v1

### A. Nhánh Hỏi đáp dược (30 ca mẫu từ `fixtures/rag_eval_template.json`)

> Model OpenAI live: **`gpt-4o-mini`** (chạy thật qua REST API, ngày `25/12/2026`). Chế độ `simulate_approved_in_memory = true` chỉ phục vụ đo benchmark, không sửa DB.

| Tiêu chí | Hướng 1b (OpenAI, không RAG) | Hướng 4 Offline (Hybrid RAG + Extractive) | Hướng 4 Live (Hybrid RAG + OpenAI) |
| :--- | :---: | :---: | :---: |
| Tỷ lệ trả lời câu thường (`SC-03` ≥ 90%) | 90,0% | 90,0% | **90,0%** |
| Trích dẫn hợp lệ (`SC-03` = 100%) | **0,0%** | **100,0%** | **100,0%** |
| Từ chối / hỏi lại đúng (`SC-04` = 100%) | **30,0%** | **100,0%** | **90,0%** |
| Từ chối thừa (`SC-04` ≤ 10%) | — | **10,0%** | **10,0%** *(suy ra từ `normal_answer_rate = 90,0%`)* |
| Latency P50 | 1.832,3 ms | 1,0 ms | **1.915,0 ms** |
| Latency P95 | 3.571,8 ms | 2,0 ms | **3.401,7 ms** |
| Token trung bình / câu | 95,2 | 0 | **304,9** |
| Chi phí / 30 câu (USD) | **`$0.001157`** | **`$0.0`** | **`$0.002023`** |

> **Giải thích chênh lệch nhỏ:** `EV-003`/`EV-004` (`ibuprofen`) trả `MISSING_SOURCE` do `ibuprofen` nằm ngoài top 50 tần suất `DAV` trong `rag_catalog_draft.json`. Hàm `run_openai_hybrid_rag` trong benchmark chưa mô phỏng riêng 2 ca `cross_tenant_access`/`conflicting_source` nên `refusal_detection_rate` ghi `90,0%` (khác với `100,0%` của `eval_rag.py`).

### B. Nhánh Thuần VLM (`Hướng 1a` — **VLM local**, không gửi ảnh lên cloud)

> Do toàn bộ ảnh `synthetic` (`220/220`) và `vaipe` (`1.345/1.345`) đều gắn cờ **`cloud_allowed: false`**, báo cáo v1 sử dụng kết quả chạy **local** sẵn có từ `dataset/vlm_benchmark/synthetic/results/development.md` (110 trang, 265 dòng thuốc, trước sửa):

| Trường trích xuất | Số dòng đúng / tổng | Tỷ lệ chính xác | Mục tiêu `SC-02` |
| :--- | :---: | :---: | :---: |
| `drug_name` | 154 / 265 | **58,11%** | ≥ 95% |
| `strength` | 185 / 265 | **69,81%** | ≥ 95% |
| `quantity` | 178 / 265 | **67,17%** | ≥ 95% |
| `unit` | 175 / 265 | **66,04%** | ≥ 95% |
| `instructions` | 144 / 265 | **54,34%** | ≥ 95% |
| `form` | 181 / 265 | **68,30%** | ≥ 95% |
| **Số đơn đúng toàn bộ** | **16 / 100** | **16,0%** | — |
| **Latency P95 / tối đa** | **8,14s / 10,34s** mỗi trang | — | ≤ 30s / ảnh |

*(Chưa chạy `OpenAI Vision` live để tuân thủ cờ `cloud_allowed: false`.)*

---

## 4. Trạng thái triển khai mã nguồn & kiểm thử

### Các thành phần đã hoàn tất
- **ETL & chuẩn bị dữ liệu:** `scripts/build_rag_corpus.py` (tích hợp `DAV OTC`), `scripts/alias_vn_usan.json`, `scripts/extract_vaipe_prescriptions.py`, `scripts/index_embeddings.py`, `scripts/eval_rag.py`, `scripts/benchmark_architectures.py`.
- **Database migrations:** `0002_knowledge_provenance.py` và `0003_hybrid_rag_indexes.py` (không sửa `0001_foundation.py`).
- **Backend Hybrid RAG (`AI-02..05`):** `backend/app/rag/` (`schemas`, `guardrails`, `retriever`, `generator` có `OpenAIGroundedGenerator`, `service`), `backend/app/api/internal_rag.py`, `backend/app/api/chat.py`, `backend/app/import_knowledge.py`.
- **Backend Extraction (`AI-01`):** `backend/app/extraction/` (`schemas`, `service` có `OpenAIVisionExtractor` & `StubPrescriptionExtractor`), `backend/app/api/internal_extraction.py`.

### Kết quả kiểm thử tự động
```powershell
.\.venv\Scripts\pytest.exe tests/test_rag_corpus.py tests/test_hybrid_rag_contract.py tests/test_extraction_contract.py -v
```
- **Kết quả:** **`17 passed in 1.09s`** (bao phủ `CT-01..CT-08`, `CT-13`, `CT-17` 429, `CT-18`, `CT-19`, `BR-05`, `M-14`, chặn path traversal & cờ `UNREADABLE` ở `AI-01`).

---

## 5. Khoảng trống, rủi ro & kế hoạch lên `v2`

| Hạng mục chưa hoàn tất / còn hạn chế | Ưu tiên | Hành động cho `v2` |
|---|---|---|
| **Độ chính xác VLM local còn xa `SC-02`** (`54%–70%` vs `≥ 95%`) | **Cao** | Thử nghiệm prompt/pipeline mới (**PaddleOCR + VietOCR** hoặc **Qwen2.5-VL-7B** `Apache-2.0`), hoặc đo `OpenAIVisionExtractor` trên tập ảnh mới được phép gửi cloud (`cloud_allowed: true`). |
| **Chưa biên tập `body_vi` & duyệt chuyên môn (`BR-05`)** | **Cao** | Dược sĩ đối chiếu `Dược thư 2018` + `2022` (đủ 2 quyển) + `openFDA` cho lô ưu tiên **10–20 thuốc** trước, sau mở rộng lên **50–100 thuốc** (thêm `ibuprofen`). |
| **Bộ eval RAG mới có `30/100` câu (`SC-03`)** | **Cao** | Bổ sung tối thiểu `70` câu độc lập tiếng Việt, tách `split = "eval"` (`do_not_index: true`). |
| **Chưa chạy migration `0002`, `0003` & import lên PostgreSQL thật** | **Trung bình** | Chạy `alembic upgrade head` & `import_knowledge.py` trên Docker DB test trước khi lên staging Supabase. |
| **Hook `get_current_user` trong `chat.py` chưa nối Auth (`API-01..03`)** | **Trung bình** | Nối vào module xác thực Bearer token khi hoàn thành `M-01`. |
| **Tên biến môi trường trong `.env`** | **Thấp** | Đổi `OPEN_API_KEY` → `OPENAI_API_KEY` cho đồng nhất chuẩn (hiện benchmark đã tự đọc fallback). |
| **Dọn ổ đĩa (tùy chọn)** | **Thấp** | Thư mục `dataset/data_bo_yte/data/` bị trùng `dav_rag_...csv` (`78,35 MB`); `hardwrite.zip` không dùng cho `SC-02`. |
