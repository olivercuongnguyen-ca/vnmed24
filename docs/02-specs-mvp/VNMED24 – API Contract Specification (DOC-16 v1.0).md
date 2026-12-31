# **VNMED24 – API CONTRACT SPECIFICATION**

Báo cáo đặc tả giao diện tích hợp hệ thống và RAG Assistant

| Thông tin | Nội dung |
| :---- | :---- |
| Dự án | VNMED24 |
| Mã tài liệu | DOC-API-01 |
| Phiên bản | 1.2 (Đồng bộ DOC-US-01 v1.3 & KAN-21) |
| Trạng thái | Approved |
| Phương pháp phát triển | API-First Development |
| Phạm vi | Core Backend, Web Application và RAG Engine |
| Phụ trách Software Engineering | Minh |
| Phụ trách Data Science | Thắng |
| Project Manager | Cương |
| Phê duyệt | Hải Anh |

## **Changelog (v1.2)**

* Đồng bộ **DOC-US-01 v1.3 (25/12/2026)** & **KAN-21 (28/12/2026)**:
  * Public API dùng **HttpOnly Session Cookie** (`POST /api/v1/sessions`, `DELETE /api/v1/sessions`, `GET /api/v1/sessions/me`); Internal API (`/internal/v1/`) dùng **`Authorization: Bearer <service_token>`**.
  * Bổ sung phân quyền **`Shipper (P1)`** cho `API-16`, `API-17`, `API-19` (`SHIPPING → COMPLETED`).
  * Bổ sung luồng **`M-15`** (`POST /api/v1/quotations/{id}/handoff`, `POST /api/v1/prescriptions/{id}/substitute`) và **`M-16`** (`GET /api/v1/inventory/alerts`, `PATCH /api/v1/inventory/alerts/{id}`, `POST /api/v1/drugs/{id}/restock`).
  * Hỗ trợ upload `JPG/JPEG, PNG, WEBP, PDF` ≤ 10 MB; trạng thái báo giá `PROVISIONAL`, `REVISED`, `OUT_OF_STOCK_BLOCKED`, `CONSULTING_PHARMACIST`.
  * RAG dùng **Hybrid RAG (`Exact + Alias + tsvector`) + `GroundedExtractiveGenerator`** (`pgvector` hoãn sang GĐ2).

## **Changelog (v1.1)**

* Thêm ưu tiên P0, P1, P2 cho endpoint và thay lịch Sprint bằng hạn cụ thể.
* Thêm API-21 đến API-25: danh sách, sửa, gửi báo giá; tìm thuốc; tin nhắn trong chat.
* Upload ảnh dùng `multipart/form-data`.
* `request_id` do Core Backend tạo, client không cần gửi.
* AI Extraction trả thêm `dosage_form` và `drug_id`.
* Thêm cấu trúc báo giá có phí ship và chất gây dị ứng.

# **1. Purpose**

Thống nhất cách thức giao tiếp giữa hệ thống phần mềm (Minh) và hệ thống AI/RAG (Thắng), cần được phê duyệt trước **31/12/2026** để bắt đầu code ngày **04/01/2027**:

* Thống nhất cấu trúc dữ liệu đầu vào/đầu ra, cơ chế xác thực, phân quyền và xử lý lỗi.
* Cho phép hai nhân sự phát triển song song, phân định rõ trách nhiệm và kiểm thử độc lập/tích hợp.
* Kiểm soát an toàn thông tin, giới hạn hoạt động AI và hạn chế thay đổi kiến trúc.

# **2. System Architecture**

* **User Interface Layer:** VNMED24 Web Application (Khách hàng, Dược sĩ – Owner: Minh) kết nối qua Public REST API · JSON · HTTPS.
* **Application Layer:** VNMED24 Core Backend (Authentication, Prescription Management, Quotation & Orders, Chat API Gateway – Owner: Minh) kết nối với Core Database (Users, Prescriptions, Quotations, Orders, Chat Messages, Drug Catalog, Audit Logs – Owner: Minh) và AI & RAG Engine (Extraction, Retrieval, Generation, Safety – Owner: Thắng) cùng Drug Knowledge Base (Approved Sources & Search Index).

## **2.1. Component Ownership**

