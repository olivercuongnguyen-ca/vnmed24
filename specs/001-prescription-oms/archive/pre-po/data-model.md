# Mô hình dữ liệu đề xuất

Mọi bản ghi có ID không đoán tuần tự và thời điểm UTC. Hiển thị giờ Việt Nam. Các trường nhóm dưới đây mô tả dữ liệu logic, có thể tách thành bảng con.

| Trường | Ý nghĩa và bất biến |
|---|---|
| Account.role | Một vai trò demo BUYER, PHARMACIST, DISPATCH hoặc COURIER. Quyền còn phụ thuộc chủ sở hữu hoặc phân công. |
| Request.owner | Một người mua, nhiều yêu cầu. Mỗi yêu cầu thuộc một người mua duy nhất. |
| Request.revision | Tăng khi thay ảnh. Chỉ bản mới nhất được duyệt. Khóa thay ảnh sau khi tạo đơn. |
| Request.state | READING → REVIEW → APPROVED. REVIEW có thể sang RETAKE rồi READING. Lỗi đọc chuyển REVIEW thủ công. Từ chối giá kết thúc DECLINED, xác nhận thành ORDERED. |
| Image.object | Khóa tệp riêng theo yêu cầu và phiên bản, không URL công khai. Xóa ngay khi thay và lập lịch xóa sau 24 giờ kể cả bản xem trước. |
| Line.reading | Nhiều dòng mỗi phiên bản, có số thứ tự, nguyên văn và các trường FR-02, cho phép thiếu. Giữ bản đọc đầu để đánh giá, không gộp dòng trùng. |
| Line.review | Mã hàng, số lượng nguyên dương và đơn vị khớp sau duyệt. Dược sĩ ghi vết sửa, bổ sung hoặc loại dòng đọc thừa có lý do. Duyệt toàn ảnh khi mọi dòng đã xử lý. |
| Product.sku | Mã duy nhất, kèm tên chuẩn, hàm lượng, dạng, đơn vị bán và cờ cho phép demo. |
| Product.price | Giá một đơn vị nguyên dương VND, có phiên bản tăng khi đổi. |
| Lot.balance | Theo mã hàng, lô, hạn và cờ khóa. 0 ≤ giữ ≤ tồn thực. Chỉ lấy lô mở và hạn sau ngày hiện tại. Khả dụng bằng tồn thực trừ giữ. |
| Quote.snapshot | Một yêu cầu có nhiều phiên bản báo giá bất biến về nội dung, mỗi bản có dòng đã duyệt, phiên bản giá, phí, tổng theo FR-05 và thời hạn 15 phút. |
| Quote.state | Tối đa một ACTIVE mỗi yêu cầu. Chuyển một chiều sang EXPIRED, SUPERSEDED, DECLINED hoặc ACCEPTED. Hết hiệu lực ngay khi giờ máy chủ ≥ hạn. |
| Order.source | Duy nhất theo yêu cầu và theo báo giá. Lưu bản nhận hàng giả lập, mã xác nhận và nội dung xác nhận để phát hiện gửi lặp. |
| Order.state | CONFIRMED → PACKING → IN_TRANSIT → DELIVERED. Hai trạng thái đầu cho phép CANCELLED. IN_TRANSIT → FAILED → IN_TRANSIT khi giao lại hoặc FAILED → RETURNING → RETURNED. Ba đích DELIVERED, CANCELLED, RETURNED là cuối. |
| Allocation.state | Nhiều phần lô mỗi đơn. HELD → RELEASED khi hủy hoặc ISSUED khi bàn giao lần đầu. Không xuất lại khi giao lại. Lô bị khóa/hết hạn trước xuất thì chặn bàn giao, báo điều phối hủy. |
| Shipment.assignment | Một kiện mỗi đơn đã bàn giao, chỉ một người giao đang phụ trách. Ghi mốc cập nhật hợp lệ gần nhất, người xử lý và trạng thái cảnh báo. |
| Event.identity | Duy nhất theo nguồn và mã sự kiện, thêm số thứ tự tăng liền nhau mỗi kiện. Ghi thời điểm phát sinh và nhận, lý do bắt buộc khi thất bại. Sự kiện sai thứ tự chờ đối soát. |
| Audit.change | Ghi nối tiếp mã đối tượng, hành động, tác nhân, thời điểm, lý do và tham chiếu phiên bản. Không sao chép thông tin sức khỏe vào log vận hành. |
| Document.version | Mỗi tài liệu gắn một mã hàng, số phiên bản, tiêu đề, nguồn, quyền sử dụng và mốc hiệu lực. Duy nhất theo mã tài liệu và phiên bản. |
| Document.status | DRAFT → INDEXED → PUBLISHED → WITHDRAWN. Công bố ghi người duyệt và thời điểm. Thay phiên bản cùng tài liệu phải rút bản cũ trong cùng giao dịch. |
| Passage.source | Mỗi đoạn thuộc một phiên bản, có ID, mục, vị trí, văn bản, từ khóa, vector và phiên bản bộ mã hóa. Chỉ dùng khi nguồn đang công bố và còn hiệu lực. |
| Context.scope | Khóa theo tài khoản, phiên, yêu cầu và phiên bản ảnh. Ghi dòng gần nhất đã xác định duy nhất cùng mốc hoạt động. Xóa theo FR-15. |
| Answer.evidence | Liên kết từng ý trả lời với các đoạn nguồn, thời điểm và phiên bản mô hình. Bắt buộc khớp dòng, phiên và phiên bản nguồn. Hết phiên xóa nội dung hội thoại, chỉ giữ số liệu tổng hợp. |
| Ticket.owner | Liên kết người mua, yêu cầu, phiên bản, câu hỏi đã đồng ý gửi và dược sĩ được phân công. Mỗi lượt chuyển chỉ có một phiếu, độc lập với thời hạn phiên chat. |
| Ticket.state | OPEN → ANSWERED. Ghi người trả lời, nội dung và thời điểm. Xóa dữ liệu phiếu khi đặt lại môi trường demo. |

## Giao dịch

Khóa yêu cầu trước mọi thay đổi phiên bản. Khi xác nhận, kiểm tra quyền và đơn đã có trước khi xét hạn. Khóa sản phẩm theo mã tăng dần, khóa lô theo hạn rồi ID, tính lại nhu cầu gộp theo mã. Kiểm tra toàn đơn trước khi ghi. Trong cùng giao dịch tạo đơn, giữ từng lô theo hạn gần nhất, chấp nhận báo giá và lưu lịch sử. Nếu thiếu, chỉ vô hiệu báo giá, không ghi giữ dở dang. Khi xung đột khóa, thử lại có giới hạn với cùng mã xác nhận. Chuyển trạng thái đơn và biến động kho chung giao dịch. Không giữ khóa trong lúc gọi mô hình hay đợi khách.
