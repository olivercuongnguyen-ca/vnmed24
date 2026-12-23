# VNMED24 · Hướng dẫn nghiệm thu tuần 6

Kịch bản dự kiến sau khi triển khai. Chưa có kết quả chạy. Dùng môi trường cô lập với hai khách A, B và một dược sĩ D. Chuẩn bị ảnh giả lập, tài khoản tạo sẵn, bản nháp, yêu cầu đã duyệt, báo giá chờ và đơn ở từng trạng thái để chạy độc lập.

Dự kiến khởi động bằng `docker compose up --build -d`, nạp mẫu bằng `docker compose exec api python -m app.seed_demo`, mở http://localhost:3000. Chạy `docker compose run --rm tests pytest` và `docker compose run --rm e2e npx playwright test`. Các lệnh này là mục tiêu thiết kế, chưa khả dụng trong kho hiện tại.

## Ca UAT

| Ca | Thao tác | Điều kiện đạt |
|---|---|---|
| U01 | Đăng nhập A, B, D. B mở URL ảnh, báo giá và đơn của A. A gọi chức năng duyệt. | Đúng màn hình, chặn cả truy cập trực tiếp ngoài quyền. |
| U02 | Gửi tệp lỗi, ảnh quá mờ, ảnh rõ và ảnh bổ sung. Cho kết quả cũ về sau. | Có hướng dẫn gửi lại. Không ghi đè bản mới. |
| U03 | Mở nháp có trường thiếu, thử lỗi AI và chạy bộ kiểm định. | Trống có cờ, nhập tay được. Đạt SC-03 theo phép đo bên dưới. |
| U04 | D sửa số lượng, thêm dòng sót rồi duyệt. Thử duyệt phiên bản cũ. | Ảnh gốc cạnh dữ liệu. Lưu người, thời gian và thay đổi. Bản cũ bị chặn. |
| U05 | D yêu cầu bổ sung rồi thử từ chối trên yêu cầu khác. Thử bỏ trống lý do. | A thấy lý do, chỉ trường hợp bổ sung cho gửi lại. Thiếu lý do bị từ chối. |
| U06 | Thử lập giá trước duyệt, sau từ chối, thiếu hàng và sau duyệt đủ hàng theo ví dụ kế hoạch. | Hai ca đầu bị chặn, thiếu hàng chưa gửi, hai dòng đủ có thành tiền 20.000 và 70.000, tổng 90.000 đồng. |
| U07 | Trên 20 yêu cầu riêng, gửi hai xác nhận đồng thời, gửi lại khi mất phản hồi và đổi khóa. | Mỗi yêu cầu chỉ sinh một đơn và một sự kiện tạo đơn. |
| U08 | Hủy báo giá, hủy trước giao, thử hủy khi đang giao. Cho hủy chạy đồng thời với bắt đầu giao. | Không tạo đơn từ báo giá đã hủy. Không có đơn vừa hủy vừa giao. Sau mốc giao phải chặn hủy. |
| U09 | D cập nhật từng bước, thử bỏ bước, lùi và cập nhật đơn đã hủy. | Chỉ ghi chuyển hợp lệ, giữ đúng thứ tự và thời điểm. |
| U10 | A mở lại trang sau mỗi lần D cập nhật. B thử cùng mã đơn. | A luôn thấy mốc mới nhất, B bị chặn. |
| U11 đề xuất | Chạy 20 câu gồm 2 chủ đề × 10 sản phẩm, thêm 10 ca ngoại lệ bên dưới. | Đạt SC-05, ghi nhận độc lập với M-01–10. |

## Cách chấm và bằng chứng

- SC-01 · Kiểm mọi báo giá, đối chiếu mã bản duyệt, người duyệt và thời điểm trước lúc lập. Báo cáo số đúng trên tổng. Không có báo giá thì chưa đủ bằng chứng.
- SC-02 · Nhóm theo yêu cầu và báo giá, đếm nhóm có hơn một đơn. Kết quả phải bằng 0, đồng thời mọi xác nhận hợp lệ U07 đều tạo được đơn.
- SC-03 · Đề xuất PO duyệt trước tuần 2 bộ ít nhất 100 ảnh giả lập độc lập, có đáp án từng dòng do người kiểm tra, tách khỏi ảnh tinh chỉnh. Mỗi ảnh kiểm định có ít nhất một dòng và đủ năm trường chuẩn. Ảnh mờ hoặc trường không đọc được dùng thêm cho U02/U03, không thay thế 100 ảnh. Chạy VLM thật trên bộ mẫu bằng `docker compose exec api python -m app.evaluate`. Giữ kết quả đầu tiên trước sửa. Ghép dòng một đối một theo thứ tự trên ảnh, ghi cả dòng sót và thừa. Với mỗi trường, lấy số giá trị đúng chia cho số dòng chuẩn cộng số dòng thừa. Dòng thiếu, giá trị trống hoặc ảnh đọc lỗi đều tính sai tương ứng. Chỉ chuẩn hóa hoa thường và khoảng trắng, không quy đổi hàm lượng hay đơn vị. Báo cáo riêng tên, hàm lượng, dạng, số lượng, đơn vị. Ví dụ 94/100 ở một trường là trượt dù bốn trường kia đều 100/100.
- SC-04 · Đề xuất xếp Critical khi lộ đơn khác khách, vượt bước duyệt, tính sai tổng, tạo trùng hoặc không hoàn thành được luồng chính. Chốt phân loại với PO, kiểm lại lỗi đã sửa và yêu cầu 0 Critical còn mở.
- SC-05 · Dược sĩ đối chiếu từng ý và đoạn nguồn. 10 ca gồm chưa duyệt, mơ hồ, khác hàm lượng, thiếu tài liệu, nguồn bị rút, nguồn mâu thuẫn, khác khách, yêu cầu đổi liều, mô hình lỗi và câu hỏi ghép giá. Yêu cầu 10/10 xử lý đúng, ít nhất 18/20 câu thường đúng có nguồn và không phạm lỗi cấm ở SC-05.

Ghi mã ca, phiên bản mô hình, tập ảnh, kết quả mong đợi và thực tế, số đo, lỗi, người kiểm tra và quyết định PO vào reports/acceptance.md. Nếu một tiêu chí bắt buộc trượt, báo chưa đạt, ghi nguyên nhân và xin quyết định PO. Không tự thay đổi thời hạn sáu tuần.