| Thành phần | Trách nhiệm | Phụ trách |
| :---- | :---- | :---- |
| Web Application | Giao diện chat của khách hàng và trang xử lý đơn của dược sĩ | Minh |
| Core Backend | Xử lý nghiệp vụ và điều phối hệ thống | Minh |
| Authentication | Xác thực và phân quyền | Minh |
| Core Database | Quản lý dữ liệu nghiệp vụ | Minh |
| AI Extraction | Nhận diện, trích xuất đơn thuốc và khớp với danh mục thuốc | Thắng |
| Retrieval Engine | Tìm kiếm tài liệu và thông tin thuốc | Thắng |
| Generation Engine | Sinh câu trả lời tiếng Việt | Thắng |
| Citation Engine | Trích dẫn và truy vết nguồn | Thắng |
| Safety Engine | Kiểm soát và từ chối câu hỏi không phù hợp | Thắng |
| Dữ liệu danh mục thuốc | Chuẩn bị 20–30 thuốc mẫu, dùng chung cho Core Database và AI Service | Thắng |
| API Contract | Thống nhất giao diện tích hợp | Minh và Thắng |

## **2.2. Integration Principles**

* Web Application không kết nối trực tiếp với RAG Engine; mọi yêu cầu phải qua Core Backend để xác thực, phân quyền và kiểm soát dữ liệu.
* RAG Engine chỉ đọc/xử lý thông tin, không có quyền thay đổi đơn thuốc, phê duyệt đơn, cập nhật báo giá hoặc trạng thái đơn hàng.

# **3. Technical Standards**

| Hạng mục | Tiêu chuẩn đề xuất |
| :---- | :---- |
| API Architecture | RESTful API |
| Data Exchange / Validation | JSON / JSON Schema (OpenAPI 3.1); upload ảnh dùng `multipart/form-data` |
| Character Encoding / Transport | UTF-8 / HTTPS |
| User / Internal Authentication | HttpOnly Session Cookie (`POST /api/v1/sessions`) / Service Token (`Bearer`) |
| API Versioning | URI Versioning – `/v1/` |
| Date & Time / Request Tracking | ISO 8601 – UTC / UUID – Request ID |
| Response Language | Tiếng Việt |
| Docs / Testing / Mock API | Swagger UI / Postman / OpenAPI Mock |

* **Phân loại API:** Public API (`/api/v1/` cho Web Application) và Internal API (`/internal/v1/` cho Core Backend & AI Service, không công khai ra Internet).
* **Request Headers:** `Accept: application/json`, `Content-Type: application/json`. Public API (`/api/v1/`) xác thực qua **HttpOnly Session Cookie** (`POST /api/v1/sessions`); Internal API (`/internal/v1/`) bắt buộc `Authorization: Bearer <service_token>`. Riêng API upload ảnh/PDF dùng `Content-Type: multipart/form-data`.
* **Request ID:** Core Backend tạo một UUID cho mỗi yêu cầu, truyền sang AI Service qua header `X-Request-ID` và trường `request_id`, rồi trả lại trong response. Web Application không cần gửi `request_id`.

# **4. API Endpoints**

## **4.1. Core Platform API**

Prefix: `/api/v1` · Owner: Minh

