# VNMED24 · Phương án và phép kiểm chứng

[Phạm vi và quyết định](po-mapping.md) · [Kế hoạch](plan.md)

| Câu hỏi | Phương án đề xuất | Cách kiểm chứng và điều kiện thay đổi |
|---|---|---|
| Làm sao để hai người kỹ thuật triển khai song song? | Backend chia theo nghiệp vụ, dịch vụ AI độc lập. Dùng chung schema, fixture và mock. | S01 kiểm tra hai phía, S02 chạy lại trên dịch vụ thật. Lệch schema phải sửa trước tích hợp. |
| Dùng OCR hay VLM? | So sánh OCR kết hợp chuẩn hóa với VLM trên ảnh phát triển. Chọn theo từng trường, độ trễ, chi phí và khả năng trả null. | S02 ghi lỗi đọc thiếu, thừa, nhầm hàm lượng. Giữ nhập tay, chấm bản gốc trên bộ độc lập ở S06. |
| Làm sao để tra đúng thuốc? | Lọc nguồn đủ quyền và đã duyệt trước. Dùng mã, tên, hàm lượng, dạng thuốc và từ khóa tiếng Việt làm mốc so sánh. | So với truy xuất ngữ nghĩa hoặc kết hợp trên cùng bộ phát triển. Đo Recall@5, tốc độ và lỗi nhầm sản phẩm trước khi thêm hạ tầng. |
| Khi nào cho trả lời? | Kiểm tra ý định, mức rõ ràng, bằng chứng, xung đột và tính hợp lệ của từng nguồn. Không dựa riêng vào điểm tự tin của mô hình. | Thử nguồn bị rút, thuốc trùng tên, nội dung cố vượt quy tắc và yêu cầu đổi liều. Thiếu chứng cứ phải từ chối. |
| Vì sao tách RAG và OMS? | Backend kiểm quyền và dựng ngữ cảnh. Tách giao dịch khỏi cuộc gọi AI. | Thử mất RAG, giả dữ liệu thuốc, truy cập chéo tài khoản, xác nhận lặp và hủy đồng thời. |
| Nguồn nào được dùng? | Thắng ghi chủ sở hữu, giấy phép, phiên bản, vị trí, ngày kiểm tra và người duyệt chuyên môn. | Loại dữ liệu chưa được phép, chưa duyệt hoặc hết hiệu lực. Mẫu giả lập, 10 sản phẩm và 30 câu thử cũ chỉ phục vụ phát triển. |

Chưa có kết quả thực nghiệm. S02 ghi phiên bản mô hình, môi trường, số mẫu, chi phí và thời gian từng bước. S05 khóa cấu hình trước khi mở tập kiểm định.
