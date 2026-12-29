# Giai đoạn 2 · Tra cứu DAV theo số đăng ký

**Đã duyệt phương án 1.** Dữ liệu đầu vào là kết quả đợt 1 trong .local/dav-clean. Mục tiêu là thử nghiệm cục bộ, chưa phát hành lên Supabase.

## Nghiệp vụ

- Trang /medicines hiển thị một nhóm cho mỗi SĐK. Tách số nhóm, số sản phẩm và số quy cách. Với nhiều tên hoặc hàm lượng, hiển thị số biến thể và cho xem từng bản ghi.
- Giữ nguyên tìm kiếm, lọc và liên kết theo ID. Một biến thể phải thỏa tất cả bộ lọc. Khi mở nhóm, phân biệt biến thể khớp với các biến thể khác. Phân loại OTC thuộc từng sản phẩm.
- Hiển thị giá theo SKU, đơn vị, ngày và nguồn. Khi có nhiều giá cùng thời điểm mới nhất, hiển thị “Chờ xác minh”, không chọn giá hoặc hiển thị 0 đồng. Chỉ đưa hai mức giá vào đối soát nội bộ.
- Chỉ ghi nhận tín hiệu OTC cần xác minh. Không suy diễn tình trạng lưu hành hoặc hạn lô. Chưa nhập 781 đề xuất bổ sung vào sản phẩm, chưa thay đổi giá đơn hàng.

## Nghiệm thu trên bản DAV tháng 12/2026

17.859 nhóm, 19.132 sản phẩm, 20.480 SKU, 20.479 giá đã chọn. Giữ đủ tám biến thể Cholator. Cophadroxil 500 VD-31429-19 có một SKU chờ xác minh, kể cả khi mở liên kết chi tiết trực tiếp. Dữ liệu gốc và mã định danh hiện có được bảo toàn.
