# Migration 0004_dav_catalog_v2 sau 0003_embedding_1024

Dùng schema dav riêng. Giữ nguyên các bảng public của Minh. Nạp bằng COPY theo
lô từ hai CSV chỉ đọc đã kiểm tra SHA-256. Khóa phiên nhập, lưu tiến độ và chỉ
mở hai view dav.catalog, dav.packages khi đối soát đạt. Tệp nguồn giữ ở máy.
Không hạ migration khi đã có dữ liệu nhập. Kiểm tra bằng DB thử trước khi áp
dụng trên project vnmed24-thang-v2. Chưa mở endpoint hay tích hợp chat.
