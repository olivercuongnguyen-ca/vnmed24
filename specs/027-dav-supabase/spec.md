# Giai đoạn 3 · Tra cứu DAV với Supabase

**Đã duyệt phương án 1, chỉ mô phỏng local.** Chưa có xác nhận nghiệm thu PO/PM hoặc cho phép ghi lên Supabase.

## Kết quả kiểm tra chỉ đọc

Supabase vnmed24 ở phiên bản 0005_main_ai. Hai view vnmed24.dav_catalog và vnmed24.dav_packages đã cấp SELECT cho vnmed24_api. Không có schema dav như môi trường thử nghiệm. Các bảng gốc có 40.389 dòng giá và 5.248 dòng OTC.

Đối chiếu 19.132 mã thuốc, 17.859 SĐK và 20.480 SKU. Tổng kiểm tra chuỗi SKU, mã thuốc, SĐK và giá gốc theo thứ tự SKU khớp giữa hai nguồn (4cf3878c81519917ac7dbaae6f3cb45e). Đây là đối chiếu dữ liệu đã chọn, chưa xác nhận mọi cột hay sự tương ứng của ID số giữa hai môi trường.

## Mục tiêu

Dùng lại ID và giá gốc trên Supabase. Một nhóm mỗi SĐK, giữ liên kết chi tiết từng biến thể và lọc trước phân trang. Thông tin đối soát chờ duyệt không được tự dùng để thay đổi giá giao dịch, trạng thái lưu hành hoặc nội dung thuốc. Cophadroxil 500 VD-31429-19 phải ẩn giá xung đột trên cả hai trang. Chưa tự bổ sung 781 đề xuất.