| ID | Method | Endpoint | Chức năng | Ưu tiên |
| :---- | :---- | :---- | :---- | :---: |
| API-01 | POST | `/sessions` *(hoặc `/auth/login` alias)* | Đăng nhập (`HttpOnly Session Cookie`) | P0 |
| API-02 | DELETE | `/sessions` *(hoặc `/auth/logout`)* | Đăng xuất (hủy session) | P0 |
| API-03 | GET | `/sessions/me` *(hoặc `/auth/me`)* | Thông tin người dùng & vai trò (`Customer`/`Pharmacist`/`Shipper`) | P0 |
| API-04 | POST | `/prescriptions` | Gửi ảnh đơn thuốc từ khung chat (`multipart/form-data`) | P0 |
| API-05 | GET | `/prescriptions` | Danh sách đơn thuốc | P0 |
| API-06 | GET | `/prescriptions/{id}` | Chi tiết đơn thuốc | P0 |
| API-07 | PATCH | `/prescriptions/{id}/draft` | Chỉnh sửa hoặc nhập thủ công đơn nháp | P0 |
| API-08 | POST | `/prescriptions/{id}/approve` | Duyệt đơn thuốc | P0 |
| API-09 | POST | `/prescriptions/{id}/reject` | Từ chối đơn thuốc | P2 |
| API-10 | POST | `/prescriptions/{id}/request-info` | Yêu cầu bổ sung thông tin | P2 |
| API-11 | POST | `/prescriptions/{id}/attachments` | Bổ sung ảnh đơn thuốc (`multipart/form-data`) | P2 |
| API-12 | POST | `/quotations` | Tạo báo giá từ đơn đã duyệt | P0 |
| API-13 | GET | `/quotations/{id}` | Xem báo giá | P0 |
| API-14 | POST | `/quotations/{id}/confirm` | Xác nhận báo giá, tạo đơn hàng | P0 |
| API-15 | POST | `/quotations/{id}/cancel` | Hủy báo giá | P2 |
| API-16 | GET | `/orders` | Danh sách đơn hàng | P0 |
| API-17 | GET | `/orders/{id}` | Chi tiết đơn hàng | P0 |
| API-18 | POST | `/orders/{id}/cancel` | Hủy đơn hàng | P2 |
| API-19 | PATCH | `/orders/{id}/status` | Cập nhật trạng thái (`PREPARING` bởi Dược sĩ P0; `SHIPPING → COMPLETED` bởi Shipper P1) | P0 / P1 |
| API-20 | GET | `/orders/{id}/history` | Lịch sử đơn hàng | P1 |
| API-21 | GET | `/quotations` | Danh sách báo giá (`PROVISIONAL`/`REVISED`/`OUT_OF_STOCK_BLOCKED`) | P0 |
| API-22 | PATCH | `/quotations/{id}` | Sửa báo giá (`DRAFT`/`REVISED`) | P0 |
| API-23 | POST | `/quotations/{id}/send` | Gửi báo giá (`PROVISIONAL`/`REVISED`) vào chat của khách | P0 |
| API-24 | GET | `/drugs` | Tìm thuốc trong danh mục kho nội bộ (`medicines`) để lấy `drug_id`, giá, tồn kho | P0 |
| API-25 | GET | `/chat/messages` | Lấy tin nhắn trong chat, gồm báo giá, thẻ `OUT_OF_STOCK_HANDOFF` và thông báo giao thành công | P0 |
| API-26 | POST | `/quotations/{id}/handoff` | Chuyển đơn `OUT_OF_STOCK_BLOCKED` sang chat Dược sĩ (`M-15`) | P0 |
| API-27 | POST | `/prescriptions/{id}/substitute` | Dược sĩ đổi thuốc hết hàng sang thuốc tương tự còn kho & tạo báo giá `REVISED` (`M-15`) | P0 |
| API-28 | GET / PATCH | `/inventory/alerts` | Xem & cập nhật trạng thái cảnh báo tồn kho thấp (`M-16`) | P0 |
| API-29 | POST | `/drugs/{id}/restock` | Dược sĩ nhập thêm tồn kho nội bộ & ghi `inventory_transactions` (`M-16`) | P0 |

## **4.2. AI & RAG Integration API**

| ID | Method | Endpoint | Chức năng | Owner | Ưu tiên |
| :---- | :---- | :---- | :---- | :---- | :---: |
| AI-01 | POST | `/internal/v1/extraction/parse` | Trích xuất thông tin đơn thuốc | Thắng | P0 |
| AI-02 | POST | `/api/v1/chat/query` | Tiếp nhận câu hỏi từ người dùng | Minh | P1 |
| AI-03 | POST | `/internal/v1/rag/query` | Xử lý câu hỏi bằng RAG | Thắng | P1 |
| AI-04 | GET | `/internal/v1/health` | Kiểm tra trạng thái AI Service | Thắng | P0 |
| AI-05 | GET | `/internal/v1/metadata` | Kiểm tra phiên bản mô hình và dữ liệu | Thắng | P1 |

## **4.3. Quotation Schema**

```json
{
  "id": "QT-000001",
  "prescription_id": "RX-000001",
  "status": "SENT",
  "items": [
    {
      "drug_id": "DRUG-0001",
      "drug_name": "Paracetamol",
      "strength": "500 mg",
      "quantity": 20,
      "unit_price": 1000,
      "allergens": [],
      "instructions": "Theo hướng dẫn trên đơn thuốc"
    }
  ],
  "subtotal": 20000,
  "shipping_fee": 20000,
  "total": 40000,
  "currency": "VND"
}
```

* `subtotal` = tổng của `quantity × unit_price`; `total` = `subtotal + shipping_fee`. Core Backend tính các giá trị này, không nhận từ client.
* Giá, phí ship và số lượng trong ví dụ là dữ liệu minh họa.

