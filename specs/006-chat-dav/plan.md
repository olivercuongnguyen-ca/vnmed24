# Thiết kế
Dùng psycopg chỉ đọc, ghép public.dav_catalog và public.dav_packages. Dùng chung product_card cho /query và /check. Giá wholesale theo unit, stock_status UNKNOWN. Không fallback khi DB lỗi. Kiểm tra 20.480 SKU, 19.132 thuốc, truy vấn, ảnh và giao diện React trên 8044.
