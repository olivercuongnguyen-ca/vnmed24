# Dữ liệu dự kiến
- rx.drafts duy trì owner, original, lines, editor_id và version. Khi gửi duyệt, khóa và đối chiếu phiên bản, liên kết duy nhất tới đơn. Ghi ảnh chụp nội dung phiên bản và ngăn thay đổi ngầm nháp đã gửi.
- orders giữ buyer_id, trạng thái và revision. Lưu dấu duyệt, xác nhận khách, thời điểm và nội dung báo giá đã gửi. Mỗi lần sửa làm mất hiệu lực xác nhận cũ. Không ghép đơn cũ nếu thiếu căn cứ nguồn.
- order_items tham chiếu medicines hoặc partners. Lưu dữ liệu gốc và dữ liệu đã xác minh riêng. Xử lý số lượng thiếu trước khi ghi dòng bắt buộc quantity dương. DAV chỉ dùng đối chiếu.
- order_events ghi tác nhân, trạng thái, phiên bản và lý do. Khóa chống lặp theo khách, hành động, đơn và nội dung. Mã trùng khác nội dung không được trả dữ liệu đơn khác.
- Khóa hàng theo thứ tự ổn định. Gộp số lượng theo thuốc trước khi kiểm tồn. inventory_transactions giữ DISPATCH, RETURN_APPROVED và bổ sung lý do hủy sau xuất. Ràng buộc chống ghi trùng theo đơn, thuốc, nghiệp vụ. return_requests tối đa một yêu cầu toàn đơn theo đề xuất.
- Migration mới sau 0007, kiểm tra dữ liệu trước khi nâng, thử trên DB riêng rỗng và có dữ liệu. Chặn hạ nếu làm mất thông tin. Không tác động Supabase hoặc dữ liệu nghiên cứu.
