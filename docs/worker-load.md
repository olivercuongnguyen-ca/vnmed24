# Đo tải worker Windows · 28/12/2026

Máy Windows 16 GB, worker 8145, Qwen3VL 2B Q4_K_M và BGE-M3 ONNX. Ảnh giả lập SYN-000-p1.png. Mỗi mức có tám yêu cầu cho từng tác vụ. Dùng lệnh `python scripts/worker_load.py <ảnh-giả-lập> --port 8145`. Độ trễ tính trên yêu cầu thành công, thông lượng tính mọi yêu cầu kể cả từ chối.

## Trước khi giới hạn chờ

|Đồng thời|Tác vụ|Kết quả|p50 s|p95 s|Tổng yêu cầu/s cả nhóm|
|---|---|---|---|---|---|
|1|extract|{'200': 8}|4.989|6.528|0.34|
|1|nearby|{'200': 8}|3.429|4.704|0.34|
|1|embed|{'200': 8}|0.048|0.081|0.34|
|2|extract|{'200': 8}|5.117|8.62|0.36|
|2|nearby|{'200': 3, 'TimeoutError': 5}|7.541|8.019|0.36|
|2|embed|{'200': 8}|3.661|8.09|0.36|
|4|extract|{'200': 4, '429': 4}|5.751|11.303|0.58|
|4|nearby|{'200': 2, 'TimeoutError': 6}|0.058|0.487|0.58|
|4|embed|{'200': 8}|8.486|11.348|0.58|
|8|extract|{'200': 2, '429': 6}|6.305|9.736|1.03|
|8|nearby|{'TimeoutError': 8}|—|—|1.03|
|8|embed|{'200': 8}|11.395|14.914|1.03|

Recovery ['200', '200', '200']

## Sau khi giới hạn chờ tra cứu ở 1,5 giây

|Đồng thời|Tác vụ|Kết quả|p50 s|p95 s|Tổng yêu cầu/s cả nhóm|
|---|---|---|---|---|---|
|1|extract|{'200': 8}|5.162|8.589|0.30|
|1|nearby|{'200': 8}|3.582|5.199|0.30|
|1|embed|{'200': 8}|0.062|0.067|0.30|
|2|extract|{'200': 8}|8.795|20.534|0.28|
|2|nearby|{'429': 8}|—|—|0.28|
|2|embed|{'200': 8}|7.196|18.404|0.28|
|4|extract|{'429': 5, '200': 3}|8.72|10.896|0.82|
|4|nearby|{'200': 1, '429': 7}|0.358|0.358|0.82|
|4|embed|{'200': 8}|8.73|10.984|0.82|
|8|extract|{'200': 2, '429': 6}|6.333|9.846|1.20|
|8|nearby|{'429': 8}|—|—|1.20|
|8|embed|{'200': 8}|8.346|10.022|1.20|

Recovery ['200', '200', '200']

Khi tải đồng thời 2, 4, 8, trước thay đổi có 19 lần quá hạn tìm tên. Sau thay đổi không còn timeout trong mẫu, nhưng có 23 lần tìm tên và 11 lần đọc ảnh trả 429. Khách gọi tra cứu có thể dùng đường dự phòng. Không coi 429 là truy vấn thành công. Từng tác vụ phản hồi lại sau tải. Trước và sau có khác biệt tải nền và đầu vào tìm tên (chuẩn hóa còn một tên), không dùng để khẳng định tăng thông lượng. Kiểm tra cấu trúc trả về theo tác vụ, không chấm độ chính xác lâm sàng. Khóa chung tránh nạp chồng hai mô hình, đồng thời hạn chế khả năng phục vụ. Cần đo thêm trên phần cứng đích trước khi tách tiến trình.
