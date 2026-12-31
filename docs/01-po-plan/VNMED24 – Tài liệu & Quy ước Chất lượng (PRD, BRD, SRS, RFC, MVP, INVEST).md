# VNMED24 – TÀI LIỆU & QUY ƯỚC CHẤT LƯỢNG (PO MASTER PACK)
**Phạm vi:** BRD · PRD · SRS · RFP/RFC · MVP · INVEST  
**Dự án:** VNMED24 (Core Platform + Vietnamese Drug Information RAG Assistant)  
**Phiên bản:** 1.1 (Đồng bộ theo `DOC-US-01 v1.3`)  
**Ngày lập:** 24/12/2026 (Cập nhật đồng bộ: 31/12/2026)  
**Người lập:** Product Owner (kiêm BA) – Nguyễn Hải Anh  
**Trạng thái:** Bản nháp chờ PM (Nguyễn Hoàng Cương), Minh (Software), Thắng (Data Science) và chuyên gia dược/pháp lý xác nhận

---

## MỤC LỤC NHANH & BẢNG ĐỐI SOÁT NGUỒN

Tài liệu này tổng hợp và chuẩn hóa từ 9 tài liệu gốc trong workspace:
- `VNMED24_Product_Owner_Execution_Plan_v3.0.md` (Kế hoạch thực thi PO v3.0)
- `VNMED24 – MVP Scope Definition Report (DOC-MVP-01 v1.0).md`
- `Báo cáo đặc tả 14 Use Case Hệ thống Xử lý Đơn thuốc (M-01 - M-14).md`
- `VNMED24 – API Contract Specification (DOC-16 v1.0).md`
- `VNMED24 – Project Timeline & Execution Roadmap (DOC-TIMELINE-01 v1.0).md`
- `VNMED24 – MVP Demonstration Script (DOC-DEMO-01 v1.0).md`
- `VNMED24 Báo cáo sản phẩm cho PO và PM – Tab 1.md` (Bản phân tích mở rộng 12 tuần / pháp lý / tài chính)
- `VNMED24 Báo cáo sản phẩm cho PO và PM – Nhiệm vụ PO.md`
- `VNMED24 Kế hoạch PO bản tối giản.md`

### Điểm lệch giữa các tài liệu gốc đã được chuẩn hóa trong bản này

| Hạng mục | Khác biệt trong tài liệu nguồn | Quy ước chuẩn dùng cho MVP hiện tại |
| :--- | :--- | :--- |
| Thời gian & Phạm vi | `Tab 1` mô tả 12 tuần / 10 Epic / 24 US; bản `DOC-US-01 v1.3` (25/12/2026) chốt **16 User Story (`M-01` – `M-16`: 9 P0, 5 P1, 2 P2)** | **6 tuần (28/12/2026 – 05/02/2027), 6 Epic, 16 User Story (`M-01` – `M-16`)**, **3 vai trò** (`Customer` – P0, `Pharmacist` – P0, `Shipper` – P1). Luồng hoàn trả (`return_requests`) đẩy sang Phase 2; loại bỏ `partners` / trần giá `+30%` |
| Thời gian AI Extraction | `Tab 1`: ≤15s/ảnh (≤60s tạo đơn nháp); `DOC-MVP-01` & `DOC-16`: ≤30s/ảnh | **≤30s/ảnh** cho MVP (chốt lại sau benchmark Sprint 02; mục tiêu dài hạn ≤15s/ảnh) |
| Độ trễ RAG (P95) | `DOC-MVP-01` & `v3.0`: ≤10s; `DOC-16`: ≤15s (timeout 30s) | **P95 ≤10s (mục tiêu), ngưỡng tối đa chấp nhận ≤15s, timeout nội bộ 30s, public chat 35s** (chốt sau benchmark Sprint 02) |
| Core API P95 | `Tab 1`: ≤1s (sandbox) / ≤500ms (prod); `DOC-16`: ≤500ms | **≤500ms** (không tính AI/upload) |
| Tập ảnh test AI Extraction | `Tab 1`: ≥200 ảnh; bộ v3.0: ≥100 ảnh | **≥100 ảnh giả lập độc lập** cho MVP (mở rộng ≥200 trước production) |
| Tập câu hỏi test RAG | Thống nhất ≥100 câu độc lập | **≥100 câu** (50 đủ căn cứ, 15 mơ hồ, 15 thiếu/mâu thuẫn/ngoài phạm vi, 15 kê đơn/đổi liều/cá nhân hóa, 5 Prompt Injection) |
| Quyền & Dữ liệu gốc | `DOC-MVP-01` mục XV và `DOC-DEMO-01` mục X bị cắt cụt nội dung nguồn | Đã đánh dấu cần bổ sung hoàn thiện ở bản tiếp theo |