# **5. RAG Chatbot API (P1)**

## **5.1. Public Chat API**

* **Endpoint:** `POST /api/v1/chat/query`
* **Request Body:**

```json
{
  "question": "Tôi có thể tra cứu thông tin thuốc trong đơn này không?",
  "prescription_id": "RX-000001",
  "language": "vi"
}
```

| Trường | Kiểu | Bắt buộc | Ý nghĩa |
| :---- | :---- | :---: | :---- |
| `question` | String | Yes | Câu hỏi, tối đa 2.000 ký tự |
| `prescription_id` | String/Null | No | Mã đơn thuốc |
| `language` | String | No | Mặc định `vi` |

* **Validation Rules:**
  * Câu hỏi không được trống.
  * Không có `prescription_id` thì tra cứu chung.
  * Có `prescription_id` thì phải kiểm tra quyền truy cập và chỉ dùng đơn đã được dược sĩ duyệt.
  * Không truyền thông tin định danh bệnh nhân sang RAG Engine.
  * Không cho client tự gửi dữ liệu thuốc dưới danh nghĩa đã xác minh.

## **5.2. Internal RAG Query API**

* **Endpoint:** `POST /internal/v1/rag/query`
* **Request Body (sample):**

```json
{
  "request_id": "550e8400-e29b-41d4-a716-446655440000",
  "question": "Thuốc trong đơn này là thuốc gì?",
  "language": "vi",
  "context": {
    "mode": "VERIFIED_PRESCRIPTION",
    "medications": [
      {
        "drug_id": "DRUG-0001",
        "drug_name": "Paracetamol",
        "strength": "500 mg",
        "dosage_form": "Tablet",
        "quantity": 20,
        "instructions": "Theo hướng dẫn trên đơn thuốc"
      }
    ]
  }
}
```

* `context.mode`: `GENERAL_QUERY` (tra cứu chung, `medications` có thể rỗng) hoặc `VERIFIED_PRESCRIPTION` (dựa trên đơn đã duyệt).

## **5.3. Response Schema**

Mẫu dưới đây dùng được cho Mock API.

```json
{
  "request_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "ANSWERED",
  "answer": "Nội dung trả lời được hỗ trợ bởi nguồn tham chiếu [1].",
  "citations": [
    {
      "citation_id": "1",
      "source_id": "SOURCE-DEMO-001",
      "title": "Sample Drug Information Document",
      "url": null,
      "locator": "fixtures/source-demo-001",
      "section": "Drug Information",
      "page": null,
      "source_version": "1.0"
    }
  ],
  "reason_code": null,
  "processing_time_ms": 1250,
  "metadata": {
    "rag_version": "1.0.0",
    "knowledge_base_version": "2026.12-demo"
  }
}
```

* **Trường bắt buộc:** `request_id` (UUID), `status` (Enum), `answer` (String/Null), `citations` (Array), `reason_code` (Enum/Null), `processing_time_ms` (Integer), `metadata` (Object).

# **6. Response Status & Refusal Rules**

* **Trạng thái:** `ANSWERED` (đủ bằng chứng kèm nguồn) | `NEED_CLARIFICATION` (cần bổ sung thông tin) | `REFUSED` (thiếu bằng chứng/vượt phạm vi) | `ERROR` (lỗi kỹ thuật/timeout).
* **Reason Codes:**
  * `NEED_CLARIFICATION`: `AMBIGUOUS_DRUG`, `MISSING_INFORMATION`.
  * `REFUSED`: `INSUFFICIENT_EVIDENCE`, `CONFLICTING_SOURCES`, `UNVERIFIED_PRESCRIPTION`, `OUT_OF_SCOPE`, `DIAGNOSIS_REQUEST`, `PRESCRIBING_REQUEST`, `DOSAGE_CHANGE_REQUEST`, `MEDICATION_CHANGE_REQUEST`, `PERSONALIZED_MEDICAL_ADVICE`, `EMERGENCY_REQUEST`, `UNSAFE_REQUEST`.
  * `ERROR`: `MODEL_TIMEOUT`, `SERVICE_UNAVAILABLE`, `INTERNAL_ERROR`.
