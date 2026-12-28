# VLM/OCR P0 · Thử nghiệm nội bộ trên Windows

[Phạm vi](../specs/003-vlm-ocr-local/spec.md) · [Đề xuất](vlm-ocr-dataset-proposal.md) · [Kết quả phát triển](../specs/003-vlm-ocr-local/results.md)

Chạy PowerShell tại thư mục gốc dự án. Máy triển khai dùng Python 3.12, RTX 4060 Laptop 8 GB, llama.cpp b13689, Qwen3-VL-2B-Instruct Q4_K_M và bộ chiếu Q8_0. Cần Docker Compose đang chạy mock-db nếu muốn tạo lại ảnh. Không cần API key cloud.

## Môi trường và dữ liệu

Máy hiện tại đã có thư viện và model tại `.local/vlm`. Trên máy mới dùng `./vlm/setup.ps1` với uv, curl và tar. Script tải tài nguyên công khai, xác minh SHA-256 model, runtime và dữ liệu OCR trước khi dùng. Không chạy lại setup khi model đang chạy. Đường dẫn dataset và .local phải được bỏ qua trong Git.

```powershell
$env:PYTHONUTF8='1'
$py='.local/vlm/env/Scripts/python.exe'
& $py -m pytest -q vlm/test_pipeline.py
& $py -m vlm.verify
```

Dùng `& $py -m vlm.synthetic` để tạo lại 200 đơn mô phỏng. Lệnh chỉ SELECT danh mục SKU bán được từ vnmed24_mock. Mẫu là ảnh dựng bằng Pillow, không có chỉ định điều trị. Tách theo người và bố cục, kể cả trang cùng đơn. Thay đổi nguồn, font hoặc quy tắc có thể thay ảnh. Trước khi tái tạo phải lưu riêng bản benchmark đang dùng để giữ chứng cứ. Lệnh verify kiểm tra schema, trùng ảnh, phạm vi tọa độ, chia tập và ghi quality.json.

Riêng VAIPE, chỉ khi có quyền nội bộ mới chạy `& $py -m vlm.vaipe`. Lệnh đọc trực tiếp ZIP tại máy, chỉ dùng phần prescription. Manifest tham chiếu vào ZIP, không nhân bản ảnh gốc. Dữ liệu chuẩn hóa dưới `dataset/vlm_benchmark/vaipe/private/normalized` vẫn phải rà soát, không dùng làm đáp án chính thức. Tọa độ gần nhất chỉ là gợi ý. Các nhãn khác thuốc không được chép nội dung ra JSON. Không có đường gọi model cloud hoặc đưa VAIPE vào tập giả lập.

## Đo baseline trên tập phát triển

```powershell
& $py -m vlm.infer
& $py -m vlm.evaluate
& $py -m vlm.review
& $py -m vlm.report
```

- Inference tự mở máy chủ tạm tại 127.0.0.1 với cổng động và khóa ngẫu nhiên, chỉ dùng HTTP loopback, tắt giao diện, chạy offline, đóng sau mỗi 12 trang. Không ghi request vào log. Lần đầu có thể thêm `--limit 5`. Chạy lại tiếp tục các trang chưa có kết quả cùng phiên bản và checksum, giữ các dự đoán lỗi. Chỉ thử lại trang lỗi giao tiếp OSError, lưu lượt lỗi trong transport_errors. Không chạy hai phiên cùng ghi kết quả.
- Mỗi ảnh giả lập được đọc bằng hai lệnh riêng, tìm khung và trích thuốc. Phép đo trích thuốc sử dụng ảnh gốc nội bộ để tách lỗi đọc khỏi lỗi cắt vùng. Kết quả local và mock không phải kết quả cloud.
- `dataset/vlm_benchmark/synthetic/results` chứa raw, drafts, decisions, review, development.md, development.json và development-issues.json. Đọc cảnh báo trước khi sử dụng. Không chuyển nháp sang đơn bán. JSON sai loại, khóa lạ, thứ tự dòng hoặc cấu trúc bị từ chối toàn trang. Không tự chuyển "2 viên" thành số hoặc suy diễn lượng kê từ liều.
- Chấm từng dòng theo thứ tự trang và số dòng, chuẩn hóa Unicode NFC, hoa thường và khoảng trắng. Sai schema tính trượt toàn bộ trường của trang. Đếm riêng dòng thừa và tự điền khi nhãn rỗng. Độ trễ gồm hai lần gọi model, kiểm tra và xử lý ảnh, không gồm khởi động model hay người duyệt.

## Rà soát và chặn gửi

Xem `development-review.html` trong thư mục synthetic. Khung Qwen chuẩn hóa 0–1000 được quy đổi ra pixel. Hệ thống tô kín và tạo PNG mới, quét mã bằng ZXing, OCR tiếng Việt bằng Tesseract. Bộ benchmark dùng thêm nhãn chuẩn để chặn ảnh còn vùng nhạy cảm hoặc mất trường thuốc. Đây là đối soát riêng của dữ liệu mô phỏng, chưa chứng minh hiệu quả trên ảnh chưa gán nhãn.

Chỉ khi kiểm tra trực quan ảnh PENDING đạt yêu cầu, người duyệt mới chạy mẫu lệnh dưới đây với SHA-256 và mã người duyệt thật của lần rà soát. Tệp đổi nội dung cần rà lại. ALLOW chỉ dành cho hàm giả lập nội bộ trả phản hồi rỗng, không cấp quyền cloud.

```powershell
& $py -m vlm.gate SYN-000-p1 --reviewer "MA_NGUOI_DUYET" --approve-sha256 "SHA256_CUA_PNG_DA_XEM"
```

Tập evaluation tách khỏi phát triển. Người thứ hai đối chiếu 110 trang tại `evaluation-review.html`, kiểm tra nhãn, khung và quyết định chặn. Nếu đạt, xác nhận bằng `private/evaluation_review.json` trong synthetic với reviewer, approved=true, version và review_digest từ quality.json mới kiểm tra. Không tạo xác nhận nếu còn bất đồng. Sau đó chạy infer và evaluate với `--split evaluation`. Phiếu cục bộ là thủ tục kiểm soát thử nghiệm, chưa có chữ ký xác thực. Phải giới hạn quyền truy cập thư mục, bảo vệ ổ lưu và chốt lịch xóa trước khi mở rộng.

Không gửi ảnh, JSON hoặc HTML rà soát lên GitHub. Không dùng số liệu phát triển để công bố đạt SC-03. Nếu nghi ngờ lộ định danh, ngừng duyệt, rà soát lại và bổ sung ca kiểm thử.
