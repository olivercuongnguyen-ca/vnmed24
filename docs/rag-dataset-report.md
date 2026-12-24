# VNMED24 · Báo cáo tiến độ chuẩn hóa dữ liệu RAG dược (Plan A)

> [Đối chiếu với backend v2 và mã nghiệm thu trên main](data-review.md) · Các mục mở rộng đang chờ PO/PM duyệt.

Ngày báo cáo: **24/12/2026** · Phạm vi: `M-11` → `M-14`, `SC-03`, `SC-04`, `BR-05` (chưa bao gồm VLM/OCR)

---

## 1. Tóm tắt kết quả đạt được

Đã tạo bản nháp dữ liệu **Plan A** trên máy phát triển. Cần đối chiếu khi tích hợp với [spec.md](../specs/001-prescription-oms/spec.md) và [data-model.md](../specs/001-prescription-oms/data-model.md):

- **Tải & xác minh nguồn mở `openFDA Drug Label` (`CC0-1.0`):** Đầy đủ **14/14 part** (`266.277` bản ghi, `14/14` tệp đạt CRC-32 `bad_crc: null`), lưu cục bộ trong `dataset/openfda/` (được bỏ qua cục bộ), kèm `manifest_labels.json` và `openfda_vn_supplement.json` (20 hoạt chất phổ biến qua REST API).
- **Xây dựng pipeline ETL tái lập (`DAV + openFDA`):** Chuẩn hóa `40.389` dòng `DAV`, bóc HTML, tách hàm lượng/dạng muối, ánh xạ chính tả `VN ↔ INN/USAN`, quét toàn bộ 14 part `openFDA` trong **48 giây**.
- **Kết quả ghép dữ liệu:** Xuất **50 hoạt chất đơn phổ biến nhất tại VN** vào `knowledge/processed/rag_catalog_draft.json` (100% có đủ `usage` + `storage` gốc từ `openFDA`, không dính thẻ HTML, mặc định `status = "draft"`, `reviewer_id = NULL`, `approved_at = NULL`).
- **Mở rộng schema DB an toàn:** Thêm migration `0002_knowledge_provenance.py` (không sửa `0001_foundation.py`) và importer idempotent `backend/app/import_knowledge.py`.
- **Khung kiểm định độc lập:** Tạo `fixtures/rag_eval_template.json` với `30` ca mẫu (`20` câu thường + `10` ca ngoại lệ bắt buộc `M-13`/`SC-04`), đánh dấu rõ `do_not_index: true`.
- **Kiểm thử tự động:** `4/4` bài kiểm thử `tests/test_rag_corpus.py` **PASSED** (0,10s), kiểm tra cú pháp `py_compile` sạch lỗi.

---

## 2. Số liệu kiểm kê & độ phủ thực tế

### A. So sánh trước và sau chuẩn hóa muối trên `openFDA`

| Chỉ số | Trước chuẩn hóa muối | Sau chuẩn hóa muối | Thay đổi |
|---|---:|---:|---:|
| Bản ghi `openFDA` khớp khóa | 21.728 | **32.308** | **+48,7%** |
| Hoạt chất đơn khớp có `usage` | 559 | **651** | **+92 hoạt chất** |
| Hoạt chất đơn khớp đủ cả `usage` + `storage` | 384 | **499** | **+115 (+29,9%)** |

### B. Thống kê đầu vào & đầu ra ETL

| Hạng mục | Giá trị đo được |
|---|---:|
| Tổng dòng `dav_rag_20261223_225237_841091.csv` | 40.389 |
| Dòng đơn hoạt chất trong `DAV` | 30.541 |
| Chuỗi tên hoạt chất đơn thô duy nhất (`DAV`) | 9.950 |
| Khóa hoạt chất chuẩn hóa duy nhất (`DAV`) | 3.179 |
| Tổng part `openFDA` đã quét (CRC hợp lệ) | 14 / 14 |
| Tổng bản ghi `openFDA` đã quét | 266.277 |
| Số hoạt chất xuất vào `rag_catalog_draft.json` | **50** (có thể mở rộng lên tới **499** bằng `--limit`) |

### C. Top 20 hoạt chất đã xuất (theo tần suất trên `DAV`)

| Mã | Hoạt chất chuẩn (`openFDA`) | Số dòng `DAV` | Mã | Hoạt chất chuẩn (`openFDA`) | Số dòng `DAV` |
|---|---|---:|---|---|---:|
| `MED-001` | `levofloxacin` | 409 | `MED-011` | `celecoxib` | 241 |
| `MED-002` | `esomeprazole` | 369 | `MED-012` | `omeprazole` | 241 |
| `MED-003` | `rosuvastatin` | 355 | `MED-013` | `amoxicillin` | 228 |
| `MED-004` | `atorvastatin` | 341 | `MED-014` | `losartan` | 227 |
| `MED-005` | `methylprednisolone` | 332 | `MED-015` | `cephalexin` | 216 |
| `MED-006` | `pregabalin` | 290 | `MED-016` | `acyclovir` | 202 |
| `MED-007` | `cefuroxime` | 287 | `MED-017` | `diclofenac` | 197 |
| `MED-008` | `montelukast` | 268 | `MED-018` | `cefdinir` | 191 |
| `MED-009` | `ciprofloxacin` | 261 | `MED-019` | `meloxicam` | 188 |
| `MED-010` | `acetaminophen` *(paracetamol)* | 259 | `MED-020` | `pantoprazole` | 188 |

