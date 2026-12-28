# Chat tra cứu nội bộ · 25/12/2026

Khách và dược sĩ hỏi bằng chữ trên web local. Cả hai chỉ xem giá bán và trạng thái còn/hết. Xem [bổ sung P1.1](chat-vlm-update.md) về ảnh giả lập. Chọn lại nếu mơ hồ, nhớ SKU trong phiên. Chỉ trích nội dung tiếng Việt được dược sĩ duyệt đúng sản phẩm, dạng và đường dùng. Thiếu dữ liệu phải báo rõ từng nguồn.

Phạm vi đã duyệt gồm BGE-M3 local, công dụng, bảo quản và cách dùng chung. Loại trừ ảnh thật, đơn cá nhân, liều cá nhân, giao dịch, dịch vụ cloud và thay đổi kho. Giữ BR-05, BR-06. Đối chiếu 1.000 SKU và nghiệm thu chuyên môn riêng theo SC-03/04 của 001.

## Đề xuất sửa lỗi hỏi tiếp và giới hạn chủ đề · đã duyệt

Đã tái hiện trên Meyerexcold. Câu “thành phần” khớp nhầm năm sản phẩm, “giá vàng” cũng khớp năm sản phẩm. Câu “hôm nay giá vàng bao nhiêu” bị xử lý như thiếu tên thuốc.

- Nhận diện cụm hỏi thành phần, hoạt chất, hàm lượng trước khi tìm tên. Nếu không có tên mới, dùng đúng SKU đang chọn. Nếu chưa chọn, hỏi tên thuốc. Tên mới rõ ràng ưu tiên hơn ngữ cảnh cũ. Không tự chuyển thuốc khi tên mới chưa xác định.
- Trả nguyên văn trường hoạt chất, hàm lượng theo danh mục mock, ghi rõ nguồn. Không suy diễn tá dược, liều hoặc ghép cặp theo vị trí. Báo rõ trường thiếu. Không yêu cầu RAG cho dữ liệu danh mục.
- Từ chối câu ngoài dược phẩm bằng REFUSED, không trả sản phẩm hoặc gợi ý. Không coi từ như “giá” hay một từ khớp trong địa chỉ, mô tả là bằng chứng tên thuốc. Giữ SKU sau từ chối. Chỉ đưa lựa chọn khi có căn cứ nhận diện thuốc và thật sự mơ hồ.
- Kiểm thử câu có dấu và không dấu, không có ngữ cảnh, đổi thuốc, tên thuốc chứa từ thông dụng, câu ngoài phạm vi và hỏi giá sau khi từ chối. Chạy hồi quy 1.000 SKU, API và Playwright. Giữ nguyên chính sách duyệt nguồn, chặn tư vấn cá nhân và giao dịch.

## Giao diện tải đơn giả lập
Giúp tìm nút tải ảnh ngay khi mở chat. Hỗ trợ chọn tệp, kéo thả, dán hình và mở webcam trực tiếp. Ảnh chỉ được đọc khi nhấn nút. Giữ nội dung tin nhắn, không ghi đè bản nháp khi dán nhầm. Không thay đổi API hoặc quy trình xác nhận.
