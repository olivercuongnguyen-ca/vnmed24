# VNMED24 · Kiểm tra đặc tả 23/12/2026

[Đặc tả](../spec.md) và [bảng đối chiếu PO](../po-mapping.md). Dấu chọn phản ánh nội dung đã rà soát, không xác nhận đã triển khai.

## Chất lượng nội dung

- [x] Đủ ngữ cảnh, kịch bản, yêu cầu, kết quả và giả định.
- [x] Nêu nhu cầu người mua và dược sĩ, phân biệt hai vai trò.
- [x] Mô tả kết quả bằng ngôn ngữ nghiệp vụ.
- [x] Tách lựa chọn công nghệ sang kế hoạch.

## Độ đầy đủ

- [x] Mỗi story PO có mã yêu cầu, nhiệm vụ, tuần và ca UAT.
- [x] Phân biệt AI đọc ảnh với quyền duyệt của dược sĩ.
- [x] Nêu lỗi ảnh, trường thiếu, sửa, từ chối và bổ sung.
- [x] Giá nhập tay, tổng tự tính và chống tạo đơn trùng.
- [x] Hủy trước giao và kiểm tra thứ tự trạng thái.
- [x] Loại chức năng ngoài phạm vi PO.
- [x] Nêu giả định và quyết định chờ PO.
- [x] Tách M-11 khỏi mười story gốc và dùng đúng hai vai trò.

## Sẵn sàng trình duyệt

- [x] Đo riêng từng trường trên ít nhất 100 ảnh trước sửa.
- [x] Giữ đủ bốn điều kiện nghiệm thu PO.
- [x] Có ca thử RAG đúng nguồn và ngoại lệ.
- [x] Sáu tuần gồm đóng băng cuối tuần 5 và UAT tuần 6.

## Chờ xác nhận

- [ ] PO duyệt M-11 và lịch tích hợp trong sáu tuần.
- [ ] PO xác nhận bộ trường, quy tắc chấm, thiếu hàng, phí, mốc hủy và phân loại Critical.
- [ ] Người dùng duyệt phương án trước khi triển khai.