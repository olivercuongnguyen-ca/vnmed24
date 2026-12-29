# Kho tri thức chuẩn

Tại http://127.0.0.1:13028/consult chọn Dược sĩ → Duyệt nguồn. Hàng chờ mặc định gồm Nháp và Cần sửa. Bộ lọc theo trạng thái, hoạt chất và chủ đề áp dụng cho các nhóm chờ. Số Đã duyệt là tổng số đoạn đang phục vụ chatbot trên toàn kho.

Sau khi ký, ứng dụng mở mục đủ điều kiện tiếp theo trong danh sách đã lọc. Khi đến cuối danh sách, quay về mục đủ điều kiện đầu tiên còn lại. Mục chỉ tham khảo không được tự mở. Hết mục thì quay lại danh sách.

Chọn Đã duyệt hoặc Kho tri thức chuẩn. Tìm theo tên thuốc, nội dung hoặc nguồn. Mở Lịch sử chỉnh sửa để xem thay đổi và ghi chú. Thu hồi sẽ loại đoạn khỏi chatbot và trả bản nháp liên kết về Cần sửa.

Xuất JSON hoặc CSV lấy lại nguồn đang hoạt động tại thời điểm xuất và lọc theo ô tìm kiếm trên mọi trang. Xóa ô tìm kiếm để xuất toàn bộ. JSON giữ nguyên nội dung và danh sách tên tương đương, phù hợp để chuyển dữ liệu. CSV có BOM UTF-8 và bảo vệ ô có thể được phần mềm bảng tính diễn giải thành công thức. Các tệp này không bao gồm lịch sử nội bộ, không thay thế bản sao PostgreSQL và không tự động nhập vào máy khác.

Ngày 29/12, API và PostgreSQL cùng ghi nhận 14 đoạn Đọc lại, 6.366 Cần quyết định, 8.545 Chỉ tham khảo và 2 nguồn đang dùng. Nội dung hai nguồn khớp với hai bản ký. Không thực hiện thêm giao dịch ký hoặc thu hồi. Chưa kiểm tra tải tệp hoặc thao tác chuyển sau khi ký trên trình duyệt.
