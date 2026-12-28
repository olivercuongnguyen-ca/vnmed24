# Vận hành demo Dược thư

Bản local trên http://127.0.0.1:13028/consult dùng project Compose vnmed24-review28. Tài khoản thử nghiệm Dược sĩ → Duyệt nguồn → Hàng chờ đối chiếu. Chọn Ibuprofen, Tác dụng phụ, Tìm đoạn rồi mở mục 2018. Các mục có số hiệu #11–20 chỉ để xem lịch sử. Chọn bộ lọc Gán sai chủ đề để thấy #11 và #15.

1. Đọc cả hai cột và mở các trang gốc. Màu vàng biểu thị dòng khác chữ hoặc ngắt dòng, không kết luận khác biệt chuyên môn. OCR_ERROR cũng bao gồm cảnh báo ranh giới chuyên luận.
2. Kiểm tra đúng tên, dạng, đường dùng, mục, phạm vi và phiên bản. Nếu nguồn không đủ, lưu nháp hoặc yêu cầu sửa. Lưu trước khi chuyển tab. Chọn liên kết đúng khi có nhiều ứng viên.
3. Biên tập nội dung độc lập trong 10–1500 ký tự, không gộp liều cá nhân. Mục không khớp cần ghi kết quả đối chiếu. Khi nội dung lấy từ 2022, không ghi nhầm là trích từ 2018. Các đề mục tham khảo không xuất bản.
4. Dược sĩ phụ trách xác minh và kích hoạt. Trên danh sách Nguồn đang dùng, thu hồi để loại đoạn khỏi truy xuất và chuyển về trạng thái cần sửa. Khi xung đột phiên bản, sao chép phần đang viết và mở lại. Tài khoản demo không thay thế xác thực chuyên môn.

## Khởi động lại trên máy bàn giao

Từ thư mục dự án, cần Docker Desktop, .env hiện có và các PDF trong ../dataset. Các lệnh dưới đây sử dụng lại volume demo, không chạy lại seed. Chạy từng dòng PowerShell.

```powershell
$env:WEB_PORT='13028'
$env:API_PORT='18028'
docker compose -p vnmed24-review28 -f compose.yaml -f compose.review.yaml start db
docker compose -p vnmed24-review28 -f compose.yaml -f compose.review.yaml up --no-deps -d --build api web
```

## Nạp lại trên bản sao V2 trước khi chuyển nguồn

Cần database V2 với 1838 trang và 730 chuyên luận 2022 có sẵn, mount PDF chỉ đọc và Python có pypdfium2. Kiểm tra tên project đích trước khi chạy. Thay vnmed24-review28 bằng tên bản sao nếu thao tác trên một bản sao khác. Đặt DTQG_DIR nếu PDF nằm ở nơi khác. Lưu dữ liệu cục bộ trong .local đã loại khỏi Git.

```powershell
python -B backend/app/dtqg_extract.py ../dataset/duoc-thu-quoc-gia-viet-nam-2018.pdf .local/2018.jsonl
docker compose -p vnmed24-review28 -f compose.yaml -f compose.review.yaml run --rm --no-deps -T api alembic upgrade head
docker compose -p vnmed24-review28 -f compose.yaml -f compose.review.yaml run --rm --no-deps -T -v "${PWD}/.local/2018.jsonl:/tmp/pages.jsonl:ro" api python -m app.dtqg /tmp/pages.jsonl
```

Sau đối soát, thêm --switch vào cuối lệnh nhập để chuyển đúng 10 bản Ibuprofen đã thống nhất. Không dùng tùy chọn này cho kho mới chưa từng công bố. Mỗi lần nhập giữ nguyên các chỉnh sửa. Nếu fingerprint thay đổi phải tạo phiên bản mới. Không tự thay tệp đã nhập.

## Khôi phục

Bản .local/pre020.dump ở schema 0010, ngay trước chuyển đổi. Tạo database trống riêng trên PostgreSQL 16 có pgvector, khôi phục và đối chiếu trước khi trỏ lại ứng dụng phiên bản cũ. Không chạy downgrade trực tiếp lên dữ liệu đã duyệt. Không đưa backup vào Git.

```powershell
docker cp .local/pre020.dump vnmed24-review28-db-1:/tmp/restore020.dump
docker exec vnmed24-review28-db-1 createdb -U vnmed24 review_restore020
docker exec vnmed24-review28-db-1 pg_restore -e -U vnmed24 -d review_restore020 /tmp/restore020.dump
docker exec vnmed24-review28-db-1 psql -U vnmed24 -d review_restore020 -c "SELECT count(*) FROM rag.active"
```

Mốc kiểm tra phục hồi là 10 nguồn và 730 chuyên luận. Khôi phục bản cũ sẽ đưa các nguồn thử gán sai trở lại, cần kiểm soát trước khi sử dụng.
