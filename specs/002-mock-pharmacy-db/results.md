# Biên bản kiểm kê · 24/12/2026

Đã nạp thật vào PostgreSQL 16 local `vnmed24_mock`, Alembic `0002_mock`, profile `demo`, seed 42, ngày mô phỏng 24/12/2026. [Hướng dẫn kết nối và truy vấn](../../docs/mock-db-quickstart.md).

## Đối soát nguồn

| Chỉ tiêu | Số lượng |
|---|---:|
| Dòng giá đã đọc | 40.389 |
| Không còn hiệu lực, bị xóa hoặc ngừng hoạt động | 4.328 |
| Số đăng ký ngoài mẫu nhận diện | 2.807 |
| Thiếu trường sản phẩm hoặc quy cách | 11.592 |
| Ngày kê khai thiếu hoặc sai định dạng | 13 |
| Đạt bộ lọc giá và sản phẩm | 21.649 |
| Dòng gộp khi chọn giá mới nhất cho từng SKU | 1.169 |
| SKU sau chuẩn hóa | 20.480 |
| Sản phẩm phân biệt | 19.132 |
| Dòng OTC đã đọc | 5.248 |
| Dòng OTC đủ điều kiện đối chiếu | 5.067 |
| Dòng OTC hết hạn hoặc có cờ rút đăng ký | 181 |

Tổng hai tệp 45.637 dòng. Mỗi dòng giá bị loại chỉ tính một lý do theo thứ tự bộ lọc. Chấp nhận số đăng ký 12 chữ số hoặc dạng chữ cái Latin, dấu gạch nối, số, dấu gạch nối, số. Đây là quy ước nhập thử, không xác định tính hợp pháp của số đăng ký. Giá mới nhất theo thời điểm kê khai, nếu trùng chọn dav_id lớn hơn. Không tự đổi đơn vị.

11 sản phẩm OTC và 19.121 UNKNOWN. Điều kiện khớp yêu cầu một dòng OTC đủ điều kiện trùng số đăng ký mới hoặc cũ, tên, hoạt chất, hàm lượng, dạng và nhà sản xuất. Không có nguồn riêng xác nhận RX.

## Dữ liệu vận hành mô phỏng

- 1 kho, 1.000 SKU kinh doanh, 2.500 lô. Đủ hàng 650, sắp hết 150, hết 100, sắp hết hạn 50, chỉ còn lô hết hạn 50.
- 3.610 biến động. Theo tổng số đếm trên nhiều đơn vị bán, 154.550 mở kho trừ 1.379 đã xuất bằng 153.171 tồn vật lý. Giữ 2.198 trừ 159 đã giải phóng và 1.379 đã xuất còn 660. Khả dụng 149.386 sau khi trừ giữ và loại tồn hết hạn.
- 100 khách, 3 dược sĩ, 300 đơn thuốc. Trong 250 báo giá có 17 nháp, 17 đã gửi, 16 hủy và 200 chấp nhận.
- 200 đơn bán gồm 25 xác nhận, 35 chuẩn bị, 40 đang giao, 85 hoàn tất và 15 hủy. 400 dòng bán, 585 sự kiện, 160 vận đơn, tổng phí vận chuyển 0 VND.

## Kiểm thử

- CLI verify thành công trên demo. Hai profile tạm small (50 SKU kinh doanh, 125 lô, 10 đơn) và full (20.480 SKU, 51.200 lô, 1.000 đơn) đạt kiểm tra số lượng và đối soát khi seed.
- 6 kiểm thử mock đạt trên PostgreSQL test, bao gồm tranh chấp đơn vị cuối, rollback khi thiếu hàng, FEFO, thay giá, chặn Supabase và nạp lặp. Thử thêm lệnh RESTOCK 500 trên DB test, lần gọi lặp giữ nguyên 500. Seed lại giữ nguyên 2.501 lô test.
- 4 kiểm thử foundation đạt trên CSDL tạm chỉ chạy 0001. 14 kiểm thử dữ liệu và hợp đồng RAG đạt trong môi trường Python local.
- Không thao tác dữ liệu Supabase hay DB ứng dụng. Chưa kiểm thử tích hợp v2, API, OCR hoặc giao diện. Chưa có xác nhận thao tác độc lập từ thành viên khác.