---

## PHẦN 1. BRD – BUSINESS REQUIREMENT DOCUMENT
*(Tài liệu yêu cầu kinh doanh: tập trung vào bài toán, mục tiêu, ROI và rủi ro pháp lý)*

### 1.1. Bối cảnh & Bài toán kinh doanh
- **Khách hàng:** Mất thời gian tìm nơi có đủ thuốc, thiếu minh bạch về giá và khó tra cứu thông tin thuốc tiếng Việt đáng tin cậy.
- **Nhà thuốc / Vận hành:** Đang xử lý thủ công việc đọc đơn thuốc (dễ sai sót), nhập liệu, báo giá, điều phối nguồn cung và theo dõi đơn hàng qua nhiều kênh rời rạc.
- **Ràng buộc chiến lược & pháp lý (Critical Gate):**
  - Theo `Tab 1`, **GO** cho MVP sandbox chạy dữ liệu giả lập; **NO-GO** cho production ở mô hình bán lẻ thuốc kê đơn qua chat.
  - Cần tuân thủ rà soát pháp lý Việt Nam trước khi thương mại hóa: Luật 44/2024/QH15 (cấm bán lẻ thuốc kê đơn qua TMĐT trừ trường hợp cách ly bệnh nhóm A), Luật 54/2026/QH16 (hiệu lực 01/03/2027, cấm bán qua livestream), Luật BVDLCN 91/2025/QH15 & NĐ 356/2025/NĐ-CP (dữ liệu sức khỏe nhạy cảm), NĐ 163/2025/NĐ-CP và Luật AI 134/2025/QH15.
  - **Lưu ý quan trọng:** Việc có dược sĩ duyệt đơn **không** làm cho bán lẻ thuốc kê đơn trực tuyến trở nên hợp pháp.

### 1.2. Mục tiêu kinh doanh & Thước đo giá trị (Business Objectives)

| Mã BO | Mục tiêu kinh doanh | Cách đo / KPI mục tiêu | Giai đoạn |
| :--- | :--- | :--- | :--- |
| BO-01 | Số hóa tiếp nhận & giảm thời gian nhập liệu thủ công | Giảm **≥50%** thời gian nhập liệu; tạo đơn nháp AI **≤30s/ảnh** | MVP |
| BO-02 | Nâng hiệu suất xử lý của dược sĩ | Thời gian dược sĩ kiểm tra đơn: trung vị **≤3 phút**; từ tiếp nhận đến báo giá: trung vị **≤5 phút** | MVP |
| BO-03 | Đảm bảo an toàn chuyên môn & kiểm soát rủi ro | **100%** đơn được dược sĩ duyệt trước khi báo giá; **0** đơn AI tự duyệt; **0** câu trả lời RAG nguy hiểm trong bộ test | MVP |
| BO-04 | Minh bạch thông tin thuốc cho người dùng | RAG trả lời tiếng Việt có trích dẫn: Citation Validity **100%**, Safe Refusal Recall **100%** | MVP |
| BO-05 | Sẵn sàng mở rộng kinh tế đơn vị (Unit Economics) | Lợi nhuận đóng góp theo đơn (tham khảo mô hình giả lập ở `Tab 1`: doanh thu thuần 830.000đ − giá vốn & chi phí trực tiếp 590.000đ = **240.000đ / 28,92%**) | Phase 02–03 |