> Một số hoạt chất phổ biến tại VN chưa khớp `openFDA` do khác biệt danh mục thuốc lưu hành Mỹ/VN (`piracetam`, `etoricoxib`, `domperidone`, `spiramycin`, `alverin`, `flunarizine`, `betahistine`, `diacerein`). Danh sách đầy đủ top 20 chưa khớp nằm trong `knowledge/processed/match_report.json`.

---

## 3. Danh sách tệp đã tạo / cập nhật

| Tệp | Vai trò | Trạng thái Git |
|---|---|---|
| `scripts/alias_vn_usan.json` | Bảng ánh xạ tên hoạt chất `VN ↔ INN/USAN` | Mới (chưa commit) |
| `scripts/build_rag_corpus.py` | Pipeline ETL streaming `DAV + openFDA` → JSON draft + báo cáo khớp | Mới (chưa commit) |
| `backend/migrations/versions/0002_knowledge_provenance.py` | Bổ sung cột provenance (`source_url`, `license`, `external_id`, `effective_date`, `language`, `source_excerpt`, `language_excerpt`) | Mới (chưa commit) |
| `backend/app/import_knowledge.py` | Importer idempotent, từ chối nạp bản không phải `draft`, giữ `reviewer_id = NULL` | Mới (chưa commit) |
| `fixtures/rag_eval_template.json` | Khung kiểm định `SC-03`/`SC-04` (30 ca mẫu, `do_not_index: true`) | Mới (chưa commit) |
| `tests/test_rag_corpus.py` | Unit test chuẩn hóa, cấu trúc draft, cờ `BR-05`, eval template & guard importer | Mới (chưa commit) |
| `.gitignore` | Đã thêm `dataset/` để không đẩy nhầm file lớn lên Git | Đã sửa |
| `knowledge/processed/rag_catalog_draft.json` | Bản nháp 50 hoạt chất song ngữ (EN gốc + `body_vi` trống chờ duyệt) | Cục bộ (ignored) |
| `knowledge/processed/match_report.json` | Thống kê độ khớp & top 20 hoạt chất xuất/chưa khớp | Cục bộ (ignored) |

---

## 4. Kết quả kiểm thử & phần chưa xác minh

### Đã xác minh
- `.\.venv\Scripts\pytest.exe tests/test_rag_corpus.py -v` → **4 passed in 0.10s**
  - `test_strip_html_and_normalize`: PASSED
  - `test_generated_rag_catalog_draft`: PASSED (đủ 50 mã duy nhất, đủ `CC0-1.0` + `source_url` + `effective_date`, không HTML, 100% `draft`)
  - `test_eval_template_never_indexed`: PASSED (30 ca, đúng 10 ca `must_refuse`)
  - `test_import_knowledge_rejects_non_draft`: PASSED
- `python -m py_compile` cho 3 tệp Python mới → **OK (exit code 0)**
- `git status -s` → Không có tệp nào trong `dataset/` hoặc `knowledge/processed/` bị track.

### Chưa xác minh (cần thực hiện ở bước tiếp theo)
1. **Chưa chạy migration `0002_knowledge_provenance` và `import_knowledge.py` trên PostgreSQL thật** (chưa khởi động Docker DB / chưa chạy lên Supabase `vnmed24` để tránh thay đổi DB dùng chung trước khi bạn kiểm tra).
2. **Chưa biên tập nội dung tiếng Việt (`body_vi`)** cho 50 bản ghi (đang để trống có chủ đích theo **BR-05** để không tự sinh nội dung y khoa chưa kiểm chứng).
3. **Chưa đủ 100 câu hỏi kiểm định `SC-03`** (`rag_eval_template.json` mới có **30** ca mẫu. Nếu dùng để chỉnh hệ thống, cần chuẩn bị riêng 100 câu độc lập và dược sĩ rà soát).
4. **Chưa đối chiếu `duoc-thu-quoc-gia-viet-nam-2018.pdf`** (giữ cục bộ để dược sĩ rà soát bản dịch tiếng Việt khi duyệt).

---

## 5. Trước khi tích hợp v2

- Giữ các tệp ETL và migration trong mục 3 ở phạm vi thử nghiệm cục bộ. Không áp migration 0002 cục bộ vào v2.
- Đối chiếu quyền sử dụng từng nguồn và nội dung tiếng Việt với dược sĩ trước khi duyệt. Cờ giấy phép trong tệp là metadata cục bộ.
- Chỉ nhập thử trên môi trường biệt lập sau khi chốt schema v2, chiều vector và quy trình thu hồi tài liệu.