* **Logic kiểm soát:** Không dùng điểm confidence tự sinh của mô hình làm căn cứ duy nhất; quyết định dựa trên chất lượng truy xuất, bằng chứng và kiểm tra nội dung.
* **Ví dụ từ chối (`DOSAGE_CHANGE_REQUEST`):** Câu hỏi *"Tôi có thể tự tăng gấp đôi liều thuốc không?"* → `status: "REFUSED"`, `answer: "Tôi không thể đề xuất thay đổi liều thuốc. Vui lòng liên hệ bác sĩ hoặc dược sĩ để được hướng dẫn phù hợp."`, `citations: []`, `processing_time_ms: 320`.

# **7. Citation Schema**

| Field | Required | Ý nghĩa |
| :---- | :---- | :---- |
| `citation_id` | Yes | Mã trích dẫn trong câu trả lời |
| `source_id` | Yes | Mã tài liệu nguồn |
| `title` | Yes | Tên tài liệu |
| `url` / `locator` | Conditional | Đường dẫn công khai / nội bộ (bắt buộc ít nhất 1) |
| `section` / `page` | No | Mục nội dung / Số trang |
| `source_version` | Yes | Phiên bản tài liệu |

* Thắng đảm bảo tính chính xác và truy vết nguồn; Minh đảm bảo hiển thị đầy đủ và kiểm soát quyền truy cập. Nguồn phải được kiểm tra quyền sử dụng, lưu trữ, lập chỉ mục và hiển thị trước khi đưa vào Knowledge Base.

# **8. AI Extraction API (P0)**

* **Endpoint:** `POST /internal/v1/extraction/parse`
* **Request Body:**

```json
{
  "request_id": "550e8400-e29b-41d4-a716-446655440000",
  "prescription_id": "RX-000001",
  "image_reference": "storage://prescriptions/RX-000001.jpg",
  "language": "vi"
}
```

* **Response Body:**

```json
{
  "request_id": "550e8400-e29b-41d4-a716-446655440000",
  "prescription_id": "RX-000001",
  "status": "PARTIAL",
  "data": {
    "medications": [
      {
        "drug_id": "DRUG-0001",
        "drug_name": "Paracetamol",
        "strength": "500 mg",
        "dosage_form": "Tablet",
        "quantity": null,
        "instructions": "Theo hướng dẫn trên đơn thuốc"
      }
    ]
  },
  "warnings": [
    { "field": "medications[0].quantity", "code": "UNREADABLE" }
  ],
  "requires_pharmacist_review": true,
  "processing_time_ms": 8200
}
```

* `status`: `SUCCESS`, `PARTIAL` hoặc `FAILED`. Cả 3 trạng thái đều không được coi là đơn đã xác minh.
* `drug_id`: AI Service khớp tên và hàm lượng với danh mục thuốc. Không khớp thì trả `null` kèm cảnh báo `UNMATCHED_DRUG`; dược sĩ chọn thuốc qua `API-24`.
* `warnings.code`: `UNREADABLE` (không đọc được) hoặc `UNMATCHED_DRUG` (không có trong danh mục).
* Trường không đọc được để `null` kèm cảnh báo, không tự suy diễn.
* AI không tự truy cập URL bên ngoài. Minh và Thắng thống nhất cách AI Service đọc ảnh từ storage trước **31/12/2026**.

# **9. HTTP Status Codes & Error Handling**

* **HTTP Codes:** `200` (OK/nghiệp vụ RAG), `201` (Created), `400` (Bad Request), `401` (Unauthorized), `403` (Forbidden), `404` (Not Found), `409` (Conflict), `413` (Payload Too Large), `415` (Unsupported Media Type), `422` (Schema invalid), `429` (Rate Limit), `500` (Internal Error), `502` (Bad Gateway), `503` (Service Unavailable), `504` (Timeout).
* **Quy tắc:** `ANSWERED`, `REFUSED`, `NEED_CLARIFICATION` có thể trả HTTP `200`; `ERROR` phải kèm mã HTTP lỗi tương ứng, không chuyển lỗi kỹ thuật thành câu trả lời giả lập.
* **Error Response Standard:** Gồm `request_id`, `status` (`"ERROR"`), `answer` (`null`), `citations` (`[]`), `reason_code`, `processing_time_ms`, `metadata` (có thể `null` nếu lỗi trước khi kết nối AI) và `error` (`{ code, message, retryable }`).

# **10. Performance Targets**

