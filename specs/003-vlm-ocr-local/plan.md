# Phương án giai đoạn A

Dùng CLI Python và môi trường riêng trên Windows, giữ nguyên backend, DB và RAG. Dữ liệu ngoài Git tại dataset/vlm_benchmark, tách private, approved và results theo hợp đồng trong đề xuất. Không ghi ảnh hoặc nội dung cá nhân vào log. Chưa dùng hai ZIP nếu chưa xác minh quyền.

Tạo nhãn và ảnh từ cùng mẫu. Thử Qwen3-VL-2B-Instruct cục bộ bản lượng tử phù hợp GPU 8 GB trên tập phát triển nhỏ trước khi chạy rộng. Kiểm chứng tọa độ và bộ nhớ. Che trên pixel, bỏ metadata, dùng OCR tiếng Việt độc lập và bộ đọc mã kiểm tra lại. Người duyệt xem từng ảnh. Chỉ gọi API giả lập cho ca được duyệt, kiểm thử ca lỗi bằng dữ liệu mô phỏng. Không tự bật cloud khi máy thiếu VRAM hoặc mô hình lỗi.

Khóa cấu hình trước khi đánh giá. Ghi số ca chặn đúng, chặn nhầm, ảnh lọt định danh, bảo toàn dòng và thời gian. Thiếu ảnh đạt điều kiện thì chưa kết luận. Nếu một ảnh sót định danh được phép qua, dừng thử nghiệm gửi và đánh giá lại. Tách việc duyệt cloud, tích hợp v2 và sử dụng đơn thật thành quyết định riêng.
