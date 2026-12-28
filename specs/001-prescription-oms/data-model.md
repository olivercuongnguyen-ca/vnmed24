# VNMED24 · Mô hình dữ liệu đích cho 14 story

Mọi bản ghi có định danh và thời điểm. Các nhóm trường dưới đây mô tả ràng buộc nghiệp vụ. Dữ liệu cá nhân và hình ảnh đều giả lập.

| Trường | Quy tắc |
|---|---|
| Account.role | BUYER hoặc PHARMACIST, tài khoản tạo sẵn. |
| Request.owner | Một yêu cầu thuộc đúng một khách. Khách chỉ xem và thao tác trên dữ liệu của mình. |
| Request.revision | Tăng khi gửi ảnh bổ sung. Mỗi bản tham chiếu một tệp riêng, kết quả AI đến muộn không thay bản mới. |
| Request.state | READING → REVIEW → APPROVED hoặc NEEDS_INFO hoặc REJECTED. NEEDS_INFO → READING khi bổ sung. Lỗi mô hình chuyển REVIEW để nhập tay. REJECTED là cuối. |
| Line.extraction | Dòng theo thứ tự, nguyên văn, tên, hàm lượng, dạng, số lượng, đơn vị, hướng dẫn sử dụng và cờ thiếu từng trường. Giữ bản đầu để chấm điểm. |
| Line.approved | Dữ liệu đã đối chiếu riêng với bản đầu. Số lượng nguyên dương, đơn vị bán xác định. Mã tài liệu thuốc là tùy chọn, thiếu mã chỉ chặn tra cứu. |
| Review.decision | Liên kết phiên bản ảnh, tác nhân, thời điểm, trường trước và sau sửa. Lý do bắt buộc khi bổ sung hoặc từ chối. |
| Quote.lines | Tham chiếu đúng bản được duyệt. Mỗi dòng chứa tình trạng do dược sĩ nhập và đơn giá nguyên dương VND khi còn hàng. Tổng tính trên máy chủ. Không lưu số dư kho. |
| Quote.state | DRAFT → SENT khi đủ hàng và giá. SENT → ACCEPTED hoặc CANCELLED. Một báo giá đang gửi mỗi yêu cầu. Nội dung đã gửi không tự thay đổi. |
| Order.source | Duy nhất và bắt buộc theo mã yêu cầu và mã báo giá. Ghi nhận báo giá đã chấp thuận cùng đơn trong một giao dịch. |
| Order.status | CONFIRMED → PREPARING → SHIPPING → COMPLETED. Chỉ từ hai trạng thái đầu mới sang CANCELLED. |
| Event.transition | Ghi trạng thái trước, sau, tác nhân và thời điểm cho từng chuyển hợp lệ. Không thêm sự kiện khi gửi lặp. |
| Passage.source | M-11 đến M-13 dùng quyền sử dụng, mã sản phẩm, chủ đề, tiêu đề, phiên bản, vị trí, đoạn nguồn, thông tin duyệt và hiệu lực. Không nạp ảnh khách vào bộ nguồn. |
| Context.scope | M-14 kiểm tra lại quyền, phiên và phiên bản APPROVED ở từng lượt. M-11 tra cứu chung không mang theo đơn cũ. Xóa ngữ cảnh khi đổi đơn, đổi ảnh hoặc đăng xuất. |

## Giao dịch và vòng đời

Khóa yêu cầu trước khi xác nhận hoặc hủy báo giá. Kiểm tra quyền trước khi trả mã đơn đã tồn tại. Nếu báo giá bị hủy thì không tạo đơn. Khóa đơn và kiểm tra trạng thái hiện thời trước khi cập nhật hoặc hủy. Ghi thay đổi và sự kiện trong cùng giao dịch. Không gọi AI khi đang giữ khóa. Khi hủy sau xác nhận, giữ nguyên chứng cứ báo giá đã chấp thuận và cập nhật trạng thái đơn.

Giới hạn truy cập ảnh theo quyền, loại nội dung ảnh và câu hỏi khỏi log kỹ thuật. Xóa dữ liệu thử khi đặt lại môi trường. Không triển khai kho thật, thanh toán, tài khoản thứ ba hoặc phiếu điều phối.

## Dữ liệu AI và quyền truy cập

- M-11 · Mỗi thuốc có nhiều tài liệu và phiên bản. Chỉ lập chỉ mục khi có bằng chứng quyền sử dụng, người duyệt chuyên môn, thời điểm duyệt và hiệu lực. Tách nguồn đã rút khỏi truy xuất và kết quả lưu đệm.
- M-12 · Mỗi phản hồi có thể dẫn nhiều đoạn nguồn. Mỗi đoạn trỏ về tài liệu, phiên bản và vị trí để mở kiểm tra. Lưu phiên bản mô hình và chỉ mục cho phép tái hiện đánh giá.
- M-13 · Ghi mã truy vết, trạng thái, lý do và độ trễ. Không lưu câu hỏi nguyên văn, ảnh, token hay định danh bệnh nhân trong log kỹ thuật.
- M-14 · Phiên chat gắn tài khoản. Chế độ chung không cần đơn. Chế độ theo đơn chỉ đưa dữ liệu thuốc tối thiểu từ bản duyệt sang AI. RAG không truy cập trực tiếp database OMS.
- Đánh giá · Quản lý mã mẫu, tập phát triển hoặc kiểm định, nhãn chuẩn, nhóm câu hỏi, nguồn đối chứng, người duyệt và phiên bản. Không đưa câu kiểm định vào chỉ mục hoặc tinh chỉnh.

## Chênh lệch với nền tảng 0001_foundation

Đây là thiết kế đích. DB hiện dùng DELIVERING và DELIVERED. Khi triển khai, đề xuất ánh xạ hai giá trị đó sang SHIPPING và COMPLETED tại biên API cho cả đơn và lịch sử. Không đổi trực tiếp migration cũ. Rà soát phiên đăng nhập, quyền đọc/ghi tối thiểu, trường trích xuất, quyền nguồn, trích dẫn và phiên chat trước khi tạo migration mới. Dữ liệu mẫu chưa duyệt không dùng để nghiệm thu RAG.
