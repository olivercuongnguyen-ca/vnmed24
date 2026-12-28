# Hợp đồng đã duyệt · 28/12/2026
Tiền tố /api/v1. Dùng phiên V2. Không trả giá vốn, khóa lưu trữ, khóa lặp hay dữ liệu ảnh cho giao nhận. Không trả giá vốn cho khách.

| STT | Phương thức và đường dẫn | Quyền và kết quả |
|---|---|---|
| 1 | POST /orders/from-prescription | BUYER gửi file hoặc draft_id và phiên bản, đúng một nguồn. Tạo hồ sơ xử lý, chưa ghi nhận bán. |
| 2 | GET /orders | Danh sách của khách đang đăng nhập |
| 3 | GET /orders/{id} | Chủ sở hữu xem dòng, báo giá và trạng thái |
| 4 | POST /orders/{id}/confirm | Chủ sở hữu xác nhận đúng revision và khóa chống lặp |
| 5 | POST /orders/{id}/cancel | Chủ sở hữu hủy khi chưa SHIPPING, kể cả khi đã xuất theo quy tắc bù tồn |
| 6 | POST /orders/{id}/returns | Chủ sở hữu gửi lý do sau DELIVERED, một yêu cầu cho cả đơn |
| 7 | POST /orders/{id}/delivery-status | Chỉ SHIPPER. SHIPPING rồi DELIVERED |
| 8 | GET /pharmacist/orders | Dược sĩ xem hàng đợi |
| 9 | GET /pharmacist/orders/{id} | Dược sĩ xem chi tiết nghiệp vụ |
| 10 | GET /pharmacist/orders/{id}/document | Dược sĩ mở chứng từ gốc, không lưu cache công khai |
| 11 | PATCH /pharmacist/orders/{id}/items | Sửa dòng, nguồn, số lượng, giá, duyệt và gửi báo giá bằng hành động tường minh |
| 12 | POST /pharmacist/orders/{id}/dispatch | Dược sĩ xuất phiên bản đã được khách xác nhận, kiểm tra tồn lần cuối |
| 13 | POST /pharmacist/orders/{id}/reject | Dược sĩ từ chối trước xuất, bắt buộc lý do |
| 14 | POST /pharmacist/returns/{returnId}/decision | Dược sĩ duyệt hoặc từ chối yêu cầu đang chờ |

## Vòng đời đề xuất
Tạo từ nháp → PENDING_PHARMACIST. Chỉ gửi báo giá đầy đủ sau duyệt → PENDING_RECONFIRM. Khách xác nhận đúng phiên bản → PENDING_PHARMACIST có dấu xác nhận riêng. Mọi chỉnh sửa trước xuất xóa xác nhận và buộc báo giá lại. Dược sĩ xuất → APPROVED_DISPATCH → SHIPPING → DELIVERED → RETURN_REQUESTED → RETURNED hoặc RETURN_REJECTED. Dùng dấu xác nhận để phân biệt chờ duyệt với chờ xuất. CANCELLED và REJECTED kết thúc xử lý.

Giá nội bộ lấy niêm yết hiện hành khi báo giá, khóa giá đã xác nhận. Hàng đối tác cần đối tác hoạt động và giá vốn, trần làm tròn xuống. Tồn nội bộ trừ khi xuất, cộng lại đúng một lần khi hủy sau xuất trước SHIPPING hoặc khi duyệt hoàn. Đối tác không ghi tồn nội bộ. Không hạch toán thanh toán thật.

## Lỗi
401 thiếu phiên, 403 sai vai trò, 404 không tồn tại hoặc ngoài quyền, 409 xung đột phiên bản, khóa, trạng thái hoặc tồn, 413 quá lớn, 415 sai định dạng, 422 dữ liệu không hợp lệ, 429 worker bận, 503 dịch vụ không sẵn sàng. Không tạo đơn rỗng khi đọc ảnh thất bại. Nháp thiếu số lượng để dược sĩ sửa, không tự gán 1.