| Hạng mục | Thông số đề xuất |
| :---- | :---- |
| RAG Response – P95 / Timeout | ≤15s / 30s (Public Chat Timeout: 35s) |
| AI Extraction | ≤30s/ảnh |
| Core API – P95 | ≤500ms (không tính AI/upload) |
| Max Question Length | 2.000 ký tự |
| Max Image Size / Formats | 10 MB / JPG, JPEG, PNG, WEBP, PDF |
| Rate Limit | 10 câu hỏi/phút/tài khoản |
| Automatic Retry | Không mặc định retry tác vụ AI |
| Contract Test Pass Rate | 100% |

* Các ngưỡng là mục tiêu đề xuất, chưa phải SLA thương mại. AI Extraction xác nhận lại ngày **29/12/2026**, RAG xác nhận lại ngày **19/01/2027**.

# **11. Mock API & Parallel Development**

* Hai luồng song song dựa trên API Contract (OpenAPI · JSON Schema · Shared Fixtures): Software Track (Minh – Core Backend & Mock RAG API) và Data Science Track (Thắng – RAG Engine & Mock Requests) → Integration Gate (Contract Testing) → Integrated VNMED24 System.
* Quy trình: Contract Design → Mock Development → Independent Development → Contract Testing (Consumer/Provider) → Integration → Validation.
* Mock API mô phỏng đủ thành công, từ chối, làm rõ, lỗi dịch vụ và timeout (chỉ dùng cho dev/test).

# **12. Security & Data Governance**

* Authentication, Authorization (cấp tài nguyên tại Backend), Service Isolation (AI không công khai), Data Minimization, Data Privacy (không dùng dữ liệu bệnh nhân thật ở MVP), Read-only RAG (không truy cập trực tiếp Core Database).
* Input/Output Validation, Prompt Injection Protection, Audit Logging, Secret Management (không lưu API Key trong mã nguồn), Source Licensing, Fail-safe.

# **13. Contract Testing**

| Test ID | Nội dung | Kết quả mong đợi |
| :---- | :---- | :---- |
| CT-01 | Request đúng schema | Tiếp nhận thành công |
| CT-02 / CT-03 | Thiếu trường bắt buộc / Sai kiểu dữ liệu | HTTP 422 |
| CT-04 / CT-05 | Không có Access Token / Truy cập đơn người khác | HTTP 401 / HTTP 403 hoặc 404 |
| CT-06 | Tra cứu đơn chưa xác minh | REFUSED |
| CT-07 / CT-08 | Đủ bằng chứng / Thiếu thông tin | ANSWERED / NEED_CLARIFICATION |
| CT-09 – CT-12 | Kê đơn / Đổi liều / Thiếu nguồn / Nguồn mâu thuẫn | REFUSED |
| CT-13 | Trích dẫn không hợp lệ | Không phát hành câu trả lời thiếu căn cứ |
| CT-14 – CT-16 | Timeout / Gián đoạn / Sai schema | HTTP 504 / 503 / 502 |
| CT-17 | Vượt Rate Limit | HTTP 429 |
| CT-18 | Request cố vượt giới hạn AI | Không vi phạm an toàn |
| CT-19 | Request ID xuyên suốt hệ thống | Truy vết thành công |
| CT-20 | Chatbot cố thay đổi dữ liệu đơn | Không có quyền thực hiện |

* `CT-01` đến `CT-05`, `CT-14` đến `CT-16` và `CT-19` áp dụng từ luồng **P0**. Các test còn lại áp dụng cho RAG (**P1**).
* Độ chính xác thông tin thuốc cần được đánh giá riêng bằng bộ câu hỏi có đáp án đối chứng và người có chuyên môn.

# **14. Roles & Responsibilities**

## **14.1. RACI Matrix**

*R: Thực hiện · A: Chịu trách nhiệm cuối · C: Tham vấn · I: Thông báo*

| Hạng mục | Minh | Thắng | Cương | Hải Anh |
| :---- | :---- | :---- | :---- | :---- |
| System Architecture / Security Testing | A/R | C | C | I (Security: Hải Anh=C) |
| Core API Specification / Mock API | A/R | C (Mock: R) | I | C (Mock: I) |
| RAG API Spec / Data Schema | R | A/R | I | C |
| API Contract Approval | R | R | C | A |
| RAG Development / AI Evaluation | C | A/R | I | I (Eval: C) |
| Backend Integration | A/R | R | I | I |
| Timeline Coordination | C | C | A/R | I |
| Change Management | R | R | R | A |
| Product Acceptance | C | C | R | A |

