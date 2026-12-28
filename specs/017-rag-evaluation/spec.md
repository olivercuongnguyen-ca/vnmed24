# P5 — Đánh giá truy xuất tư vấn trên localhost

Đã duyệt và kiểm thử trên dữ liệu giả lập ngày 25/12/2026.

## User Scenarios & Testing

- US1 (P1) Dược sĩ muốn biết câu hỏi theo tên, bí danh, không dấu hoặc nhiều chủ đề có trả đúng đoạn và trích dẫn. Kiểm tra trên dữ liệu giả lập có nhiều đoạn cạnh tranh.
- US2 (P1) Khách hỏi về bản nháp, nguồn bị rút, giá, tồn kho hoặc đơn hàng. Không trả nội dung thiếu nguồn hay gọi kho và đơn. Câu hỏi cá nhân chuyển dược sĩ theo quy tắc P4.
- US3 (P2) Người vận hành cần phân biệt kết quả kiểm thử với chất lượng trên nguồn thực. Báo riêng trạng thái chưa đủ dữ liệu nếu chưa có đoạn được duyệt.

## Requirements

Chỉ chạy nội bộ. Giữ nguyên quyền duyệt của dược sĩ. Đo truy xuất với BGE-M3 thật 1024 chiều và pgvector trong DB test, phân biệt trường hợp dự phòng từ khóa. Không tải PDF hay OCR lên dịch vụ ngoài. Không thay đổi migration, giao diện, luồng ảnh hoặc logic bán hàng.

## Success Criteria

Ít nhất 30 ca có đáp án kỳ vọng xác định trước. Báo số ca đúng đoạn đầu tiên trên tổng số ca có một đáp án, tỷ lệ đúng tập trích dẫn và tỷ lệ từ chối đúng. Không chấp nhận rò rỉ nguồn nháp, nguồn đã thu hồi hay truy vấn kho và đơn. Không tính ca chưa chạy là đạt. Không suy diễn độ chính xác y khoa.

## Assumptions

Chưa có bộ câu hỏi được dược sĩ xác nhận. Quyền xử lý nội bộ hai PDF chỉ áp dụng cho việc tạo nháp. Không tự duyệt hay đưa bản nháp vào chỉ mục đang phục vụ khách.
