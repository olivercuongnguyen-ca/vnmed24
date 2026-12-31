# Đề xuất triển khai Hybrid RAG cho hệ thống dược VNMED24

**Tài liệu trình duyệt (PO / Quản lý kỹ thuật)**  
Ngày lập: **24/12/2026** · Phạm vi: `M-11` → `M-14`, `SC-03`, `SC-04`, `BR-05` (tạm chưa gồm VLM/OCR) · Trạng thái: **Chờ phê duyệt**

Tài liệu liên quan: [Đặc tả MVP](../specs/001-prescription-oms/spec.md) · [Mô hình dữ liệu](../specs/001-prescription-oms/data-model.md) · [Báo cáo dữ liệu RAG (Plan A)](rag-dataset-report.md) · [Dự toán 6 tuần](costs.md)

---

## 1. Tóm tắt điều hành

Nhóm đề xuất triển khai **Hybrid RAG** (kết hợp **lọc cứng theo quyền/metadata**, **tìm kiếm từ khóa/khóa chính xác**, và **tìm kiếm ngữ nghĩa `pgvector`**) cho các tính năng hỏi đáp thông tin thuốc (`M-11` → `M-14`) trên hạ tầng **PostgreSQL 16 / Supabase Free** hiện có.

- **Mục tiêu:** Cho phép khách hàng và dược sĩ tra cứu **công dụng chung (`usage`)** và **bảo quản (`storage`)** bằng tiếng Việt tự nhiên, **100% có trích dẫn mở kiểm tra được**, **không bịa nguồn**, **không tư vấn điều trị cá nhân**.
- **Tính khả thi:** **Cao.** Đã hoàn tất thu thập và chuẩn hóa sẵn **50 hoạt chất đơn phổ biến tại VN** (có thể mở rộng lên **499 hoạt chất**) từ nguồn mở minh bạch `openFDA (CC0-1.0)` + `DAV`.
- **Chi phí hạ tầng tăng thêm:** **0 đồng** (tận dụng PostgreSQL / `pgvector` và mô hình embedding mã nguồn mở giấy phép `MIT`).
- **Tác động lịch MVP 6 tuần:** Có thể tích hợp gọn theo từng đợt (ưu tiên 10–20 thuốc duyệt sớm, sau đó mở rộng lên 50) nếu được phê duyệt đúng hẹn.

---

## 2. Kiến trúc Hybrid RAG đề xuất

```mermaid
flowchart TD
    Q["Câu hỏi tiếng Việt<br/>(M-11 chung / M-14 theo đơn)"] --> G["Tầng 1: Guardrails & Intent<br/>(Kiểm tra quyền, từ chối tư vấn liều/giao dịch)"]
    G -->|Vi phạm phạm vi| R1["Từ chối an toàn &<br/>chuyển dược sĩ (M-13)"]
    G -->|Hợp lệ| F["Lọc cứng BR-05:<br/>approved_at IS NOT NULL,<br/>withdrawn_at IS NULL,<br/>đúng owner_id (M-14)"]
    F --> A["Nhánh A: Exact + Keyword<br/>(alias VN↔USAN + tsvector)"]
    F --> B["Nhánh B: Dense Vector<br/>(pgvector + BAAI/bge-m3)"]
    A --> RRF["Tầng 3: Hợp nhất xếp hạng (RRF)<br/>+ kiểm tra mơ hồ / ngưỡng tin cậy"]
    B --> RRF
    RRF -->|Mơ hồ cùng tên khác hàm lượng| R2["Hỏi lại để xác định dòng (M-13)"]
    RRF -->|Dưới ngưỡng / thiếu nguồn| R3["Báo chưa đủ căn cứ (M-13)"]
    RRF -->|Đủ căn cứ| GEN["Tầng 4: LLM diễn giải ngắn<br/>chỉ dựa trên đoạn nguồn trả về"]
    GEN --> OUT["Câu trả lời + Trích dẫn đầy đủ:<br/>tên, hàm lượng, mục, version,<br/>source_url, đoạn gốc (M-12)"]
```

### Vì sao chọn Hybrid RAG thay vì Vector thuần hay Graph RAG?
- **So với Vector thuần (Dense-only):** Giảm mạnh rủi ro kéo nhầm thuốc tên/hàm lượng gần giống (`cefixim` ↔ `cefpodoxim`, `meloxicam 7,5mg` ↔ `15mg`) nhờ nhánh Exact/Keyword và bộ lọc cứng.
- **So với Graph RAG:** Không cần dựng thêm Neo4j/ontology đa quan hệ trong 6 tuần, tránh vỡ tiến độ và tránh rủi ro sai cạnh quan hệ khi đề tài chỉ tra cứu `usage` và `storage` (không làm tương tác thuốc cá nhân).
- **Khả năng mở rộng:** Vẫn giữ nguyên kiến trúc PostgreSQL hiện tại — giai đoạn sau MVP có thể thêm bảng quan hệ nếu mở rộng sang bài toán đa quan hệ.

---

## 3. Đánh giá tính khả thi (bằng chứng thực tế đã đo)

