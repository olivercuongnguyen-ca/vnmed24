# Giao diện OMS dự kiến

REST dưới /api/v1, phiên đăng nhập demo theo vai trò. Giờ ISO 8601 UTC, tiền nguyên VND. Máy chủ suy ra tác nhân từ phiên. Mọi thao tác ghi kiểm tra quyền và phiên bản. Trả 401 khi chưa đăng nhập, 403 khi sai vai trò, 404 cho đối tượng ngoài phạm vi, 422 khi sai dữ liệu, 409 khi xung đột trạng thái. Lỗi gồm code, message, requestId và hành động được phép tiếp theo.

| Vai trò | Thao tác | Kết quả |
|---|---|---|
| Người mua | POST /requests với image, hoặc POST /requests/{id}/images kèm revision | 202 với id, revision, state. Tệp quá lớn trả 413, sai định dạng 415. |
| Người mua | GET /requests/{id} | Trạng thái, hướng dẫn gửi lại, dòng thiếu và báo giá hiện hành nếu có. |
| Dược sĩ | GET /reviews và GET /reviews/{id} | Hàng đợi được giao, ảnh qua kiểm tra quyền, dòng đọc và danh sách ứng viên. |
| Dược sĩ | POST /reviews/{id} với revision, decision, lines, reason | RETAKE hoặc APPROVE. Chặn bản cũ, trường thiếu, dòng chưa giải quyết. Duyệt xong yêu cầu tính giá. |
| Người mua | POST /requests/{id}/quotes | Kiểm tra lại kho khi hết hạn hoặc bổ sung hàng. Trả bản còn hạn nếu không đổi, nếu thiếu trả 409 STOCK_SHORT và dòng thiếu. |
| Người mua | POST /quotes/{id}/confirm với version, recipient và Idempotency-Key | 201 với orderId, total, state. Gửi lại cùng nội dung trả 200 cùng đơn. Khác nội dung cùng khóa trả 409 KEY_REUSED. Báo giá đã dùng bởi cùng chủ trả mã đơn hiện có, không sửa người nhận. |
| Người mua | POST /quotes/{id}/decline với version | 200 DECLINED. Không tác động kho. |
| Người mua hoặc điều phối | GET /orders/{id}, POST /orders/{id}/cancel | Lịch sử đã lọc theo quyền hoặc hủy trước bàn giao. |
| Điều phối | GET /orders?alert=open, POST /orders/{id}/actions với action, version, assignee | PACK, HANDOVER, RETRY hoặc RETURN theo sơ đồ trạng thái. Bàn giao sinh shipmentId. |
| Người giao mẫu | GET /shipments/{id}, POST /shipments/{id}/events | Chỉ thông tin giao cần thiết. Gửi eventId, sequence, occurredAt, type và reason khi lỗi. Loại PROGRESS, DELIVERED, FAILED hoặc RETURNED. |

Báo giá trả id, version, expiresAt, items gồm sku, name, strength, form, unit, quantity, unitPrice, lineTotal, cùng subtotal, shippingFee, total và currency. Khi gặp PRICE_CHANGED, QUOTE_EXPIRED hoặc STOCK_SHORT, trả 409, vô hiệu nút cũ và cung cấp cách lấy báo giá mới. Nếu nhận mốc trùng trả 200 không cập nhật lại, thiếu số thứ tự trả 202 chờ đối soát, sai chuyển trạng thái trả 409 và ghi vết.

## Ranh giới mô hình

Bộ đọc nhận ảnh tổng hợp cùng mã phiên bản ẩn danh. Chỉ chấp nhận danh sách dòng theo Line.reading và cờ không chắc chắn. Không cấp công cụ, quyền truy cập kho, giá hay đặt hàng. Kết quả sai cấu trúc hoặc quá hạn chuyển duyệt thủ công. Chatbot hiển thị thẻ giá từ OMS và nút xác nhận gắn mã phiên bản. Nội dung ảnh và văn bản chat không thể phát lệnh ghi.

## Tra cứu và chuyển dược sĩ

Dùng chung quy ước phiên, lỗi và quyền ở trên. Máy chủ lấy mã hàng từ dòng thuộc bản đã duyệt. Không chấp nhận mã người mua, mã hàng hoặc bộ lọc nguồn do chatbot tự gán.

| Vai trò | Thao tác | Phản hồi |
|---|---|---|
| Dược sĩ phụ trách tài liệu | POST /documents với tệp, sku, title, version, origin, rights, validity | 202 DRAFT, xử lý nền sang INDEXED. Lỗi giữ bản nháp và trả lý do khi xem trạng thái. |
| Dược sĩ | GET /documents/{id}, POST /documents/{id}/publish hoặc /withdraw dưới cùng tài liệu | Kiểm tra nội dung và trạng thái, 409 nếu chưa sẵn sàng. Rút nguồn loại khỏi kết quả ngay cả khi chỉ mục chưa dọn. |
| Người mua | POST /requests/{id}/chat với message, revision, turnId và lineId tùy chọn | 200 với các khối kết quả độc lập bên dưới. Bản cũ trả 409 REVISION_CHANGED. Sai chủ trả 404. |
| Người mua | GET /requests/{id}/answers/{answerId}/sources/{passageId} | Chỉ mở đoạn thuộc câu trả lời trong phiên. Trả tên, phiên bản, mục, vị trí và trích đoạn. Nguồn đã rút trả 410. |
| Người mua | POST /requests/{id}/tickets với turnId, consent=true và Idempotency-Key | 201 kèm ticketId, lặp trả 200 cùng phiếu. Thiếu đồng ý trả 422. |
| Dược sĩ và chủ phiếu | GET /tickets, GET /tickets/{id} | Lọc theo phân công hoặc chủ phiếu. |
| Dược sĩ được giao | POST /tickets/{id}/answer với nội dung | 200 ANSWERED. Phiếu đã trả lời trả 409. |

Mỗi khối chat có type và status. Khối KNOWLEDGE trả ANSWERED với lineId, answerId, danh sách ý và danh sách passageId theo từng ý. Các trạng thái khác gồm PENDING_REVIEW, CHOOSE_LINE với các dòng hợp lệ, NO_EVIDENCE, OFFER_HANDOFF và TEMPORARILY_UNAVAILABLE. Khối QUOTE, STOCK hoặc DELIVERY lấy dữ liệu qua dịch vụ OMS, ghi thời điểm và mã nguồn nghiệp vụ. Không gửi các giá trị này cho mô hình tạo lại.

**Ví dụ** · “Thuốc thứ hai bảo quản thế nào, giá bao nhiêu?” trả KNOWLEDGE cho dòng B với mục Bảo quản và QUOTE hiển thị đơn giá 35.000 đồng/hộp theo ví dụ kế hoạch. Nếu hết hạn, chỉ khối QUOTE chuyển sang QUOTE_EXPIRED. Hỏi giá không tự phát hành báo giá mới.
