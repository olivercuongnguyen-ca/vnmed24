# Thử nghiệm P4 nội bộ

Trong thư mục gốc V2, đặt mô hình và PDF theo docs/worker.md.
Dùng tài khoản demo trên loopback. Phiên đăng nhập theo tên không xác minh danh tính người hành nghề.
Không dùng cho tư vấn lâm sàng thực tế. Không đưa PDF, ảnh, token hay OCR vào Git.

## Chạy

```powershell
.\scripts\start-worker.ps1
docker compose -p vnmed24-thang-v2 -f compose.yaml -f compose.p3.yaml up --build -d --wait web
```

Nếu cần xử lý lại bản nguồn đã được phép dùng nội bộ, chạy hai lệnh sau.
Bản nhập hiện có được giữ khi chạy lại cùng dữ liệu. Không đổi phiên bản PDF giữa các lần chạy.

```powershell
& ./.local/main/venv/Scripts/python.exe -B scripts/ocr_dtqg.py
docker compose run --rm --no-deps -v "${pwd}/.local/dtqg:/private/ocr:ro" -v "${pwd}/knowledge/processed/rag_catalog_draft.json:/private/fda.json:ro" api python -m app.import_reviews
```

## Duyệt nguồn

1. Mở [Tư vấn thuốc](http://127.0.0.1:3010/consult), chọn Dược sĩ rồi Duyệt nguồn.
2. Tìm theo tên, ví dụ Paracetamol, xem quyển 2 trang PDF 393. Trang PDF có thể khác số trang in và chứa nhiều chuyên luận. Xác minh tiêu đề, ranh giới đoạn và các trang liền kề.
3. Mở ảnh gốc và chọn đoạn OCR trên máy tính hoặc tự soạn. Với openFDA, đối chiếu nhãn gốc, kiểm tra dạng, đường dùng và quyền sử dụng. Không tự gán nhãn nước ngoài cho tên thương mại ở Việt Nam.
4. Chỉ dược sĩ có thẩm quyền xác nhận nội dung đã kiểm chứng bằng tiếng Việt, theo từng chủ đề. Nếu thiếu căn cứ, để nguyên bản nháp. Tránh liều cá nhân hay sao chép toàn trang.
5. Khi duyệt, BGE-M3 tạo vector 1024 chiều. Nếu không tạo được vector, nội dung chưa được công bố. Thu hồi trong mục Nguồn đang dùng nếu nguồn không còn phù hợp. Kiểm tra câu hỏi mới và đường dẫn trích dẫn sau thu hồi.
6. Đăng xuất, chọn Khách A rồi hỏi tên hoặc hoạt chất đã duyệt. Mở trích dẫn để xem nội dung đã duyệt. Nếu chưa có nguồn, hệ thống báo giới hạn.

## LLM tùy chọn

Mặc định trích nguyên nội dung đã được duyệt. Để thử Qwen3-VL 2B ở chế độ văn bản trên CPU, chạy lệnh sau. Mô hình chỉ sắp xếp các đoạn đã chọn, không viết thêm thông tin. Nếu kết quả không phải hoán vị hợp lệ hoặc dịch vụ lỗi, giữ thứ tự truy xuất.

```powershell
.\scripts\start-summary.ps1
docker compose -p vnmed24-thang-v2 -f compose.yaml -f compose.p3.yaml -f compose.summary.yaml up -d --wait web
```

Để tắt tích hợp Qwen, chạy lại lệnh Compose ở mục Chạy. Khi tắt dịch vụ máy chủ mô hình, chỉ dừng tiến trình riêng tại 8046. Worker BGE và OCR ở 8045 độc lập.

## Đối soát ngày 25/12/2026

- 1.838 trang quét, 890 trang quyển 1 và 948 trang quyển 2. Có 16 trang OCR dưới 200 ký tự, cần kiểm tra bản gốc. Thêm 100 đoạn nháp từ 50 hoạt chất openFDA. Nhập lại vẫn có 1.938 bản nháp.
- Chưa có nội dung y khoa do dược sĩ duyệt. Chưa đánh giá độ chính xác lâm sàng. Không coi trang OCR là chuyên luận đã hoàn chỉnh.
- 38 ca backend đạt, còn cảnh báo Starlette về cookie trong bộ kiểm thử phiên. Kiểm tra độc lập với BGE, pgvector và Qwen trên hai đoạn giả lập trong vnmed24_test. Không xuất bản đoạn thử trên localhost.
- Edge trên màn hình rộng và 390 px. Đã kiểm tra phân luồng, từ chối khi thiếu nguồn, giao diện dược sĩ, xem trang gốc và chọn đoạn OCR. Không truy cập đơn hay DAV trong phiên tư vấn. Không phát sinh đơn bán.
