# Nghiệm thu giai đoạn 2 · Tra cứu thuốc DAV trên máy thử nghiệm

**Kết quả kỹ thuật đạt trên local.** Chưa triển khai lên Supabase. Không thay đổi đơn hàng, kho, dữ liệu gốc hoặc cơ chế chọn thuốc tự động.

| Chỉ tiêu | Kết quả |
|---|---:|
| CSV khớp SHA-256 với đợt 1 | 11/11 |
| Dòng giá và OTC gốc | 40.389 và 5.248 |
| Sản phẩm còn truy xuất được | 19.132 |
| SĐK hiển thị ở cấp danh sách | 17.859 |
| Quy cách | 20.480 |
| Giá được hiển thị | 20.479 |
| SKU chờ xác minh giá | 1 |

## Kết quả kiểm thử

- Kiểm tra 179 trang API, mỗi trang tối đa 100 nhóm. Không lặp SĐK. Chênh lệch 1.273 dòng ở cấp danh sách do gom nhóm, không xóa sản phẩm.
- Tìm paracetamol trả về 251 nhóm, đủ 268 sản phẩm của API cũ. Lọc theo biến thể và quay lại danh sách giữ truy vấn.
- [Cholator](http://127.0.0.1:13026/medicines?registration=893710257225) giữ đủ tám biến thể. Giao diện không tràn ngang ở chiều rộng 375 px trong tình huống này.
- [Cophadroxil 500](http://127.0.0.1:13026/medicines?registration=VD-31429-19) có hai kê khai cùng thời điểm. Giá hiển thị “Chờ xác minh” cả ở nhóm và liên kết ID. Giá gốc vẫn lưu riêng.
- Gắn cảnh báo cho 501 SĐK khác thông tin nhà sản xuất, 260 SĐK chênh giá cùng quy cách và 4 SĐK có cờ OTC. Các nhóm có thể giao nhau. Hạn đăng ký chưa được xác minh.
- Thử nạp lại trong giao dịch, thiếu tệp, sai mã và sai giá. Tất cả kiểm tra đạt, dữ liệu sau lỗi giữ nguyên. 7/7 kiểm thử đợt 1 và 5/5 kiểm thử Playwright trên Edge đạt, gồm mô phỏng lỗi 503. TypeScript và Vite dựng thành công, có cảnh báo kích thước gói JS.

## Việc còn lại trước khi phát hành

781 đề xuất bổ sung chưa được duyệt. Cần nghiệp vụ xác minh các trường hợp thiếu dữ liệu, giá xung đột và tình trạng đăng ký. Khi chuyển sang Supabase cần đối chiếu schema, ID, phương án sao lưu và duyệt phát hành riêng. Kết quả hiện tại chỉ áp dụng cho PostgreSQL thử nghiệm và giao diện Vite local.

[Hướng dẫn chạy và kiểm tra lại](../specs/026-dav-groups/quickstart.md)
