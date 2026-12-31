# VNMED24: Kế hoạch PO bản tối giản

Bản nháp 1.0 · 23/12/2026

MVP chỉ có **hai người dùng: Khách hàng và Dược sĩ**, gồm 10 user story, làm trong 6 tuần trên dữ liệu giả lập. AI là thành phần hỗ trợ, không phải người dùng.

## 1. Vai trò

| Người dùng | Việc được làm |
| --- | --- |
| Khách hàng | Gửi ảnh đơn thuốc, xem báo giá, xác nhận hoặc hủy, theo dõi đơn |
| Dược sĩ | Đối chiếu ảnh gốc, sửa và duyệt đơn, nhập giá và tình trạng còn hàng, cập nhật giao hàng |

Để chỉ còn hai vai trò, **dược sĩ kiêm việc báo giá và cập nhật đơn**. Đây là giả định cho MVP. Tài khoản được tạo sẵn, không có màn hình quản trị.

## 2. Luồng nghiệp vụ

1. Khách gửi ảnh đơn thuốc.
2. AI trích xuất và tạo đơn nháp.
3. Dược sĩ duyệt, sửa hoặc từ chối.
4. Dược sĩ xác nhận còn hàng, nhập giá và gửi báo giá.
5. Khách xác nhận hoặc hủy.
6. Dược sĩ cập nhật trạng thái đến khi giao xong; khách theo dõi trên web.

## 3. Product backlog

| ID | User story | Người dùng | Tiêu chí đạt | Tuần |
| --- | --- | --- | --- | --- |
| M-01 | Đăng nhập | Cả hai | Mỗi vai trò chỉ thấy chức năng của mình; khách chỉ thấy đơn của mình | 1 |
| M-02 | Gửi ảnh đơn thuốc | Khách hàng | Ảnh lỗi hoặc quá mờ được yêu cầu gửi lại | 2 |
| M-03 | Xem đơn nháp do AI tạo | Dược sĩ | Trường không đọc được để trống và gắn cờ | 2 |
| M-04 | Duyệt đơn thuốc | Dược sĩ | Ảnh gốc nằm cạnh dữ liệu; lưu người duyệt, thời điểm, nội dung sửa | 3 |
| M-05 | Từ chối hoặc yêu cầu bổ sung | Dược sĩ | Khách thấy lý do | 3 |
| M-06 | Lập báo giá | Dược sĩ | Chỉ lập được sau khi duyệt; tổng tiền tính tự động | 4 |
| M-07 | Xác nhận báo giá | Khách hàng | Bấm nhiều lần chỉ tạo một đơn | 4 |
| M-08 | Hủy đơn | Khách hàng | Hủy được trước khi giao | 5 |
| M-09 | Cập nhật giao hàng | Dược sĩ | Trạng thái chỉ đi đúng thứ tự | 5 |
| M-10 | Theo dõi đơn | Khách hàng | Thấy trạng thái mới nhất | 5 |

## 4. Kế hoạch 6 tuần

| Tuần | Mục tiêu | Demo cuối tuần |
| --- | --- | --- |
| 1 | Chốt quy tắc, thiết kế, đăng nhập | Đăng nhập hai vai trò, wireframe |
| 2 | Ảnh thành đơn nháp | Gửi ảnh, thấy dữ liệu trích xuất |
| 3 | Dược sĩ duyệt | Duyệt và từ chối đơn |
| 4 | Báo giá và xác nhận | Khách xác nhận đơn |
| 5 | Giao hàng và hủy | Luồng trọn vẹn, đóng băng tính năng |
| 6 | Sửa lỗi, nghiệm thu | UAT, demo cuối |

## 5. Ngoài phạm vi

Quản lý tồn kho và giữ hàng, nhà cung cấp và đơn nhập, thanh toán, vận chuyển thật, tính lợi nhuận, dashboard, màn hình quản trị.

## 6. Nghiệm thu và rủi ro

**Đạt khi:** 100% đơn được dược sĩ duyệt trước khi báo giá; không có đơn trùng; độ chính xác trích xuất ≥ 95% theo từng trường trên ít nhất 100 ảnh giả lập; không còn lỗi Critical.

| Rủi ro | Cách xử lý |
| --- | --- |
| Dược sĩ phải làm quá nhiều việc | Chấp nhận trong MVP; bổ sung vai trò điều phối ở giai đoạn sau |
| AI đọc sai | Dược sĩ duyệt bắt buộc, cho phép nhập tay |
| Lịch vướng Tết 2027 | Chốt ngày bắt đầu, cộng thêm ngày nghỉ |
| Bán thuốc kê đơn trực tuyến bị cấm | Chỉ chạy sandbox; chưa đưa lên production |
