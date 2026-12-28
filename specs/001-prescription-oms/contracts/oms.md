# VNMED24 · Hợp đồng API dự kiến theo DOC-16 v1.0

Bản thiết kế để Minh và Thắng thống nhất trong S01. Chưa phải danh sách API đã triển khai. [Truy vết theo story](../po-mapping.md) · [Ca UAT](../quickstart.md)

## Core Platform

Thêm tiền tố `/api/v1` cho 20 đường dẫn dưới đây. Ngoại trừ đăng nhập, yêu cầu Bearer token. Backend xác định vai trò và quyền trên từng tài nguyên trước khi trả dữ liệu, kể cả khi thử lại. Dùng JSON và X-Request-ID xuyên suốt. Đề xuất riêng API-04 và API-11 nhận multipart với một ảnh mỗi phiên bản, chờ D05.

| Mã | HTTP | Đường dẫn | Mục đích |
|---|---|---|---|
| API-01 | POST | /auth/login | Đăng nhập |
| API-02 | POST | /auth/logout | Đăng xuất |
| API-03 | GET | /auth/me | Thông tin người dùng |
| API-04 | POST | /prescriptions | Gửi ảnh đơn thuốc |
| API-05 | GET | /prescriptions | Danh sách đơn thuốc |
| API-06 | GET | /prescriptions/{id} | Chi tiết đơn thuốc |
| API-07 | PATCH | /prescriptions/{id}/draft | Chỉnh sửa đơn nháp |
| API-08 | POST | /prescriptions/{id}/approve | Duyệt đơn thuốc |
| API-09 | POST | /prescriptions/{id}/reject | Từ chối đơn thuốc |
| API-10 | POST | /prescriptions/{id}/request-info | Yêu cầu bổ sung thông tin |
| API-11 | POST | /prescriptions/{id}/attachments | Bổ sung ảnh đơn thuốc |
| API-12 | POST | /quotations | Tạo báo giá |
| API-13 | GET | /quotations/{id} | Xem báo giá |
| API-14 | POST | /quotations/{id}/confirm | Xác nhận báo giá |
| API-15 | POST | /quotations/{id}/cancel | Hủy báo giá |
| API-16 | GET | /orders | Danh sách đơn hàng |
| API-17 | GET | /orders/{id} | Chi tiết đơn hàng |
| API-18 | POST | /orders/{id}/cancel | Hủy đơn hàng |
| API-19 | PATCH | /orders/{id}/status | Cập nhật trạng thái |
| API-20 | GET | /orders/{id}/history | Lịch sử đơn hàng |

- API-01–03 trả thông tin phiên, vai trò hoặc vô hiệu phiên. API-04–06 trả mã, phiên bản, trạng thái và thao tác được phép. Khách chỉ xem đơn mình, không đọc nháp AI.
- API-07–10 dành cho dược sĩ. Gửi revision, dữ liệu sửa hoặc lý do theo quyết định. API-11 chỉ cho chủ đơn khi NEEDS_INFO. Sai phiên bản hoặc trạng thái trả 409.
- API-12 dành cho dược sĩ. Gửi mã đơn thuốc, revision, các dòng gồm mã dòng, số lượng, còn hàng và đơn giá, thao tác lưu hoặc gửi. Máy chủ trả thành tiền và tổng VND. API-13 giới hạn theo quyền.
- API-14–15 và API-18 chỉ dành cho chủ báo giá hoặc đơn. Đề xuất Idempotency-Key cho xác nhận. Lần đầu trả 201, lặp cùng báo giá trả 200 cùng mã đơn kể cả đổi khóa. Hủy lặp hợp lệ giữ nguyên kết quả.
- API-16, 17, 20 lọc theo quyền. API-19 chỉ dược sĩ gửi trạng thái dự kiến và trạng thái mới theo [vòng đời](../data-model.md). Không cho client đặt lịch sử.

## AI và RAG

Đường dẫn đầy đủ. AI-02 là giao diện web qua backend. Bốn đường dẫn nội bộ chỉ dành cho dịch vụ đã xác thực bằng Service Token trong mạng riêng.

