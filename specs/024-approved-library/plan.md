# Phương án
FastAPI lọc trạng thái trên PostgreSQL trước khi phân trang, dùng rag.active cho kho chuẩn và lịch sử từ rag.review. React giữ bộ lọc, điều chỉnh trang sau khi ký, luôn mở mục mới với xác nhận trống. Nguồn xuất chỉ gồm nội dung đang hoạt động kèm thông tin truy nguyên, không kèm ghi chú nội bộ. Dùng database demo hiện có, không migration.
