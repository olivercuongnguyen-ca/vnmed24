# Đợt 1 · Làm sạch DAV ngoại tuyến

Người phụ trách dữ liệu cần một nhóm cho mỗi SĐK và khả năng truy ngược từng biến thể, quy cách và dòng giá. PM cần số liệu trước và sau, dược sĩ cần hàng đợi có bằng chứng.

## Quyết định đã chốt
- Chỉ đọc bản DAV tháng 12/2026 đã ghim. Xuất bộ riêng, không đổi Supabase, API, mã thuốc hay đơn hàng.
- Dùng khóa sản phẩm và SKU hiện hành. Chỉ dùng so khớp bỏ dấu câu để phân loại nghi vấn. Không tự duyệt nhà sản xuất, hàm lượng, SĐK cũ hoặc giá xung đột.
- Mỗi dòng giá có một kết quả chính, có thể có nhiều cảnh báo. Đối chiếu OTC theo mã hiện tại và cũ chỉ là tín hiệu. Hạn đăng ký khác hạn lô và hiệu lực giá.

## Nghiệm thu
Bảo toàn 40.389 dòng giá, 5.248 OTC, 20.480 SKU. Đối soát 11.592 dòng thiếu, 2.807 SĐK ngoài mẫu, 1.120 nhóm nhiều sản phẩm, 260 nhóm lệch giá cùng quy cách. Hai lần chạy cùng đầu vào phải giống từng byte.
