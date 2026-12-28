# Triển khai P1

Trên PostgreSQL 16 và pgvector, dùng Alembic 0003 kế tiếp 0002_v2_architecture.
Khóa bảng khi kiểm tra dữ liệu và đổi kiểu. PostgreSQL dựng lại chỉ mục HNSW
theo định nghĩa hiện hành. Kiểm tra chiều trước khi gửi vector xuống DB.
Chạy pytest trên vnmed24_test và thử hạ, nâng lại trên dữ liệu giả lập.
Chỉ cập nhật localhost vnmed24-thang-v2 sau khi kiểm tra thành công.

Để quay lại, dừng ghi, xác nhận không còn vector và dùng alembic downgrade
0002_v2_architecture cùng phiên bản ứng dụng 768. Nếu đã có vector, dừng lại,
sao lưu và chuẩn bị quy trình tạo lại embedding từ nội dung gốc trước khi đổi chiều.
