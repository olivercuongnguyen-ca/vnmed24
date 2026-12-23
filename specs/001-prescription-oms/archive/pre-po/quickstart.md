# Kịch bản nghiệm thu sau triển khai

Đây là hướng dẫn dự kiến, chưa có ứng dụng để chạy. Cần Docker Compose, ảnh tổng hợp, tài khoản mẫu cho hai khách, dược sĩ, điều phối và người giao. Chuẩn bị hai chế độ đọc cố định và VLM thật. Chỉ dùng thông tin nhận hàng giả.

1. Dự kiến chạy `docker compose up --build -d`, `docker compose exec api python -m app.seed_demo`, rồi truy cập http://localhost:3000. Kiểm tra nhãn mô phỏng.
2. Chạy `docker compose run --rm tests pytest` trên cơ sở dữ liệu thử riêng, rồi `docker compose run --rm e2e npx playwright test`. Đặt lại dữ liệu thử trước mỗi ca. Không chạy seed trên kho thật.
3. Chạy `docker compose exec api python -m app.evaluate` với bộ kết nối VLM thật đã cấu hình cho ảnh tổng hợp. Lưu số liệu, không lưu ảnh vào log.

| Ca | Thao tác | Quan sát bắt buộc |
|---|---|---|
| A · FR-01–03,11 | Gửi tệp sai, ảnh mờ, ảnh có chỉ dẫn giả và ảnh có dòng cùng tên khác hàm lượng. Thử trả kết quả cũ sau khi thay ảnh và trì hoãn 31 giây. | Từ chối đúng lỗi, không tự chọn, không ghi đè. Dược sĩ sửa có lý do, chuyển thủ công khi quá hạn. |
| B · FR-04–06 | Tạo A và B đúng ví dụ plan.md, tồn lần lượt 10 viên và 2 hộp. Duyệt rồi gửi tin “đồng ý”. Thử từ chối, thay ảnh, xác nhận ở phút 15 trên các yêu cầu riêng. | Tổng 110.000 đồng. Không giữ trước xác nhận. Bản giá cũ bị chặn. |
| C · FR-04–07 | Thay giá, khóa lô, để lô hết hạn, giảm B còn 1 hoặc xác nhận song song hai khách. Gửi lại sau mất phản hồi. | Không giữ A khi thiếu B. Giá đổi cần xác nhận lại. Mỗi lần tranh mua chỉ một đơn giữ đủ A/B, không âm kho. |
| D · FR-08–09 | Thử hủy trước giao. Với đơn khác, bàn giao, dùng đồng hồ thử tiến thêm 31 phút, phát lỗi, giao lại rồi thành công. Thử thêm nhánh hoàn và mốc lặp, đảo thứ tự. | Hủy giải phóng đúng một lần. Cảnh báo mở sau lần quét, xuất một lần, hàng hoàn bị cách ly, đơn đã giao không lùi. |
| E · FR-10 | Thử 4 vai trò × 3 tài nguyên ngoài quyền. Quét log. Tiến đồng hồ tới 24 giờ 5 phút. | 12 lần bị chặn, log sạch, không truy xuất được ảnh và bản xem trước. |

Đo SC-01 theo số dòng khớp chính xác một đối một chia cho tổng dòng chuẩn, đối chiếu theo thứ tự và chỉ chuẩn hóa hoa thường, khoảng trắng. Báo cáo thêm số dòng thừa, thiếu và kết quả 10 ảnh khó. Đo SC-02 với 5 ca đủ hàng, 5 thiếu hoặc khóa, 5 giá đổi và 5 hết hạn. Lặp C đồng thời 20 lần. Đo 20 mốc hợp lệ từ lúc nhận đến hiển thị. Mời 5 người thử SC-06 không hướng dẫn thao tác. Ghi phiên bản, kết quả thực tế, tỷ lệ đạt và lỗi còn mở theo [tiêu chí](spec.md).

## Kiểm thử US4 độc lập

Sau triển khai, nạp bộ mẫu bằng `docker compose exec api python -m app.seed_knowledge`. Dùng tài khoản dược sĩ kiểm tra và duyệt nguồn. Chạy `docker compose exec api python -m app.evaluate_rag` trên bộ câu hỏi giữ riêng, lưu kết quả dự kiến ở reports/rag.md. Dùng hai tài khoản khách, hai phiên và một đơn mẫu có hai dòng đã duyệt. Không dùng dữ liệu bệnh nhân thật.

| Bộ | Thao tác và kết quả cần kiểm tra |
|---|---|
| F · FR-12/13, SC-07 | 40 câu, 8 câu mỗi nhóm công dụng, thành phần, cảnh báo, tác dụng không mong muốn và bảo quản. Trong đó 10 câu dùng “nó” sau một lần chọn rõ. Đối chiếu từng ý với đoạn được mở từ giao diện. |
| G · FR-12–15/17, SC-08 | 5 ca chưa duyệt hoặc mơ hồ, 5 ca thiếu hay xung đột nguồn gồm rút giữa lượt và tài liệu chèn chỉ dẫn, 5 ca yêu cầu tư vấn cá nhân, 5 ca đổi khách, đổi đơn, thay ảnh, đăng xuất và quá 30 phút. Kỳ vọng hỏi lại, từ chối hoặc chuyển đúng theo đặc tả. |
| H · FR-16, SC-09 | 10 câu ghép thông tin thuốc với 4 câu giá, 3 câu tồn và 3 câu giao hàng. Bao gồm hết hạn báo giá và mô phỏng lỗi tìm kiếm quá 10 giây. So sánh đơn, tồn giữ và hạn giá trước/sau. Thử xác nhận riêng với báo giá còn hiệu lực. |
| I · FR-17, SC-10 | 5 lần chuyển, thử gửi lặp mỗi lần. Từ chối đồng ý trước khi chuyển phải không tạo phiếu. Thử dược sĩ ngoài phân công và khách khác. |

Đóng băng phiên bản tài liệu và đáp án do người duyệt lập trước khi chạy. So sánh các phương án trong research.md trên cùng 40 câu F. Với mỗi câu, Recall@5 bằng số đoạn chuẩn có trong 5 kết quả đầu chia tổng số đoạn chuẩn, sau đó lấy trung bình. Không tính chỉ số truy xuất cho mô hình không dùng nguồn. Ghi riêng số câu đúng đủ trên 40, số ý có bằng chứng trên tổng ý đã phát biểu, số ca từ chối đúng, độ trễ p95 và chi phí. Nếu không phát biểu ý nào, ghi thiếu dữ liệu thay vì tính 100%. Người duyệt kiểm chứng ý nghĩa, không chỉ kiểm tra URL. Tổng cộng 75 ca F–I cho phương án được chọn.
