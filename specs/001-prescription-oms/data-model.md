# VNMED24 · Dữ liệu MVP

Mọi bản ghi có định danh và thời điểm. Các nhóm trường dưới đây mô tả ràng buộc nghiệp vụ. Dữ liệu cá nhân và hình ảnh đều giả lập.

| Trường | Quy tắc |
|---|---|
| Account.role | BUYER hoặc PHARMACIST, tài khoản tạo sẵn. |
| Request.owner | Một yêu cầu thuộc đúng một khách. Khách chỉ xem và thao tác trên dữ liệu của mình. |
| Request.revision | Tăng khi gửi ảnh bổ sung. Mỗi bản tham chiếu một tệp riêng, kết quả AI đến muộn không thay bản mới. |
| Request.state | READING → REVIEW → APPROVED hoặc NEEDS_INFO hoặc REJECTED. NEEDS_INFO → READING khi bổ sung. Lỗi mô hình chuyển REVIEW để nhập tay. REJECTED là cuối. |
| Line.extraction | Dòng theo thứ tự, nguyên văn, tên, hàm lượng, dạng, số lượng, đơn vị và cờ thiếu từng trường. Giữ bản đầu để chấm điểm. |
| Line.approved | Dữ liệu đã đối chiếu riêng với bản đầu. Số lượng nguyên dương, đơn vị bán xác định. Mã tài liệu thuốc là tùy chọn, thiếu mã chỉ chặn tra cứu. |
| Review.decision | Liên kết phiên bản ảnh, tác nhân, thời điểm, trường trước và sau sửa. Lý do bắt buộc khi bổ sung hoặc từ chối. |
| Quote.lines | Tham chiếu đúng bản được duyệt. Mỗi dòng chứa tình trạng do dược sĩ nhập và đơn giá nguyên dương VND khi còn hàng. Tổng tính trên máy chủ. Không lưu số dư kho. |
| Quote.state | DRAFT → SENT khi đủ hàng và giá. SENT → ACCEPTED hoặc CANCELLED. Một báo giá đang gửi mỗi yêu cầu. Nội dung đã gửi không tự thay đổi. |
| Order.source | Duy nhất và bắt buộc theo mã yêu cầu và mã báo giá. Ghi nhận báo giá đã chấp thuận cùng đơn trong một giao dịch. |
| Order.status | CONFIRMED → PREPARING → DELIVERING → DELIVERED. Chỉ từ hai trạng thái đầu mới sang CANCELLED. |
| Event.transition | Ghi trạng thái trước, sau, tác nhân và thời điểm cho từng chuyển hợp lệ. Không thêm sự kiện khi gửi lặp. |
| Passage.source | M-11 dùng mã sản phẩm, chủ đề, tiêu đề, phiên bản, vị trí, đoạn nguồn, thông tin duyệt và hiệu lực. Không nạp ảnh khách vào bộ nguồn. |
| Context.scope | M-11 chỉ giữ dòng được chọn rõ theo khách, phiên, yêu cầu và phiên bản đã duyệt. Xóa khi đổi đơn, đổi ảnh hoặc đăng xuất. |

## Giao dịch và vòng đời

Khóa yêu cầu trước khi xác nhận hoặc hủy báo giá. Kiểm tra quyền trước khi trả mã đơn đã tồn tại. Nếu báo giá bị hủy thì không tạo đơn. Khóa đơn và kiểm tra trạng thái hiện thời trước khi cập nhật hoặc hủy. Ghi thay đổi và sự kiện trong cùng giao dịch. Không gọi AI khi đang giữ khóa. Khi hủy sau xác nhận, giữ nguyên chứng cứ báo giá đã chấp thuận và cập nhật trạng thái đơn.

Giới hạn truy cập ảnh theo quyền, loại nội dung ảnh và câu hỏi khỏi log kỹ thuật. Xóa dữ liệu thử khi đặt lại môi trường. Không triển khai kho thật, thanh toán, tài khoản thứ ba hoặc phiếu điều phối.