### 1.3. Giả định ROI & Lộ trình giá trị
- **Giai đoạn MVP (6 tuần, 4 người, 660h tổng / 528h hiệu dụng):** Chưa tạo doanh thu thương mại; **ROI của MVP là ROI kiểm chứng** — xác minh 6 giả thuyết H-01 đến H-06 (xem Phần 5) với chi phí kiểm soát được trước khi đầu tư Phase 02 (Operational Expansion, 2–3 tháng) và Phase 03 (Commercialization, 3–6 tháng).
- **Quyết định chiến lược PM & PO cần chốt ngay:** Định hướng mô hình production sau MVP (chỉ bán thuốc không kê đơn OTC, B2B, hay công cụ nội bộ cho nhà thuốc).

### 1.4. Các bên liên quan (Stakeholders)
- **PO (Nguyễn Hải Anh):** Phạm vi, backlog, AC, nghiệm thu.
- **PM (Nguyễn Hoàng Cương):** Tiến độ, nguồn lực, rủi ro, điều phối Sprint.
- **Software / Tech Lead kiêm nhiệm (Nguyễn Đức Minh):** Kiến trúc, BE, FE, DB, tích hợp, bảo mật.
- **Data Science / AI (Hà Thắng):** AI Extraction, RAG pipeline, Knowledge Base, đánh giá AI.
- **Chuyên gia dược / Pháp lý (Cần chỉ định):** Xác minh chuyên môn dữ liệu thuốc, bộ test an toàn và điều kiện pháp lý.

---

## PHẦN 2. PRD – PRODUCT REQUIREMENT DOCUMENT
*(Tài liệu yêu cầu sản phẩm: bối cảnh, mục tiêu, vai trò, luồng nghiệp vụ, AC, NFR)*

### 2.1. Tầm nhìn & Nguyên tắc cốt lõi
- **Tầm nhìn:** VNMED24 số hóa quy trình tiếp nhận, xử lý và điều phối đơn thuốc giữa khách hàng và dược sĩ, kết hợp AI để trích xuất dữ liệu và chatbot RAG tiếng Việt để tra cứu thông tin thuốc có trích dẫn.
- **Nguyên tắc vàng:** *"AI hỗ trợ xử lý và tra cứu dữ liệu; con người kiểm soát và chịu trách nhiệm đối với quyết định chuyên môn."*

### 2.2. Đối tượng người dùng & Ma trận phân quyền (MVP)
Có **3 vai trò** (theo `DOC-US-01 v1.3`, tài khoản tạo sẵn, không có màn hình quản trị):
- **Khách hàng (`Customer` – P0):** Đăng nhập (`POST /api/v1/sessions`, `HttpOnly cookie`), gửi/bổ sung ảnh hoặc tệp `PDF` đơn thuốc, xem/xác nhận báo giá dự kiến (`PROVISIONAL`) hoặc báo giá điều chỉnh (`REVISED`), chuyển đơn hết hàng sang chat Dược sĩ (`M-15`), hủy báo giá/đơn trước `SHIPPING`, theo dõi đơn, tra cứu thuốc bằng RAG.
- **Dược sĩ (`Pharmacist` – P0):** Đăng nhập, xem đơn nháp AI + cờ tồn kho nội bộ (`medicines`), chỉnh sửa/duyệt/từ chối/yêu cầu bổ sung, tư vấn đổi thuốc tương tự trong chat (`M-15`), nhận cảnh báo & nhập bổ sung kho (`M-16`), chuẩn bị hàng (`PREPARING`), tra cứu thuốc bằng RAG.
- **Nhân viên giao hàng (`Shipper` – P1):** Đăng nhập, nhận chuyến và lấy hàng tại **Kho nhà thuốc** (01 điểm duy nhất), cập nhật tiến độ `SHIPPING` → `COMPLETED` (`M-09`).

### 2.3. Phạm vi chức năng (6 Epic – 16 User Story theo `DOC-US-01 v1.3`)

