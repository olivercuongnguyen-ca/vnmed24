# Phương án phát hành có thể quay lui

1. Dựng bản mô phỏng schema vnmed24 cục bộ từ dữ liệu DAV đã kiểm tra. Kiểm thử với ID số khác local và quyền SELECT chỉ trên view. Không chạy cloud_init, seed, import_dav hoặc alembic upgrade head trên cloud.
2. Dùng hai view có sẵn cho dữ liệu sản phẩm. Thay điều kiện chỉ nhận dav_groups_test bằng lựa chọn nguồn rõ ràng, giữ mặc định cũ. Dùng chung logic truy vấn nhóm, chọn đúng router theo đích DB, kiểm tra cả OpenAPI. Giữ nguyên loại dữ liệu của liên kết ID và các chức năng ngoài danh mục.
3. Trước khi ghi, xác nhận PO/PM, sao lưu schema vnmed24 ở nơi riêng, thử phục hồi trên PostgreSQL biệt lập và đối chiếu số liệu. Nếu thiếu quyền, sai tổng kiểm tra, chưa xác minh giá hoặc không phục hồi được thì dừng phát hành.
4. Khi được duyệt ghi, tạo các bảng phụ phiên bản riêng cho nhóm SĐK và trạng thái SKU trong schema vnmed24. Chỉ cấp SELECT cần thiết cho vnmed24_api. Không ghi đè bảng, view hoặc quyền đang có. Kiểm tra ánh xạ, số dòng, giá và quyền trong giao dịch trước commit. Từ chối dữ liệu khác phiên bản, không hiển thị giá thiếu trạng thái như giá đã duyệt.
5. Mở thử trên ứng dụng staging. Kiểm tra 179 trang, 251 nhóm paracetamol ứng với 268 sản phẩm, 8 biến thể Cholator, 20.479 giá hiển thị và 1 giá chờ xác minh. Kiểm tra cảnh báo, API lỗi và vai trò ứng dụng. Chỉ bật chính thức sau nghiệm thu.
6. Nếu phát sinh lỗi, tắt tuyến tra cứu nhóm và chuyển về phiên bản đã kiểm thử. Nếu bản cũ có thể lộ giá xung đột, tạm ẩn giá cho tới khi có bản an toàn. Giữ dữ liệu gốc, không tự động xóa bảng phụ.

## Điều kiện hiện tại

Plugin Supabase truy vấn được dữ liệu. Máy chưa có .local/supabase/ca.crt và app_password để chạy API trực tiếp với vai trò ứng dụng. File admin_password dùng cho quy trình quản trị cũng chưa có. Xem docs/supabase.md, không gửi bí mật qua chat. Có thể triển khai và thử toàn bộ phần mô phỏng trước khi có các tệp này.
