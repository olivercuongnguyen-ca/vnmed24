# Kế hoạch 002

PostgreSQL 16 và Docker Compose tách volume. Alembic riêng gọi lại 0001_foundation. Python đọc CSV, tổng hợp theo khóa chuẩn hóa và ghi hàng loạt bằng psycopg. Chốt cấu hình lần seed đầu tiên. Khóa giao dịch khi nhập và khóa lô theo thứ tự FEFO khi giữ hàng.

Kiểm thử trên DB test tạm trước khi nạp demo. Kiểm tra tính lặp, cạnh tranh, rollback, số lượng và đối soát SQL sau khi nạp. Dùng ngày 2026-12-24 và seed 42.
