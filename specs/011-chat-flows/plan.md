# 011 · Kế hoạch tích hợp hai luồng chat

**Đề xuất của Hà Minh Thắng** · [Đặc tả](spec.md) · [Công việc](tasks.md) · [Nghiệm thu](quickstart.md)

## Điểm xuất phát

Đề xuất thử bằng dữ liệu giả lập, sau đó tích hợp vào website chính. Giữ demo cũ làm mốc so sánh. Chưa chốt môi trường triển khai đầu tiên với PO.

| Thành phần | Bản local ngày 25/12 | GitHub tại `4ac88ab` |
|---|---|---|
| Ảnh và đơn | Có trích xuất, đối chiếu DAV, sửa và duyệt bản nháp. Kho mock chạy riêng. | V2 có hợp đồng `/orders/from-prescription` và `/orders/{id}/confirm`. Tuyến khai báo trả 501 chưa chứng minh giao dịch chạy được. |
| Tư vấn | `/api/v1/chat/query` có thể gắn đơn. Bộ nạp nguồn đọc cả `dav_catalog`. Demo chat chữ còn tìm DAV. | `/chat/drug-qa` có trường tùy chọn `order_id` và `order_drug_names`. Phải tách ngữ cảnh khi dùng cho US2. |

Các đường dẫn v2 trong bảng tính từ router phiên bản. Đây là đối chiếu hợp đồng, chưa thay đổi API chung.

## 1. Tách giao diện và quyền truy cập

- Dùng cùng khung chat với hai nhãn “Xử lý đơn thuốc” và “Tư vấn thuốc”. Nút gửi ảnh, sửa bản nháp và xác nhận báo giá gọi nghiệp vụ đơn. Ô nhập chữ chỉ gọi tư vấn.
- Lưu ngữ cảnh tư vấn riêng. Không chuyển ảnh, mã đơn, tên thuốc từ đơn hoặc lựa chọn SKU sang RAG. Máy chủ từ chối yêu cầu tư vấn cố gắn ngữ cảnh đơn, không âm thầm chuyển sang chế độ khác.
- Xác thực, giới hạn tần suất và nhật ký kỹ thuật vẫn hoạt động. Tách quyền đọc kho tri thức khỏi quyền truy cập hệ thống bán hàng. Không ghi ảnh, nội dung đơn hoặc thông tin định danh vào nhật ký tư vấn.

## 2. Xử lý ảnh và bán hàng

- Giữ kết quả VLM/OCR thô và phiên bản dược sĩ đã sửa. Dòng thiếu số lượng được giữ ở bản nháp trước bước chuyển sang kiểu dữ liệu v2 yêu cầu số nguyên dương.
- Ánh xạ từng quy cách DAV sang mã hàng nội bộ có đơn vị bán rõ ràng. Kiểm tra lượng khả dụng theo cùng đơn vị sau khi trừ phần đã giữ và loại lô không đủ điều kiện. Nếu nhiều dòng dùng cùng mã hàng, kiểm tra tổng nhu cầu.
- Khi thiếu hàng, chỉ chuyển các ứng viên hợp lệ cho dược sĩ. Nếu bật LLM, đầu vào chỉ gồm thông tin ứng viên đã lọc và tiêu chí so sánh. Lưu lý do, người duyệt và thay đổi để khách xem lại.
- Phân biệt hồ sơ xử lý ảnh với đơn bán đã chốt. Nếu v2 tạo sẵn bản ghi `orders` ở trạng thái nháp, tiếp tục trên cùng bản ghi. Khi khách xác nhận, kiểm tra chủ sở hữu, phiên bản, giá và tồn kho trong cùng giao dịch giữ hàng. Chặn gửi lặp và hoàn tác toàn bộ nếu không đủ hàng.

## 3. Tư vấn RAG độc lập

- Khi biên soạn và duyệt nguồn, lưu tên thuốc, hoạt chất, bí danh, hàm lượng, dạng, đường dùng và phạm vi áp dụng cùng phiên bản tài liệu. Chỉ mục gồm đoạn nội dung, chủ đề, vector và thông tin trích dẫn. Loại nguồn bị thu hồi khỏi kết quả kể cả khi còn trong bộ nhớ đệm.
- Bỏ phụ thuộc vào phép nối `dav_catalog` khi nạp chỉ mục phục vụ tư vấn. Truy xuất theo từ khóa và vector trong kho tri thức, kết hợp thứ hạng rồi lọc theo phạm vi nguồn. Truy vấn tên đơn lẻ cần hỗ trợ tổng quan thay vì buộc người dùng nêu chủ đề.
- Bổ sung nguồn tiếng Việt đã duyệt cho cách dùng và cảnh báo. Bộ 50 hoạt chất nháp local chưa đủ để nghiệm thu. Dùng trích đoạn làm mốc so sánh, thử LLM nhỏ sau khi có dữ liệu đánh giá. Chỉ bật khi dược sĩ xác minh nội dung và trích dẫn.

## 4. Các quyết định cần PO và nhóm tích hợp xác nhận

| Quyết định | Mặc định đề xuất khi thử nghiệm |
|---|---|
| Nguồn kho và giá bán | Dùng dữ liệu giả lập có nhãn rõ ràng. Không lấy giá kê khai làm giá bán. |
| Thiếu hàng hoặc chưa có quy tắc đổi thuốc | Dừng chốt toàn đơn, không bán một phần. Tắt gợi ý thay thế đến khi dược sĩ duyệt tiêu chí. |
| Hỏi theo đơn M-14 | Giữ ngoài chat chữ, không tự xóa chức năng cũ của nhóm. |
| Mô hình bổ sung | Tắt mặc định cả hai tính năng LLM. Đánh giá riêng phần so sánh sản phẩm và phần diễn giải nguồn. |

Thanh toán, giao vận và triển khai với đơn thật nằm ngoài đề xuất này.
