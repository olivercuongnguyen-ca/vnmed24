# Kết quả VLM/OCR P0 · 24/12/2026

**NO-GO cho cloud và tự động tạo đơn.** Đã chạy trên tập phát triển, chưa nghiệm thu trên tập độc lập. [Hướng dẫn chạy lại và duyệt](../../docs/vlm-local-quickstart.md).

## Dữ liệu và cách đo

- VAIPE được phép chuẩn hóa và kiểm tra nội bộ theo xác nhận của người dùng. Đọc trực tiếp ZIP, lưu 1.173 JSON nháp với 2.844 dòng. Trong 172 trang test, loại một ảnh trùng train theo SHA-256 (VAIPE_P_TEST_32). Có 1.071 đơn train bị gắn ít nhất một cờ cần xem lại, trong đó 133 đơn cần kiểm tra ghép số lượng. Tất cả nhãn chuẩn hóa đều chờ duyệt. Không sử dụng ảnh VAIPE để chạy model hoặc chấm điểm.
- 200 đơn giả lập tạo từ danh mục mock bằng truy vấn chỉ đọc. 220 trang, 530 dòng, 12 đơn vị, 20 dòng thiếu lượng kê, 10 ca phải chặn. 100 đơn phát triển và 100 đơn đánh giá khác bố cục, không trùng ảnh. Các mẫu sử dụng phông chữ Windows, chưa mô phỏng chữ viết tay.
- Model [Qwen3-VL-2B-Instruct GGUF](https://huggingface.co/Qwen/Qwen3-VL-2B-Instruct-GGUF/tree/52d6c8ffea26cc873ac5ad116f8631268d7eb503) Q4_K_M, projector Q8_0, [llama.cpp b13689](https://github.com/ggml-org/llama.cpp/releases/tag/b13689), GPU RTX 4060 Laptop 8 GB, Windows. Quan sát tổng bộ nhớ GPU đang dùng khoảng 3.960 MiB khi thử một trang, không phải đỉnh riêng của model.
- Mỗi trang thực hiện hai lượt độc lập trên ảnh gốc giả lập tại máy. Một lượt định vị vùng, một lượt đọc JSON. Không dùng phản hồi mock để chấm. Bị thiếu bộ nhớ ở lượt đầu. Sau đó chia lô 12 trang và vô hiệu cache RAM. Lưu riêng 28 lượt trang lỗi giao tiếp và chạy lại thành công. Dự đoán sai cấu trúc vẫn tính trượt. Không có chi phí gọi model cloud.

## Độ chính xác đọc trước sửa

100 đơn phát triển, 110 trang, 265 dòng. Đối chiếu vị trí dòng và giá trị sau chuẩn hóa Unicode, hoa thường, dấu cách. Đủ sáu trường chính xác ở 101/265 dòng, 16/100 đơn đúng toàn bộ theo cách chấm. Mỗi trường đều dưới mục tiêu 95%.

| Trường | Đúng | Tỷ lệ |
|---|---:|---:|
| Tên thuốc | 154 | 58,11% |
| Hàm lượng | 185 | 69,81% |
| Số lượng | 178 | 67,17% |
| Đơn vị | 175 | 66,04% |
| Hướng dẫn | 144 | 54,34% |
| Dạng bào chế | 181 | 68,30% |

79/110 trang hợp lệ về cấu trúc. 31 trang có số lượng sai kiểu, ví dụ chuỗi kèm đơn vị thay vì số nguyên. Toàn trang bị từ chối trong phép đo nghiêm ngặt. Có 18 giá trị được điền ở trường có nhãn trống trong kết quả hợp lệ. P95 8,14 giây/trang, tối đa 10,34 giây trên lượt xử lý cuối, không cộng thời gian khởi động và thử lại.

## Điều kiện chặn

- 24/110 trang không có kết quả định vị dùng được. So với nhãn chuẩn, 600/790 vùng nhạy cảm được xác minh đã che hoặc cắt bỏ. 202/265 dòng còn nguyên các vùng thông tin. Những trang không xử lý được không được tính đạt.
- 8 trang còn giao với vùng nhạy cảm mà bước quét tự động chưa cảnh báo, gồm 5 vùng QR và 3 vùng tên bác sĩ. Giao khung chưa khẳng định thông tin còn đọc được. Nhãn chuẩn đã chặn các ảnh này. Không thể dựa vào nhãn chuẩn khi triển khai trên ảnh mới.
- 32 trang bị chặn, gồm đủ 5 ca bắt buộc và 27 trang khác. 78 trang chỉ chờ duyệt. Chưa có ảnh được duyệt nên tỷ lệ rò rỉ trên ảnh đã duyệt chưa đo được. Không có kết nối model cloud.
- 19/19 kiểm thử phần mềm đạt. Không thay thế cho độ chính xác thực nghiệm.

## Trước khi đánh giá độc lập

Ưu tiên ràng buộc kiểu số lượng khi sinh JSON, kiểm tra trùng dòng và cải thiện định vị vùng QR, chân trang. Không tự suy diễn số lượng. Rà soát 110 trang đánh giá bằng người thứ hai rồi mới khóa phiên bản và chạy. Không dùng báo cáo này để duyệt tích hợp thật. Tập phát triển bị chặn vẫn nằm trong mẫu số.

Các tệp chi tiết trên máy nằm dưới `dataset/vlm_benchmark/synthetic/results` gồm development.md, development.json, development-issues.json, raw, decisions, drafts và transport_errors. Không đưa các tệp này vào Git.
