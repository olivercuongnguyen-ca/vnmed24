# Kế hoạch
React → POST /api/v1/demo/chat/query → nhận diện ý định, chọn SKU → đọc PostgreSQL mock và truy xuất đoạn đã duyệt → kết quả từng nguồn. Ứng dụng FastAPI riêng chỉ chạy loopback. Chỉ mục BGE-M3 ONNX 1024 chiều trên đĩa local, xếp hạng bằng HybridRetriever. Duyệt và thu hồi bằng CLI độc lập. Không đổi migration, API thật hoặc cấu hình xác thực.

P1.1 bổ sung [luồng xác nhận bản nháp VLM, phân biệt tên và hoạt chất, bảo mật tồn kho](chat-vlm-update.md). Kiểm thử ghép luồng trước, sau đó so sánh với đầu ra P0 trên cùng tập phát triển theo ba trường của chat.

## Giao diện tải đơn giả lập
Dùng hướng dẫn thiết kế Sites, giữ React và màu nhận diện VNMED24. Vùng tải ảnh ở trạng thái trống, nút đính kèm cạnh ô nhập. Xem trước và sửa trong cùng khung. Kiểm thử Edge, bàn phím, màn hình 375px và luồng VLM.