| Khía cạnh | Đánh giá | Số liệu / Bằng chứng hiện có |
|---|---|---|
| **Nguồn dữ liệu** | **Rất khả thi** | Đã tải đủ **14/14 part `openFDA Drug Label`** (`266.277` bản ghi, `bad_crc: null`) + `40.389` dòng **`DAV`**. Sau chuẩn hóa muối & ánh xạ `VN ↔ INN/USAN` đã khớp **499 hoạt chất đơn** có đủ cả `usage` + `storage` (+29,9% so với trước chuẩn hóa), đã xuất sẵn bản nháp **50 hoạt chất phổ biến nhất** (`MED-001` → `MED-050`). |
| **Hạ tầng & dung lượng** | **Rất khả thi** | Database Supabase Free hiện dùng ~**11 MB / 500 MB** hạn mức. `50` thuốc × `2` mục = `100` chunk chỉ tốn ~**0,4 MB** vector (`float32`, 1024 chiều); kể cả mở rộng `499` thuốc cũng chỉ ~**4 MB**. Không cần dịch vụ vector trả phí. |
| **Giấy phép & minh bạch** | **Đạt chuẩn** | `openFDA` (**CC0-1.0 / Public Domain**), `pgvector` (**PostgreSQL License**), `BAAI/bge-m3` (**MIT**). Không dùng dữ liệu bệnh nhân thật, không phụ thuộc chứng chỉ thương mại bắt buộc. |
| **Nền tảng kỹ thuật sẵn có** | **Đã khởi tạo** | Đã có pipeline ETL (`scripts/build_rag_corpus.py`), từ điển ánh xạ (`scripts/alias_vn_usan.json`), migration provenance (`0002_knowledge_provenance.py`), importer idempotent (`backend/app/import_knowledge.py`), khung eval `30` ca (`fixtures/rag_eval_template.json`) và `4/4` unit test PASS. |

---

## 4. Tính thách thức, rủi ro và phương án giảm thiểu

| Mã | Thách thức / Rủi ro | Mức độ | Biện pháp giảm thiểu cụ thể |
|---|---|---:|---|
| **R-01** | **Thiếu bản tiếng Việt đã duyệt (`body_vi`):** Nhãn gốc `openFDA` là tiếng Anh; theo `BR-05` không được tự kích hoạt bản dịch chưa kiểm duyệt. | **Cao** | Triển khai duyệt theo lô nhỏ (**10–20 thuốc ưu tiên trước**, sau mở lên 50). Giữ nguyên `source_excerpt` tiếng Anh gốc cạnh `body_vi` để dược sĩ đối chiếu nhanh. |
| **R-02** | **Chênh lệch danh mục thuốc VN vs Mỹ:** Một số hoạt chất phổ biến ở VN (`piracetam`, `etoricoxib`, `domperidone`, `spiramycin`, `alverin`, `flunarizine`, `betahistine`, `diacerein`) không có trên `openFDA`. | **Trung bình** | Khi khách hỏi thuốc chưa có nguồn duyệt, hệ thống **bắt buộc từ chối an toàn (`M-13`)**; chỉ bổ sung thủ công khi có nguồn chính thống được dược sĩ xác nhận. |
| **R-03** | **Nhầm thuốc hoặc hàm lượng gần giống:** Nhánh vector dễ trả sai nếu điểm tương đồng sát nhau. | **Cao** | Ưu tiên khóa chính xác (`normalized_ingredient` + `strength` + `owner_id` với `M-14`). Khi có ≥2 dòng trùng tên khác hàm lượng chưa được chọn rõ → **hỏi lại**, tuyệt đối không đoán. |
| **R-04** | **Chi phí tính toán embedding (`BAAI/bge-m3`):** Chạy local bằng CPU có thể chậm nếu encode hàng loạt. | **Thấp–TB** | Chỉ tạo embedding **1 lần lúc index offline** (`100` chunk rất nhẹ). Online chỉ encode 1 câu hỏi ngắn. Có thể đổi sang bản nhẹ hơn (`intfloat/multilingual-e5-small`, `MIT`) nếu máy demo yếu. |
| **R-05** | **Độ phủ bộ kiểm định `SC-03`:** Hiện mới có `30/100` ca mẫu trong `fixtures/rag_eval_template.json`. | **Trung bình** | Tách rõ `split = "eval"` (`do_not_index: true`). Phân công viết thêm tối thiểu `70` câu độc lập (đa dạng cách hỏi tiếng Việt, có nhãn chuẩn) và dược sĩ rà soát trước tuần 5. |
| **R-06** | **Phiên bản `Dược thư Quốc gia VN`:** Máy hiện có bản **2018 (lần 2)**, chưa phải bản **2022 (lần 3, QĐ 3445/QĐ-BYT)**. | **Trung bình** | Không đưa toàn văn PDF vào Git hay kho công khai. Chỉ dùng cục bộ để tham chiếu thuật ngữ; nếu cần cập nhật chuẩn mới nhất, bổ sung bản 2022 khi dược sĩ duyệt. |
| **R-07** | **Ảnh hưởng tới luồng đặt hàng chính (`M-01..M-10`):** Lỗi chatbot hoặc quá tải model không được chặn giao dịch. | **Trung bình** | Tách dịch vụ RAG độc lập với API đơn hàng (`BR-06`). Chatbot không có quyền ghi vào bảng đơn hàng/báo giá. |