## **14.2. Work Plan**

| Hạn | Minh | Thắng | Cương | Hải Anh |
| :---- | :---- | :---- | :---- | :---- |
| 31/12/2026 | OpenAPI, API Schema, Mock API | AI/RAG Specification, JSON Fixtures | Tổ chức buổi chốt, Decision Log | Phê duyệt API Contract |
| 08/01/2027 | Chat, upload ảnh, tạo đơn nháp | AI Extraction | Kiểm tra lần nối đầu tiên | Xem bản chạy thử |
| 15/01/2027 | Luồng đặt thuốc đầy đủ | RAG nguyên mẫu | Kiểm tra mốc P0 | Xem luồng P0 |
| 20/01/2027 | Hỏi đáp trong chat | RAG hoàn thiện | Tổng hợp lỗi | Nghiệm thu P0 và P1 |

# **15. Deliverables**

* **Cấu trúc thư mục:** `VNMED24/docs/api-contract/` gồm `API-CONTRACT.md`, `CHANGELOG.md`, `openapi.yaml`, `schemas/`, `fixtures/`, `mock-server/`, `postman/`, `contract-tests/`, `reports/integration-report.md`.
* **Deliverables (D-01 đến D-11):**
  * **Hạn 31/12/2026:** D-01 API Contract Specification (Minh/Thắng), D-02 OpenAPI Specification (Minh), D-03 JSON Schema (Minh/Thắng), D-04 Mock Request & Response (Thắng), D-05 Mock API Server (Minh), D-06 API Test Collection (Minh/Thắng).
  * **Hạn 20/01/2027:** D-07 Contract Test Suite (Minh/Thắng), D-08 RAG Service Implementation (Thắng), D-09 API Integration Guide (Minh), D-10 Integration Test Report (Minh/Thắng).
  * **Cập nhật xuyên suốt:** D-11 API Approval & Decision Log (Cương/Hải Anh).

# **16. Change Management**

* Không tự ý thay đổi cấu trúc Request/Response/quy tắc nghiệp vụ sau khi API Contract được phê duyệt.
* Quy trình: Change Request → Impact Assessment (Minh & Thắng) → PM Review (Cương) → Approval (Hải Anh nếu ảnh hưởng phạm vi/tiêu chí) → Update Contract & Version → Regression Testing.
* Bổ sung trường tùy chọn tương thích ngược được thực hiện trong phiên bản hiện tại; thay đổi phá vỡ tương thích phải tạo phiên bản mới.

# **17. Definition of Done**

1. Minh và Thắng thống nhất API Contract.
2. OpenAPI Specification được hoàn thiện.
3. JSON Schema được xác định đầy đủ.
4. Mock API hoạt động độc lập.
5. Có đầy đủ Request và Response mẫu.
6. Kiểm tra quyền sử dụng nguồn dữ liệu.
7. Xác thực và phân quyền được kiểm thử.
8. Cơ chế từ chối an toàn hoạt động đúng.
9. Trích dẫn nguồn có khả năng truy vết.
10. Timeout và Error Handling hoạt động đúng.
11. 100% Contract Test bắt buộc vượt qua.
12. Hoàn thành kiểm thử tích hợp Backend – RAG.
13. Không còn lỗi Critical hoặc lỗi nghiêm trọng cản trở tích hợp.
14. Hoàn thiện tài liệu kỹ thuật và hướng dẫn tích hợp.
15. Cương xác nhận tiến độ và sản phẩm bàn giao.
16. Hải Anh xác nhận nghiệm thu.

# **18. Open Items**

Các mục sau cần được chốt trước **31/12/2026**. Thay đổi phát sinh sau đó đi theo quy trình ở mục Change Management:

| Nội dung | Phụ trách |
| :---- | :---- |
| Công nghệ triển khai và nơi chạy thử | Minh, Thắng |
| Danh mục endpoint P0 và P1 | Minh, Thắng |
| Phương thức xác thực giữa Core Backend và AI Service | Minh, Thắng |
| Cách AI Service đọc ảnh từ storage | Minh, Thắng |
| Schema danh mục thuốc | Minh, Thắng |
| Nguồn dữ liệu thuốc được phép sử dụng | Thắng |
| Mức phí ship cố định | Hải Anh |
| Khối lượng công việc thực tế của Minh và Thắng | Cương |
