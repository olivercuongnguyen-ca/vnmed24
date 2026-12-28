# 011 · Danh sách công việc đề xuất

Các ô dưới đây dành cho giai đoạn triển khai sau khi duyệt. Xem [đặc tả](spec.md), [kế hoạch](plan.md) và [ca nghiệm thu](quickstart.md).

## Chuẩn bị

- [ ] T001 Đối chiếu phiên bản tích hợp với hợp đồng v2, chốt môi trường, dữ liệu kho và giá thử nghiệm cùng phạm vi M-14.
- [ ] T002 Chuẩn bị tài khoản khách, dược sĩ, ảnh giả lập, dữ liệu kho và bộ nguồn RAG thử nghiệm có trạng thái duyệt khác nhau.
- [ ] T003 Tách thao tác gửi ảnh, sửa bản nháp, gửi tin nhắn và xác nhận báo giá ở giao diện lẫn máy chủ. Kiểm tra quyền độc lập cho từng thao tác.

## US1 · Xử lý đơn từ ảnh

- [ ] T004 [US1] Giữ trường thiếu, phiên bản và ảnh gốc khi nối VLM/OCR với màn hình dược sĩ đối chiếu DAV.
- [ ] T005 [US1] Ánh xạ quy cách sang mã hàng, kiểm tra đơn vị, lượng khả dụng và giá bán. Phân biệt lỗi kho với hết hàng.
- [ ] T006 [US1] Thêm bước duyệt phương án thay thế và hiển thị thay đổi cho khách. Thử LLM so sánh sau khi có quy tắc lọc được duyệt.
- [ ] T007 [US1] Kiểm tra lại báo giá, giữ kho và chốt đơn một lần. Kiểm thử tranh chấp kho và gửi lặp.

## US2 · Tư vấn bằng chữ

- [ ] T008 [US2] Tạo chỉ mục tri thức độc lập, kiểm soát duyệt và thu hồi nguồn. Loại truy vấn danh mục bán hàng khỏi lúc nạp và truy xuất.
- [ ] T009 [US2] Hỗ trợ tên thuốc, hoạt chất, câu hỏi tiếp nối và câu hỏi nhiều ý. Trả lời theo nguồn, hỏi lại khi mơ hồ và chặn giao dịch.
- [ ] T010 [US2] So sánh trích đoạn với LLM nhỏ trên cùng bộ câu hỏi. Kiểm tra tính đúng chuyên môn, trích dẫn và hành vi khi mô hình lỗi.

## Nghiệm thu

- [ ] T011 Chạy đầy đủ ca A, T và X. Lưu bằng chứng truy cập dữ liệu đã ẩn thông tin cá nhân và đối soát số đơn, số lượng giữ kho trước và sau.
- [ ] T012 Ghi riêng kết quả từng môi trường, phiên bản nguồn và cấu hình mô hình. Báo các ca chưa chạy hoặc chưa đạt trước khi đề nghị PO nghiệm thu.