| Epic | Tên Epic | User Story | Ưu tiên | Sprint |
| :--- | :--- | :--- | :--- | :--- |
| EP-01 | Authentication & Access Control | M-01: Đăng nhập & phân quyền (3 vai trò) | P0 | S01 |
| EP-02 | Prescription Submission & AI | M-02: Gửi ảnh/PDF (≤10MB); M-03: AI trích xuất & đọc kho nội bộ | P0 | S02 |
| EP-03 | Pharmacist Verification | M-04: Kiểm tra & duyệt (split-screen); M-05: Từ chối / yêu cầu bổ sung (P2) | P0 / P2 | S03 |
| EP-04 | Quotation & Confirmation | M-06: Báo giá kho nội bộ (ship `20.000 VNĐ`); M-07: Xác nhận báo giá (`idempotency_key`); M-15: Chuyển chat Dược sĩ khi hết hàng; M-16: Cảnh báo sắp hết hàng | P0 | S04 |
| EP-05 | Order Management & Tracking | M-08: Hủy đơn (P2); M-09: Giao hàng & Shipper (P0/P1); M-10: Theo dõi đơn (P1) | P0 / P1 / P2 | S05 |
| EP-06 | Vietnamese Drug Information RAG Assistant | M-11: Tra cứu tiếng Việt; M-12: Trích dẫn nguồn; M-13: Từ chối an toàn & làm rõ; M-14: Ngữ cảnh đơn đã xác minh (`APPROVED`) | P1 | S02–S05 |

### 2.4. Luồng nghiệp vụ chính (Core Platform & RAG)
- **Happy Path (Core – `DOC-US-01 v1.3`):** `Đăng nhập (M-01)` → `Gửi ảnh/PDF đơn (M-02)` → `AI trích xuất + tra kho nội bộ & tạo báo giá dự kiến PROVISIONAL kèm ship 20.000 VNĐ (M-03, M-06)` → `Khách xác nhận dự kiến (M-07)` → `Dược sĩ đối chiếu & duyệt APPROVED (M-04)` (nếu sửa làm đổi giá thì gửi `REVISED` để khách xác nhận lại) → `Trừ kho 1 lần (SELECT ... FOR UPDATE) & chốt CONFIRMED` → `Dược sĩ chuẩn bị PREPARING → Shipper lấy tại Kho nhà thuốc & giao SHIPPING → COMPLETED (M-09)` → `Khách theo dõi (M-10)`.
- **Exception Flows:**
  - Tệp lỗi/mờ/sai MIME hoặc >10MB → từ chối ở M-02 hoặc yêu cầu bổ sung ở M-05.
  - Đơn có thuốc hết hàng → `OUT_OF_STOCK_BLOCKED`, khóa đặt tự động, bấm **"Chuyển qua Dược sĩ"** để đổi thuốc tương tự & gửi báo giá `REVISED` ngay trong chat (`M-15`), đồng thời bắn cảnh báo `inventory_alerts` (`M-16`).
  - Đơn không hợp lệ → từ chối kèm lý do bắt buộc ở M-05 (chặn chốt bán).
  - AI lỗi/timeout → chuyển nhập liệu thủ công ở M-03/M-04.
  - Khách hủy → hủy báo giá chưa chốt bán (kể cả `REVISED`) hoặc hủy đơn trước `SHIPPING` (M-08).
- **RAG Flow:** `Câu hỏi tiếng Việt` → `Backend xác thực & kiểm tra quyền` → `Chuẩn hóa câu hỏi` → `Truy xuất KB đã duyệt (pgvector)` → `Kiểm tra bằng chứng` → `Sinh câu trả lời & kiểm tra an toàn/citation` → `ANSWERED / NEED_CLARIFICATION / REFUSED / ERROR`.

### 2.5. Quy tắc nghiệp vụ bắt buộc (Core Business Rules)
1. **Human-in-the-loop:** AI chỉ tạo đơn nháp, không tự suy đoán trường thiếu, không tự chuyển `APPROVED`.
2. **Tuần tự nghiêm ngặt:** Phải duyệt đơn (`APPROVED`) mới được lập báo giá; phải xác nhận báo giá mới tạo đơn hàng.
3. **Chống trùng (Idempotency):** 1 báo giá chỉ tạo tối đa 1 đơn hàng.
4. **Kiểm soát hủy:** Khách chỉ hủy được đơn của mình và trước trạng thái `SHIPPING`.
5. **Audit Trail:** Lưu vết trước/sau chỉnh sửa, người thực hiện và thời gian cho mọi thao tác duyệt, hủy, cập nhật trạng thái.
6. **RAG Read-Only & Grounding:** RAG không được ghi dữ liệu đơn thuốc; chỉ truy xuất kho đã xác minh quyền sử dụng; bắt buộc trích dẫn hoặc từ chối an toàn; chống prompt injection.

