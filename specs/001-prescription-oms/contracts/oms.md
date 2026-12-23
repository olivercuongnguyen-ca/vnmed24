# VNMED24 · Giao diện dự kiến

REST dưới /api/v1, phiên đăng nhập theo tài khoản mẫu. Máy chủ xác định vai trò và chủ sở hữu. Lỗi trả code, message và hướng xử lý. Dùng 401 cho chưa đăng nhập, 403 cho sai vai trò, 404 cho dữ liệu ngoài quyền, 409 cho sai phiên bản hoặc trạng thái và 422 cho thiếu dữ liệu.

| Story | Tác nhân và thao tác | Kết quả |
|---|---|---|
| M-01 | Cả hai · POST /sessions, GET /me, DELETE /sessions/current | Đăng nhập, xem vai trò, đăng xuất và xóa ngữ cảnh. Không có đăng ký hay quản trị. |
| M-02 | Khách · POST /requests với image, POST /requests/{id}/images với image và revision | 202 trả id, revision và state. Tệp sai trả 415. Ảnh quá mờ chuyển NEEDS_INFO kèm lý do. |
| M-03 | Dược sĩ · GET /reviews, GET /reviews/{id} | Hàng đợi, ảnh có kiểm tra quyền, dòng gốc và cờ từng trường. Lỗi đọc vẫn cho nhập tay. |
| M-04 | Dược sĩ · POST /reviews/{id}/decision với revision, APPROVE và lines | Lưu bản duyệt, người, thời điểm và thay đổi. Từ chối bản cũ. |
| M-05 | Dược sĩ · cùng thao tác với NEEDS_INFO hoặc REJECTED và reason. Khách · GET /requests/{id} | Trả lý do, trạng thái và hành động được phép. |
| M-06 | Dược sĩ · POST /requests/{id}/quotes với revision, lines gồm lineId, available, unitPrice và action SAVE hoặc SEND | Chặn trước duyệt. Thiếu hàng chỉ lưu nháp và báo dòng thiếu. Khi gửi trả quoteId, từng dòng, số lượng, đơn vị, đơn giá, thành tiền và tổng VND. Khách xem qua GET /requests/{id}. |
| M-07 | Khách · POST /quotes/{id}/confirm với Idempotency-Key | 201 trả orderId và trạng thái. Lặp cùng báo giá kể cả đổi khóa trả 200 cùng mã. |
| M-08 | Khách · POST /quotes/{id}/cancel hoặc POST /orders/{id}/cancel | Chỉ hủy báo giá đang chờ hoặc đơn trước DELIVERING. Lặp hủy hợp lệ trả kết quả cũ. |
| M-09 | Dược sĩ · GET /orders và POST /orders/{id}/status với expectedStatus và nextStatus | Chỉ một bước hợp lệ, nếu xung đột trả 409 kèm trạng thái hiện tại. |
| M-10 | Khách · GET /orders, GET /orders/{id} | Chỉ đơn thuộc mình, trạng thái mới nhất, thời gian và lịch sử. |
| M-11 đề xuất | Khách · POST /requests/{id}/chat với revision, message và lineId tùy chọn | Trả câu trả lời theo dòng hoặc yêu cầu làm rõ. GET /requests/{id}/sources/{passageId} mở nguồn thuộc sản phẩm trong đơn và còn hiệu lực. |

## Ranh giới AI

VLM chỉ trả dòng và cờ đọc thiếu. Lệnh xuất hiện trong ảnh hoặc tài liệu không được thực thi. Chatbot dùng nút nghiệp vụ riêng cho xác nhận và hủy.

M-11 chỉ truy xuất sau APPROVED. ANSWERED gồm lineId, tên, hàm lượng, nội dung và mã đoạn dẫn nguồn. CHOOSE_LINE trả các dòng hợp lệ. PENDING_REVIEW, NO_EVIDENCE, REFER_PHARMACIST và UNAVAILABLE giải thích lý do không trả lời. Khi khách hỏi cả giá và bảo quản, thẻ giá lấy từ báo giá đã gửi, phần kiến thức dùng nguồn riêng. Khi nguồn bị rút, chặn truy cập và không sử dụng lại nội dung đã lưu. Không tạo phiếu hoặc chức năng quản trị mới.