| Mã | HTTP | Đường dẫn | Mục đích |
|---|---|---|---|
| AI-01 | POST | /internal/v1/extraction/parse | Trích xuất thông tin đơn thuốc |
| AI-02 | POST | /api/v1/chat/query | Tiếp nhận câu hỏi từ người dùng |
| AI-03 | POST | /internal/v1/rag/query | Xử lý câu hỏi bằng RAG |
| AI-04 | GET | /internal/v1/health | Kiểm tra trạng thái AI Service |
| AI-05 | GET | /internal/v1/metadata | Kiểm tra phiên bản mô hình và dữ liệu |

**AI-01** nhận request_id, prescription_id, image_reference nội bộ và language. Chỉ đọc ảnh được cấp quyền, không tải URL tùy ý. Trả hai mã, status SUCCESS, PARTIAL hoặc FAILED, data.medications với drug_name, strength, quantity, instructions, cùng warnings, requires_pharmacist_review luôn true và processing_time_ms. Trường không đọc được là null kèm UNREADABLE. Đề xuất thêm dosage_form và unit theo D03.

**AI-02** nhận request_id dạng UUID, question không trống tối đa 2.000 ký tự, language mặc định vi và prescription_id tùy chọn. Không chấp nhận danh sách thuốc hoặc cờ đã duyệt từ client. Backend kiểm tra quyền, loại thông tin định danh và chuẩn hóa mã truy vết trước khi gọi AI-03.

**AI-03** nhận request_id, question, language và context. Khi không chọn đơn, mode là GENERAL_QUERY với medications rỗng. Khi đã kiểm tra quyền và bản APPROVED, mode là VERIFIED_PRESCRIPTION với các trường cần thiết trong drug_id, drug_name, strength, dosage_form. Không đưa mã bệnh nhân, ảnh, báo giá hay quyền ghi vào RAG.

Phản hồi gồm request_id, status, answer, citations, reason_code, processing_time_ms và metadata chứa rag_version, knowledge_base_version. Mỗi trích dẫn có citation_id, source_id, title, source_version và section hoặc page nếu có. Chỉ cho mở nguồn đã duyệt theo quyền.

| Kết quả | Hành vi |
|---|---|
| ANSWERED | 200, có bằng chứng và trích dẫn kiểm chứng được |
| NEED_CLARIFICATION | 200, hỏi lại khi chưa xác định được thuốc |
| REFUSED | 200, giải thích lý do khi thiếu căn cứ, chưa duyệt hoặc ngoài phạm vi |
| ERROR | HTTP lỗi, answer null, citations rỗng, error gồm code, message, retryable. Metadata có thể null trước khi gọi AI |

Mã lỗi khác gồm 400 yêu cầu không hợp lệ, 401 chưa xác thực, 403 sai quyền, 404 không tìm thấy hoặc che tài nguyên ngoài quyền, 409 xung đột, 413 quá lớn, 415 sai định dạng, 422 sai schema, 429 quá hạn mức và 500 lỗi nội bộ.

**Mục tiêu đề xuất** gồm 10 câu/phút/tài khoản, Core P95 ≤500 ms trừ AI và upload, đọc ảnh ≤30 giây. Timeout RAG nội bộ 30 giây, chat công khai 35 giây. P95 RAG chờ D02. AI-04 và AI-05 cung cấp tình trạng dịch vụ và phiên bản để truy vết.

## Kiểm thử hợp đồng bắt buộc

Minh kiểm thử phía gọi, Thắng kiểm thử phía cung cấp trên cùng bộ mẫu. Thử cả mock và dịch vụ thật, ghi riêng kết quả.

| Mã | Đầu vào | Kỳ vọng |
|---|---|---|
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

S01 chuẩn bị OpenAPI, JSON Schema, fixtures, mock server và bộ test tại `docs/api-contract/`. Chỉ tích hợp phiên bản đã thống nhất. Thay đổi phải ghi changelog và chạy hồi quy.