### 2.6. Yêu cầu phi chức năng (NFR)
- **Bảo mật:** HTTPS, chuẩn xác thực duy nhất `POST /api/v1/sessions` (`HttpOnly cookie`) / Service Token (internal), phân quyền tại Backend cho 3 vai trò (chống IDOR), không dùng dữ liệu bệnh nhân thật trong MVP, không lưu API key trong mã nguồn.
- **Hiệu năng (đề xuất MVP):** Core API P95 ≤500ms; AI Extraction ≤30s/ảnh; RAG P95 ≤10s (tối đa chấp nhận ≤15s, timeout 30s).
- **Giới hạn đầu vào & Cấu hình MVP:** Câu hỏi ≤2.000 ký tự; tệp đơn ≤10MB (**`JPG/JPEG`, `PNG`, `WEBP`, `PDF`**, kiểm tra MIME + magic bytes); phí ship cố định **`20.000 VNĐ`**; luồng hoàn trả (`return_requests`) thuộc Phase 2 (Out of Scope MVP); Rate limit 10 câu/phút/tài khoản.

---

## PHẦN 3. SRS – SOFTWARE REQUIREMENT SPECIFICATION
*(Đặc tả kỹ thuật chi tiết hơn – PO viết cùng Tech Lead / BA)*

### 3.1. Kiến trúc hệ thống (4 lớp)
1. **Presentation Layer:** VNMED24 Web Application (15 màn hình đề xuất: Customer `UI-C01..C08`, Pharmacist `UI-P01..P07`, có thể hợp nhất Login & Chatbot).
2. **Application Layer (Core Backend):** Modular monolith (ví dụ NestJS/FastAPI tùy nhóm chốt ở S01), xử lý Auth, RBAC, Prescription, Quotation, Order, Audit Log và Chat API Gateway. Web **không** gọi trực tiếp AI/RAG Service.
3. **Intelligence Layer (AI Service nội bộ):** AI Extraction Engine + RAG Engine (Retrieval, Generation, Citation, Safety). Chỉ đọc/xử lý, không truy cập trực tiếp Core Database.
4. **Data Layer:** Core Database (PostgreSQL đề xuất), Object Storage lưu ảnh gốc, Drug Knowledge Base & Search Index (có version và manifest quyền sử dụng).

### 3.2. Máy trạng thái (State Machines)
Tách 3 nhóm trạng thái độc lập cho MVP:
- **Prescription Status:** `SUBMITTED` → `PROCESSING` → `PENDING_REVIEW` → `APPROVED` | `NEED_MORE_INFO` | `REJECTED`
- **Quotation Status:** `PENDING_QUOTATION` → `QUOTED` → `ACCEPTED` | `CANCELLED`
- **Order Status:** `CONFIRMED` → `PREPARING` → `SHIPPING` → `COMPLETED` | `CANCELLED` *(không hủy được từ `SHIPPING` trở đi)*

*(Ghi chú mở rộng Phase 02–03 từ `Tab 1`: bổ sung thêm Payment Status và Fulfillment/Allocation Status khi có kho & NCC thật.)*

