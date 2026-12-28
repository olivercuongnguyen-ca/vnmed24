# P6 — AI hỗ trợ dược sĩ soạn nháp từ Dược thư

**Trạng thái ngày 25/12/2026 — Tạm dừng ở bước lập kế hoạch.** Chưa chốt cách lưu nháp, chưa triển khai. Phương án B là đề xuất để thảo luận.

## Mục tiêu

Dược sĩ có thể soạn từng đoạn tư vấn tiếng Việt từ Dược thư 2022, đối chiếu với ảnh gốc và quyết định nội dung nào được đưa vào RAG. Luồng chat văn bản tiếp tục chỉ đọc nguồn đã duyệt. Luồng ảnh đơn thuốc, kho, DAV, bán hàng và openFDA giữ nguyên.

## Hiện trạng V2

- 730 chuyên luận nhận diện tự động. Trong 9.638 mục, 3.413 mục thuộc sáu chủ đề hiện hỗ trợ gồm công dụng, cách dùng, chống chỉ định, lưu ý, tác dụng phụ và bảo quản.
- 1.116 mục vượt 1.500 ký tự. Mục bảo quản duy nhất chỉ có 10 ký tự, cần đối chiếu nguồn trước khi coi là có nội dung.
- Qwen3VL 2B có sẵn trên máy, đang tắt tại lần kiểm tra. P4 đã có bước tạo embedding BGE-M3 1024 chiều khi dược sĩ duyệt.
- P5 đạt 86/86 kiểm thử trên dữ liệu giả lập. Chưa có đoạn được duyệt trên localhost để đánh giá chất lượng tư vấn thực tế.

## Quyết định còn mở

| Phương án | Cách làm | Đánh đổi |
| --- | --- | --- |
| A | Tạo từng mục và giữ trong phiên soạn | Không cần migration. Rời trang có thể mất phần đang sửa. |
| B — đề xuất | Dược sĩ tạo từng mục, lưu và mở lại bản nháp trong PostgreSQL | Phù hợp khi duyệt qua nhiều phiên. Cần migration, quyền truy cập và kiểm soát ghi đè. |
| C | Tạo hàng loạt và đưa vào hàng chờ duyệt | Cần quản lý tải máy, tiến độ, thử lại, chống trùng và xử lý nguồn dài. |

Nếu chọn B hoặc C, chốt ai được xem và sửa nháp, thời hạn lưu và cách xử lý khi nguồn thay đổi trước khi viết migration. Chưa có quyết định chạy hàng loạt.

## Các bước triển khai sau khi duyệt

1. **Chọn nguồn.** Dược sĩ chọn hoạt chất và chủ đề. Máy chủ kiểm tra quyền PHARMACIST, truy lại mục, phiên bản và trang PDF. Với mục dài, đề xuất cho chọn đoạn liên tục tối đa 1.500 ký tự, hiển thị cảnh báo và giữ toàn mục để đối chiếu. Không tự cắt cuối.
2. **Gợi ý nội bộ.** Chạy Qwen trên cổng 8046 với cấu hình riêng cho soạn nháp. Cho mô hình chọn số thứ tự câu, kiểm tra kết quả rồi lấy nguyên câu theo thứ tự nguồn. Không gửi OCR ra ngoài hoặc ghi vào log. Nếu lỗi, giữ phần đang sửa và cho phép soạn tay.
3. **Xem và sửa.** Hiển thị gợi ý cạnh OCR và ảnh gốc. Chỉ đưa vào ô soạn khi dược sĩ chọn. Khi đổi nguồn, loại bỏ gợi ý cũ và bảo vệ nội dung chưa lưu. Áp dụng cách lưu đã chọn ở trên.
4. **Duyệt và lập chỉ mục.** Dược sĩ kiểm tra lại sau mỗi lần sửa. Dùng quy trình P4 để tạo vector và công bố sau xác nhận. Nháp, nguồn đã đổi hoặc lần tạo vector thất bại không được xuất hiện trong chat.
5. **Kiểm tra và bàn giao.** Chạy hồi quy P5, build giao diện, thử trên trình duyệt và ghi kết quả vào quickstart.md. Chỉ thử thao tác công bố trên dữ liệu giả lập trong vnmed24_test.

## Tiêu chí nghiệm thu

- Khách không thể yêu cầu tạo gợi ý hoặc đọc bản nháp. Tạo và sửa nháp không làm tăng số nguồn đang hoạt động.
- Kiểm tra mục sai, nguồn dài, nguồn thay đổi, Qwen tắt hoặc trả kết quả lỗi. Không mất phần sửa tay và không tự công bố.
- Với B hoặc C, kiểm tra mở lại, quyền sửa, xung đột và migration trên database test. Với C, kiểm tra thêm dừng, chạy lại và chống trùng.
- Kiểm tra trích dẫn và thu hồi sau khi duyệt thử. Chat văn bản không đọc kho hoặc tạo đơn.
- Ghi riêng lỗi OCR, trường hợp mất ngữ cảnh và nhận xét của dược sĩ. Kết quả kỹ thuật chưa xác nhận chất lượng chuyên môn.

Xem [đặc tả](spec.md) và [danh sách công việc](tasks.md).
