# P3 · Thử đơn ảnh trên V2 local

Chỉ dùng dữ liệu giả lập. Đăng nhập demo theo tên tài khoản, không dùng cho dữ liệu bệnh nhân thật.
Bản này dùng project Docker vnmed24-thang-v2 và worker Windows trong V2 (xem docs/worker.md).
Giữ nguyên venv, mô hình Qwen3-VL, RapidOCR và tệp service_token của worker.
Compose local dùng COMPOSE_FILE=compose.yaml;compose.p3.yaml trong .env trên Windows.
Không đưa .env, ảnh, mô hình hoặc token lên Git.

```powershell
# Tại thư mục gốc V2
.\scripts\start-worker.ps1
docker compose -p vnmed24-thang-v2 -f compose.yaml -f compose.p3.yaml up --build -d --wait web
```

1. Mở [website](http://127.0.0.1:3010/), chọn Khách A. Gửi ảnh giả lập PNG hoặc JPEG tối đa 10 MB, mỗi lần một trang. Không nhận PDF trong P3.
2. Đăng xuất và chọn Dược sĩ, mở bản nháp, kiểm tra từng dòng với ảnh gốc. Sửa, đối chiếu DAV và chọn quy cách nếu có đủ căn cứ, rồi lưu bản nháp.
3. Mở lại bằng Khách A. Khách B không được xem ảnh này. Dùng [Tra cứu DAV](http://127.0.0.1:3010/medicines) để kiểm tra kê khai độc lập.
4. Khi worker lỗi, kiểm tra .local/main/v2-worker.log trong thư mục V2. Gửi lại sau khi worker sẵn sàng. Không dùng kết quả mô phỏng thay cho kết quả đọc ảnh.
5. Kiểm thử backend với `docker compose --profile test run --rm --build tests`. Chỉ chạy trên DB thử.

## Kết quả 25/12/2026

- 34 kiểm thử đạt, một cảnh báo cookie của Starlette. V2 ở 0005_image_review.
- Edge trên máy và chiều rộng 390 px. Tìm paracetamol được 268 thuốc, mở được quy cách và giá kê khai.
- Ảnh phát triển SYN-000-p1.png qua worker thật tạo nháp số 1. Worker nhận hai tên thuốc và hàm lượng nhưng để trống cả hai số lượng và thiếu dạng của dòng thứ hai.
- Đối chiếu bằng mắt rồi sửa thành 5 ống, 3 viên và bổ sung dạng dòng thứ hai. Chọn quy cách Bromhexin và lưu. Dixasyro chưa xác minh nồng độ nên chỉ hiển thị tham khảo.
- Kiểm tra ba tài khoản demo. Sau kiểm thử còn một nháp giả lập, không có đơn bán. Dữ liệu 10 thuốc kinh doanh không thay đổi.
- Chưa đánh giá độ chính xác trên tập độc lập. Chưa triển khai giao dịch hoặc tư vấn RAG.
