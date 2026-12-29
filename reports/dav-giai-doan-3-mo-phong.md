# Giai đoạn 3 · Kết quả mô phỏng danh mục DAV

**Phương án 1 đã đạt kiểm thử kỹ thuật cục bộ.** Chưa kết nối hoặc ghi lên Supabase trong lần triển khai này. Chưa có quyết định phát hành.

## Phạm vi và số liệu

PostgreSQL 16 riêng dùng cấu trúc DAV của migration 0004_dav_catalog, mô phỏng bảng thuốc nền và hai view của schema vnmed24. Đây là mô phỏng phần danh mục, không phải bản sao toàn bộ dự án Supabase. Dữ liệu tái tạo từ hai tệp nguồn DAV tháng 12/2026. Tổng kiểm tra SKU, mã thuốc, SĐK và giá gốc khớp mốc đã đối chiếu trước đó.

| Nội dung | Kết quả |
|---|---|
| Dữ liệu nguồn | 40.389 dòng kê khai và 5.248 dòng OTC |
| Quét 179 trang API | 17.859 SĐK duy nhất, 19.132 sản phẩm và 20.480 SKU |
| ID trong mô phỏng | 100002–119133, loại bản ghi mẫu không thuộc DAV |
| Tìm paracetamol | 268 sản phẩm trong 251 nhóm |
| Giá | 20.479 giá được chọn, 1 SKU chờ xác minh |
| Kiểm thử giao diện Edge | 5/5 đạt, gồm màn hình 375 px, bộ lọc, liên kết ID và lỗi 503 mô phỏng |

## Kiểm soát rủi ro

- Tài khoản API mô phỏng có SELECT trên hai view và hai bảng phụ. Đã kiểm tra PostgreSQL từ chối đọc trực tiếp bảng giá gốc, OTC gốc, thuốc và giá sản phẩm. Quyền thực tế trên Supabase rộng hơn, cần kiểm tra riêng trước phát hành.
- Thử nhập lại, sai SĐK và sai giá trong giao dịch. Bản sai bị từ chối, 20.480 trạng thái giá vẫn còn sau hoàn tác. Khi thiếu trạng thái SKU, API không hiển thị giá.
- Chạy thử API khi tắt gom nhóm. Tra cứu theo ID vẫn ẩn giá xung đột Cophadroxil 500. Kiểm tra hồi quy đường dẫn DAV v2 của giai đoạn 2 đạt.
- Đã dùng pg_dump và pg_restore để khôi phục **schema mô phỏng** sang dav_restore_027 trong cùng cụm local. Đếm lại khớp cả hai nguồn, sản phẩm, SKU, nhóm SĐK và một trạng thái xung đột. Đây không phải bản sao lưu cloud.
- OpenAPI không còn đăng ký trùng các đường dẫn danh mục. Còn cảnh báo mã thao tác trùng ở phân hệ đơn thuốc và health ngoài phạm vi. Thư viện kiểm thử cũng cảnh báo thay đổi tương lai của TestClient.

## Trước khi xem xét phát hành

Giữ nguyên 781 đề xuất bổ sung chờ nghiệp vụ. Chưa xác minh pháp lý hạn đăng ký. Cần PO/PM duyệt, xác nhận quyền dịch vụ, chứng chỉ, thông tin kết nối, sao lưu và thử phục hồi dữ liệu cloud trước bất kỳ thao tác ghi nào. Đợt này chưa bật chế độ nhóm cho DB_TARGET=supabase.

[Hướng dẫn chạy lại](../specs/027-dav-supabase/quickstart.md) · [Tra cứu local](http://127.0.0.1:13027/medicines) · [Thống kê](http://127.0.0.1:18027/api/v1/medicines/stats)