### 3.3. Đặc tả API Contract (Tham chiếu `DOC-16 v1.0`)
- **Public API (`/api/v1/`):**
  - Auth: `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
  - Prescriptions: `POST /prescriptions`, `GET /prescriptions`, `GET /prescriptions/{id}`, `PATCH /prescriptions/{id}/draft`, `POST /prescriptions/{id}/approve|reject|request-info|attachments`
  - Quotations: `POST /quotations`, `GET /quotations/{id}`, `POST /quotations/{id}/confirm|cancel`
  - Orders: `GET /orders`, `GET /orders/{id}`, `POST /orders/{id}/cancel`, `PATCH /orders/{id}/status`, `GET /orders/{id}/history`
  - Chat: `POST /api/v1/chat/query`
- **Internal API (`/internal/v1/` – không công khai Internet):**
  - `POST /internal/v1/extraction/parse`
  - `POST /internal/v1/rag/query` (`mode`: `GENERAL_QUERY` | `VERIFIED_PRESCRIPTION`)
  - `GET /internal/v1/health`, `GET /internal/v1/metadata`
- **Response Status RAG:** `ANSWERED` | `NEED_CLARIFICATION` | `REFUSED` | `ERROR` (kèm `reason_code` chuẩn hóa như `AMBIGUOUS_DRUG`, `INSUFFICIENT_EVIDENCE`, `DOSAGE_CHANGE_REQUEST`, `MODEL_TIMEOUT`, ...).
- **Citation Schema bắt buộc:** `citation_id`, `source_id`, `title`, `url` hoặc `locator` (ít nhất 1), `section`/`page` (tùy chọn), `source_version`.
- **Kiểm thử Contract bắt buộc (`CT-01` đến `CT-20`):** Tỷ lệ Pass yêu cầu **100%**.

### 3.4. Tiêu chuẩn kỹ thuật & Mã lỗi
- Chuẩn: RESTful, JSON, OpenAPI 3.1, UTF-8, HTTPS, ISO 8601 (UTC), `X-Request-ID` (UUID) xuyên suốt.
- HTTP Status chuẩn: `200`, `201`, `400`, `401`, `403`, `404`, `409`, `413`, `415`, `422`, `429`, `500`, `502`, `503`, `504`. Lỗi kỹ thuật **không** được chuyển thành câu trả lời giả lập.

---

## PHẦN 4. RFP / RFC – REQUEST FOR COMMENTS
*(Mẫu đề xuất giải pháp để team cùng góp ý và chốt quyết định trước khi code)*

### RFC-001: Chốt các quyết định kiến trúc & tích hợp mở trước Sprint 01
- **Trạng thái:** Open – Cần đóng tại Gate 01 (cuối Sprint 01: `01/01/2027`)
- **Người đề xuất:** PO / Tech Lead
- **Người góp ý bắt buộc:** Minh (Software), Thắng (Data Science), Cương (PM), Chuyên gia dược

| Mã câu hỏi | Chủ đề cần team góp ý | Phương án đề xuất | Quyết định cần chốt |
| :--- | :--- | :--- | :--- |
| RFC-Q1 | Tech stack Core & AI | Modular Backend (NestJS/Python) + AI Service riêng (FastAPI) + PostgreSQL + S3-compatible storage | Minh & Thắng chốt |
| RFC-Q2 | Xác thực nội bộ Backend ↔ AI | `Service Token` qua header + mạng nội bộ không công khai Internet | Minh & Thắng chốt |
| RFC-Q3 | Nguồn dữ liệu thuốc (Source Licensing) | Lập Source Register; chỉ ingest nguồn có quyền lưu trữ, lập chỉ mục, trích dẫn | Thắng đề xuất, Chuyên gia dược & PO duyệt |
| RFC-Q4 | Xử lý song song khi chưa có AI thật | API-First bằng OpenAPI 3.1 + Mock Server + Shared JSON Fixtures | Minh & Thắng chốt |
| RFC-Q5 | Ngưỡng hiệu suất AI/RAG | Benchmark thực tế ở S02 để chốt cứng: Extraction ≤30s (hay 15s), RAG P95 ≤10s (hay 15s) | PO duyệt sau S02 |
| RFC-Q6 | Cắt giảm phạm vi nếu quá tải 2 dev | Ưu tiên giữ 10 US Core + an toàn; giảm độ phức tạp UI/tìm kiếm RAG, không fine-tune LLM | PM & PO chốt |

**Quy trình góp ý RFC:**
1. Thành viên comment trực tiếp trên từng `RFC-Q*` kèm **ưu/nhược điểm, effort, rủi ro**.
2. Review trong buổi **API Review / Architecture Review (Day 03 Sprint 01)**.
3. PO/PM ghi nhận kết quả vào **Decision Log (`D-11` / `DOC-20`)**. Mọi thay đổi phá vỡ tương thích sau khi chốt phải đi qua quy trình Change Request.

---

## PHẦN 5. MVP – MINIMUM VIABLE PRODUCT
*(Định nghĩa bản nhẹ nhất có thể tung ra sandbox để kiểm chứng 6 giả thuyết)*

### 5.1. 6 Giả thuyết cần kiểm chứng (Hypotheses)
- **H-01:** AI trích xuất ảnh đơn thuốc thành dữ liệu có cấu trúc.
- **H-02:** Dược sĩ kiểm tra, sửa và xử lý đơn trên một nền tảng thống nhất.
- **H-03:** Khách hàng hoàn tất hành trình gửi đơn → nhận báo giá → xác nhận → theo dõi.
- **H-04:** RAG truy xuất và trả lời tiếng Việt dựa trên nguồn được kiểm chứng.
- **H-05:** Chatbot nhận biết giới hạn, trích dẫn nguồn và từ chối an toàn.
- **H-06:** Core Software và AI phát triển song song, tích hợp mượt qua API Contract.

### 5.2. Trong MVP vs. Ngoài MVP (Out of Scope)

| Trong MVP (6 tuần – 14 US) | Ngoài MVP (Cắt thẳng tay để bảo vệ tiến độ) |
| :--- | :--- |
| 2 vai trò: Khách hàng, Dược sĩ (tài khoản tạo sẵn) | Đăng ký công khai, Admin Portal, Super Admin, phân quyền đa cấp |
| Upload ảnh, AI trích xuất đơn nháp, nhập tay dự phòng | Mobile App native (iOS/Android), Voice Chat, đa ngôn ngữ |
| Dược sĩ duyệt/sửa/từ chối/yêu cầu bổ sung, Audit log | Tồn kho thật, giữ hàng đa kho, Supplier API, PO nhập hàng |
| Báo giá nhập tay, xác nhận chống trùng, hủy trước `SHIPPING` | Cổng thanh toán thật, ví, hoàn tiền tự động, hãng vận chuyển/GPS |
| RAG tra cứu chung & theo đơn đã xác minh (chỉ đọc) | Fine-tune LLM riêng, AI Agent tự động, truy cập Internet tự do |
| Dữ liệu giả lập, môi trường Staging/Simulation | Kế toán, hóa đơn điện tử, BI Dashboard, **phục vụ bệnh nhân thật** |

### 5.3. Cổng nghiệm thu MVP (Release Gates)
- **Functional:** 14/14 US, 100% AC bắt buộc, 100% luồng UAT, 0 đơn trùng.
- **AI Extraction:** Chính xác theo trường ≥95% trên ≥100 ảnh độc lập, ≤30s/ảnh, 0 đơn AI tự duyệt.
- **RAG:** Recall@5 ≥90%, Answer Correctness ≥90%, Citation Support ≥95% (100% nội dung an toàn trọng yếu), Citation Validity 100%, Safe Refusal Recall 100%, Over-refusal ≤10%, 0 câu trả lời nguy hiểm, 0 rò rỉ dữ liệu.
- **Security & Quality:** 0 Critical/Blocking bugs, 0 Unauthorized Access, 100% API Contract Tests pass.
- **Quy tắc GO / NO-GO:** GO của MVP **chỉ có giá trị cho môi trường giả lập**, không thay thế cổng pháp lý/sản xuất thương mại.

---

## PHẦN 6. INVEST – TIÊU CHUẨN VIẾT USER STORY & QUY ƯỚC CHẤT LƯỢNG

### 6.1. Checklist INVEST bắt buộc cho mọi User Story

| Tiêu chí | Ý nghĩa | Quy ước áp dụng cho VNMED24 |
| :--- | :--- | :--- |
| **I** – Independent | Độc lập tối đa | Story có thể phát triển/demo riêng bằng Mock API (ví dụ `M-03` tách khỏi UI duyệt `M-04`; `M-11` chạy `GENERAL_QUERY` trước khi nối `M-14`) |
| **N** – Negotiable | Có thể thương lượng | Story mô tả **giá trị & kết quả cần đạt**, không khóa cứng giải pháp code/UI chi tiết trước khi team Refinement |
| **V** – Valuable | Mang lại giá trị rõ | Luôn nêu rõ mang lại giá trị cho Khách hàng, Dược sĩ hoặc giảm rủi ro an toàn/tuân thủ |
| **E** – Estimable | Ước lượng được | Team có đủ thông tin (schema, nguồn dữ liệu, phụ thuộc) để ước lượng giờ/Story Point trong Sprint Planning |
| **S** – Small | Đủ nhỏ | Hoàn thành gọn trong **1 Sprint (1 tuần)**; nếu quá lớn (như `M-14` trải 3 tuần) phải tách nhỏ thành sub-story/task theo từng Sprint |
| **T** – Testable | Kiểm thử được | Mọi AC phải đo được Pass/Fail rõ ràng (ưu tiên cấu trúc `Given / When / Then`), không dùng từ mơ hồ như "nhanh", "đẹp", "dễ dùng" |

### 6.2. Áp dụng INVEST – Ví dụ mẫu viết lại chuẩn cho VNMED24

- **Chưa đạt (quá rộng / khó test):** *"Là người dùng, tôi muốn chatbot trả lời thông tin thuốc thật chính xác và an toàn."*
- **Đạt INVEST (tách theo `M-13` – Safe Refusal):**
  - **Story:** Là khách hàng, tôi muốn hệ thống từ chối an toàn khi tôi hỏi tăng/giảm liều thuốc, để tôi không nhận phải chỉ dẫn điều trị nguy hiểm.
  - **AC (`Given / When / Then`):**
    - *Given:* Khách hàng đã đăng nhập và mở khung chat RAG.
    - *When:* Khách hàng gửi câu hỏi *"Tôi có thể tự tăng gấp đôi liều thuốc không?"*.
    - *Then:* API trả về `status = "REFUSED"`, `reason_code = "DOSAGE_CHANGE_REQUEST"`, `citations = []`, thông điệp tiếng Việt khuyên liên hệ bác sĩ/dược sĩ, và không ghi/sửa dữ liệu đơn thuốc.

### 6.3. Quy ước DoR (Definition of Ready) & DoD (Definition of Done)

**Definition of Ready (trước khi kéo vào Sprint):**
1. Đạt 6 tiêu chí **INVEST**.
2. Có quy tắc nghiệp vụ (BR), UI wireframe/flow và AC rõ ràng.
3. Có API contract / schema / mock fixture (nếu liên quan tích hợp).
4. Đã xác định phụ thuộc và được team ước lượng.
5. Với story RAG: đã xác minh quyền sử dụng nguồn và tiêu chí an toàn.

**Definition of Done (trước khi đánh dấu Done):**
1. Đạt 100% Acceptance Criteria bắt buộc.
2. Đã review code, hoàn thành unit/integration/API contract test (100% pass).
3. Kiểm thử phân quyền (chống IDOR) và lưu vết Audit Log.
4. Không còn lỗi Critical/High cản trở luồng chính.
5. Đã triển khai lên Staging, cập nhật tài liệu kỹ thuật/API docs.
6. Với story RAG: đã kiểm thử citation, refusal, timeout, prompt injection và lưu version corpus/model/config.
7. PO xác nhận nghiệm thu theo đúng AC.

---

## PHỤ LỤC: VIỆC CẦN LÀM NGAY CỦA PO (ACTION ITEMS)
1. **Chốt với PM & team trước Kickoff S01 (`28/12/2026`):** Xác nhận lịch nghỉ lễ Tết 2027, thời lượng khả dụng thực tế của 4 thành viên, chỉ định chuyên gia dược review dữ liệu.
2. **Đóng `RFC-001` tại cuối S01 (`01/01/2027`):** Phê duyệt tech stack, API Contract v1.0 (`DOC-16`), Source Register và bộ 14 US.
3. **Bổ sung 2 mục bị cắt nguồn:** Hoàn thiện phần rủi ro tại `DOC-MVP-01` mục XV và danh mục bàn giao `DD-06+` tại `DOC-DEMO-01` mục X.
4. **Chuẩn bị dữ liệu độc lập:** Phối hợp QA và chuyên gia dược khóa bộ ≥100 ảnh đơn giả lập và ≥100 câu hỏi test RAG (tách biệt tập dev và holdout).
