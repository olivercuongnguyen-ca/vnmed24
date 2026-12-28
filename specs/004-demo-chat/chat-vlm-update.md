# Bổ sung chat và đọc ảnh đơn giả lập · Đã duyệt 25/12/2026

Áp dụng cho cả hai vai trò trong demo local. Yêu cầu bảo mật tồn kho thay thế phần hiển thị số lượng trong đặc tả 004. Kết hợp với phần sửa hỏi tiếp và giới hạn chủ đề trong [spec.md](spec.md).

## Giao diện và API

- Chỉ máy chủ đọc số tồn khả dụng. Số dương trả “Còn hàng”, bằng 0 trả “Hết hàng”. Nếu thiếu dữ liệu, lỗi DB hoặc chưa kinh doanh, thông báo đúng tình trạng. Không suy ra hết hàng. Không so khớp với số lượng khách yêu cầu để tránh suy ngược tồn.
- Bỏ số tồn khỏi mọi phản hồi chat, danh sách chọn, kết quả từ ảnh và thông tin chẩn đoán. Giữ giá theo đơn vị bán, hàm lượng, quy cách đóng gói. Giấu mã SKU trên giao diện, giữ làm khóa nội bộ. Nếu trùng tên thì phân biệt bằng dạng, hàm lượng, quy cách, nhà sản xuất và số đăng ký.
- Thành phần lấy từ danh mục theo thuốc đang chọn. Giữ ngữ cảnh khi từ chối câu ngoài phạm vi. Không dùng phần địa chỉ hoặc từ phổ thông đứng riêng làm căn cứ gợi ý.

## Căn cứ cho lập trình viên

Quyết định đã làm rõ: ưu tiên ý định nêu rõ “tên thương mại” hoặc “hoạt chất”. Khi cả hai cách hiểu hợp lý và dẫn đến kết quả khác nhau, hỏi lại bằng hai lựa chọn, không tự chọn theo thứ tự xếp hạng. Nếu cụm quá chung, yêu cầu nhập rõ tên hoặc hoạt chất trước khi liệt kê. Không tự đổi ngữ cảnh cũ.

Hiện tại, resolve trong backend/app/demo/catalog.py so khớp chữ ký tên trước rồi gộp kết quả chứa các từ trong tên hoặc hoạt chất. set loại bỏ số lần lặp. Câu “trung trung” bị rút thành “trung”. Amoxicillin 500 mg trùng tên một sản phẩm và khớp hoạt chất của sản phẩm khác. Trình điều phối này không dùng LLM.

Đề xuất ghi chẩn đoán có cấu trúc phía máy chủ, bật riêng khi phát triển. Gồm request_id, ý định, trường khớp, loại khớp, có dùng bí danh/ngữ cảnh hay không và mã lý do chọn, hỏi lại hoặc từ chối. Không ghi nguyên câu hỏi, ảnh, dữ liệu bệnh nhân hay tồn kho.

## Ảnh đơn giả lập

Nhận ảnh từ webcam máy tính hoặc tệp trên máy (kể cả ảnh điện thoại đã chuyển sang). POST /api/v1/demo/chat/extract chỉ trả danh sách nháp có thể sửa, thêm, bỏ dòng. Sau khi người dùng xác nhận danh sách, POST /api/v1/demo/chat/check kiểm tra từng dòng trên cùng ảnh chụp dữ liệu kho. Chỉ trả trạng thái khi xác định duy nhất sản phẩm. Dòng mơ hồ yêu cầu chọn lại, dòng không tìm thấy báo riêng. Xác nhận ở đây chỉ phục vụ tra cứu, không phải duyệt đơn chuyên môn.

Đọc một ảnh JPEG/PNG mỗi lần, tối đa 10 MB và 20 triệu điểm ảnh, kiểm tra định dạng thực, xoay đúng hướng, loại metadata. Chỉ dùng Qwen3-VL local, xử lý trong bộ nhớ, không lưu ảnh, không gửi cloud. Chỉ lấy danh sách tên, hàm lượng, dạng bào chế và cờ khó đọc. Không thực thi lệnh trong ảnh, không tạo đơn bán hay giữ kho. Lỗi model, ảnh mờ, JSON hỏng hoặc không tìm được thuốc phải cho phép chụp lại hoặc nhập tay.

## Kiểm thử

Kiểm tra toàn bộ 1.000 SKU kinh doanh, API và Playwright ở cả hai vai trò. Kiểm tra hỏi số lượng, hỏi đủ N hộp, hết hàng, mất kết nối, đổi thuốc, hỏi tiếp thành phần, giá vàng, tên mơ hồ, ảnh sai định dạng và quyền camera bị từ chối. Thử model thật bằng ảnh giả lập tập phát triển, không sử dụng tập đánh giá độc lập hoặc VAIPE.