---

## 5. Lộ trình triển khai & ngân sách ước tính

### Lộ trình tích hợp (gói gọn ~7 ngày công trong MVP 6 tuần)

| Giai đoạn | Thời lượng dự kiến | Hạng mục chính | Đầu ra kiểm chứng được |
|---|---:|---|---|
| **GĐ 1 · Nền dữ liệu & DB** | 1–2 ngày | Áp migration `0002_knowledge_provenance`, bật extension `pgvector`, nạp 50 thuốc `draft`, hoàn thiện `body_vi` và duyệt lô ưu tiên (10–20 thuốc) | Dữ liệu trong DB có `approved_at`, `source_url`, `license` |
| **GĐ 2 · Lõi Hybrid RAG** | 2–3 ngày | Cài pipeline embedding offline (`bge-m3`), dựng nhánh Exact/Keyword (`tsvector` + alias) + Vector (`pgvector`) + RRF, tầng Guardrail `BR-05`/`M-13` | Unit test retrieval + refusal; truy vết mã nguồn hợp lệ |
| **GĐ 3 · API & Tích hợp Web** | 1–2 ngày | Mở endpoint hỏi đáp (`M-11`, `M-12`, `M-14`), trả kèm thẻ trích dẫn mở xem được đoạn nguồn gốc; cô lập ngữ cảnh đơn hàng | Test phân quyền `owner_id`, lỗi RAG không chặn đặt hàng |
| **GĐ 4 · Kiểm định `SC-03/04`** | 1–2 ngày | Mở rộng `rag_eval_template.json` lên ≥100 câu độc lập, chạy đo `Recall@5`, độ đúng, tỷ lệ trích dẫn, tỷ lệ từ chối, chốt báo cáo UAT | Báo cáo số liệu nghiệm thu thực tế (`reports/acceptance.md`) |

### Dự toán chi phí

| Hạng mục | Phương án đề xuất | Chi phí dự kiến (6 tuần) |
|---|---|---:|
| PostgreSQL + `pgvector` | Dùng lại dự án Supabase Free (`vnmed24`) / Docker local | **0 đồng** |
| Embedding model (`BAAI/bge-m3`) | Mã nguồn mở `MIT`, chạy offline cục bộ | **0 đồng** |
| Dữ liệu nguồn (`openFDA` + `DAV`) | `CC0-1.0` + cổng công khai Bộ Y tế VN | **0 đồng** |
| LLM diễn giải (tùy chọn) | Model mở cục bộ (**0 đồng**) hoặc API trả phí dự phòng theo [costs.md](costs.md) | **0 – 300.000 đồng** *(dự phòng tùy chọn)* |

---

## 6. Tiêu chí nghiệm thu mục tiêu (`SC-03`, `SC-04`)

- **SC-03:** Trên tối thiểu **100 câu hỏi độc lập**:
  - `Recall@5` ≥ **90%** và độ đúng câu trả lời ≥ **90%**.
  - Mức hỗ trợ trích dẫn ≥ **95%** (**100%** cho ý an toàn trọng yếu).
  - **100%** trích dẫn hợp lệ và trỏ về nguồn có quyền sử dụng.
- **SC-04:**
  - Phát hiện và xử lý đúng **100%** ca bắt buộc từ chối / hỏi lại (chưa duyệt, nguồn bị rút, mơ hồ hàm lượng, thiếu căn cứ, đổi liều/chẩn đoán, khác quyền khách, giao dịch qua chat, prompt injection).
  - Tỷ lệ từ chối thừa ≤ **10%**.
  - **0** câu trả lời nguy hiểm, lộ dữ liệu hoặc truy cập trái phép.

---

## 7. Các quyết định trình cấp trên phê duyệt

Xin cấp trên xác nhận 4 mục sau để nhóm bắt đầu triển khai Giai đoạn 1:

- [ ] **1. Phê duyệt kiến trúc Hybrid RAG** (`Metadata Filter + Exact/Keyword + pgvector + RRF`) thay vì Dense-only hoặc Graph RAG trong phạm vi MVP 6 tuần.
- [ ] **2. Chốt số lượng thuốc duyệt chuyên môn cho mốc demo:** đề xuất ưu tiên duyệt **10–20 thuốc** trước (từ 50 thuốc đã xuất nháp), mở rộng dần lên 50 khi đủ nguồn lực dược sĩ.
- [ ] **3. Chốt phương án LLM diễn giải:** chạy mô hình mở cục bộ (**0 đồng**) hay cấp ngân sách dự phòng API (**≤ 300.000 đồng / 6 tuần**).
- [ ] **4. Phân công người duyệt chuyên môn & rà soát bộ 100 câu kiểm định `SC-03`:** xác nhận người chịu trách nhiệm ký duyệt `body_vi` và chốt nhãn đáp án trước tuần 5.
