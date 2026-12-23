# VNMED24 · Dự toán hạ tầng trong 6 tuần

Ngày đối chiếu 23/12/2026. Phương án đã chọn là một dự án Supabase Free cho nhóm, web và API chạy trên máy, dữ liệu giả lập. Đo trực tiếp bằng pg_database_size sau khởi tạo dự án vnmed24 cho kết quả 11 MB toàn database. Chi phí dưới đây là dự toán theo gói Free đã xác nhận, chưa đối chiếu hóa đơn.

## Chi phí dự kiến

| Khoản | Giả định | Dự toán 6 tuần |
|---|---|---:|
| Supabase PostgreSQL | 1 dự án Free trong hạn mức | 0 USD |
| Kho kiến thức | 10 tài liệu, 20 đoạn mẫu trong PostgreSQL, không mua dịch vụ vector | 0 USD |
| Ảnh | Volume Docker cục bộ, chưa dùng Supabase Storage | 0 USD |
| FastAPI và React | Chạy trên máy sẵn có, chưa thuê máy chủ hay mua tên miền | 0 USD chi phí thuê |
| AI | Chưa cấu hình API trả phí | 0 USD |
| **Tổng tiền dịch vụ cho cấu hình hiện tại** | **Giữ nguyên phạm vi, không nâng gói** | **0 đồng** |

Không tính công phát triển, điện, Internet, phần cứng và thuế nếu phát sinh dịch vụ trả phí. Để người ngoài truy cập web khi máy nhóm tắt cần phương án hosting riêng. Phần đó chưa nằm trong dự toán.

## Hạn mức và cách kiểm soát

Theo [bảng giá Supabase](https://supabase.com/pricing), Free có tối đa 2 dự án đang hoạt động, 500 MB database mỗi dự án, 1 GB lưu file, 5 GB lưu lượng ra và 5 GB lưu lượng ra có cache. Dự án Free có thể bị tạm dừng sau một tuần không hoạt động. Dung lượng file và database được tính riêng.

- Dùng một dự án chung cho nhóm. Kiểm tra các dự án khác của tổ chức trước khi tạo. Không nâng gói để vượt giới hạn nếu chưa được duyệt.
- Kiểm tra mục Usage của tổ chức hằng tuần và kiểm tra tình trạng dự án trước demo 24 giờ. Nếu bị tạm dừng, khôi phục từ Dashboard và kiểm tra lại API.
- Ngưỡng cảnh báo nội bộ đề xuất là 400 MB database, 800 MB file và 4 GB egress. Đây là mốc để rà soát, không phải giới hạn tự động đã cấu hình.
- Nếu sau này lưu 100 ảnh, trung bình 1 MB/ảnh, cần khoảng 100 MB Storage chưa kể ảnh gửi lại. Với 10 lượt tải mỗi ảnh sẽ phát sinh khoảng 1 GB lưu lượng, chưa gồm truy vấn khác.
- Tắt bản staging khi không thử nghiệm. Kiểm tra định kỳ của container cũng tạo truy vấn. Không dùng ảnh bệnh nhân thật.

## Kịch bản tốn phí để tham khảo

- **Supabase Pro** từ 25 USD/tháng gồm dự án đầu tiên theo bảng giá. Nếu dự trù hai kỳ tháng đầy đủ thì 50 USD, khoảng 1.300.000 đồng với tỷ giá giả định 26.000 đồng/USD. Chưa chọn phương án này.
- **AI tùy chọn** theo [giá Gemini 3.1 Flash-Lite Standard](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite), 0,25 USD/triệu token đầu vào văn bản hoặc ảnh và 1,50 USD/triệu token đầu ra. Giả sử cả 6 tuần có 1.000 lượt đọc ảnh và 5.000 lượt hỏi đáp, trung bình 2.000 token vào và 500 token ra mỗi lượt. Tổng 12 triệu token vào và 3 triệu ra, tương ứng 3 + 4,50 = 7,50 USD, khoảng 195.000 đồng. Chưa tính các lần gọi lại hoặc dịch vụ khác.
- Có thể dành **300.000 đồng cho cả 6 tuần** làm dự phòng AI. Đây là ngân sách đề xuất, chưa kích hoạt thanh toán và chưa đặt giới hạn chi tiêu trên tài khoản.

Xem [hướng dẫn Supabase](supabase.md) để kết nối và kiểm tra dung lượng.
