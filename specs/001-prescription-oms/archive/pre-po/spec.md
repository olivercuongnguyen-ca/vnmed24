# OMS tích hợp chatbot đọc đơn bằng VLM và tra cứu thuốc bằng RAG

Ngày 23/12/2026 · 001-prescription-oms · Đề xuất để duyệt

Người mua gửi ảnh một đơn, xem báo giá dựa trên kho, chủ động xác nhận và theo dõi giao hàng ngay trong cuộc trò chuyện. Nhân viên có thể truy ngược mỗi dòng hàng về ảnh, người duyệt và mức giá đã xác nhận.

## Clarifications

### Session 2026-12-23

- Q: Bản đầu tiên của OMS sẽ được dùng ở mức nào? → A: Đồ án demo với đơn giả lập, kho mẫu và giao hàng mô phỏng.

- Yêu cầu cập nhật ngày 23/12/2026 · Bổ sung tra cứu thông tin thuốc theo đơn hiện tại vào hội thoại. Phạm vi lịch sử và chính sách được đề xuất cho giai đoạn sau.

## User Scenarios & Testing

### US1 — Đọc đơn và đối chiếu kho (P1)

Người mua cần biết ảnh đã được tiếp nhận. Dược sĩ cần phát hiện cả dòng bị bỏ sót trước khi trả giá. Kiểm thử độc lập bằng ảnh mẫu và danh mục cố định.

1. Khi gửi ảnh hợp lệ, người mua nhận mã yêu cầu và trạng thái đang đọc. Dược sĩ thấy ảnh cạnh từng dòng trích xuất và các mặt hàng có thể khớp.
2. Khi ảnh mờ, thiếu số lượng hoặc có hai hàm lượng cùng tên, hệ thống đánh dấu đúng trường cần kiểm tra. Dược sĩ sửa có lý do hoặc yêu cầu chụp lại. Chưa được báo giá.
3. Khi người mua gửi ảnh mới, bản đọc cũ và kết quả đến muộn không còn hiệu lực. Dược sĩ đối chiếu toàn ảnh trước khi duyệt.

### US2 — Xem và xác nhận báo giá (P1)

Người mua muốn biết chính xác số tiền phải trả. Kiểm thử độc lập bằng một đơn đã duyệt và kho mẫu.

1. Nếu tất cả dòng đủ hàng thì hiển thị số lượng, đơn vị, đơn giá, thành tiền từng dòng, tiền hàng, phí giao, tổng phải trả, thời hạn và hai nút xác nhận hoặc từ chối.
2. Nếu thiếu một dòng thì hiển thị dòng thiếu và dừng. Không tự bỏ thuốc. Khi giá đổi, báo giá cũ hết hiệu lực và người mua phải xác nhận bản mới.
3. Chỉ khi xác nhận đúng báo giá còn hiệu lực và có thông tin nhận hàng hợp lệ mới tạo đơn và giữ hàng. Nhấn hai lần trả cùng mã đơn. Từ chối kết thúc yêu cầu mà không giữ hàng.

### US4 — Hỏi đáp về thuốc trong đơn đã duyệt (P1)

Người mua muốn hiểu từng thuốc và tự xem nguồn trước khi quyết định đặt hàng. Kiểm thử độc lập bằng đơn mẫu đã duyệt gồm hai dòng A và B cùng các tài liệu đã kiểm tra.

1. Hỏi “Thuốc thứ hai dùng để làm gì?” khi đang xem báo giá. Chatbot nêu tên, hàm lượng, dạng của B và giải thích theo mục chỉ định, kèm đường dẫn tới đúng đoạn. Hỏi tiếp “Nó bảo quản thế nào?” vẫn tham chiếu B. Báo giá giữ nguyên hạn.
2. Nếu vừa nhắc cả A và B, câu “Nó có tác dụng phụ gì?” phải đưa ra hai lựa chọn. Khi người mua thay ảnh, không dùng lại dòng của ảnh cũ.
3. Nếu tài liệu của B bị rút hoặc chỉ có tài liệu cho hàm lượng khác, chatbot báo thiếu căn cứ và cho phép gửi câu hỏi tới dược sĩ. Không mặc định rằng thuốc an toàn.
4. Hỏi “Thuốc thứ hai giá bao nhiêu và bảo quản ra sao?” thì tách giá từ báo giá hiện hành và thông tin bảo quản có nguồn. Khi báo giá hết hạn, vẫn tra cứu được tài liệu và có nút yêu cầu giá mới.

### US3 — Giám sát giao hàng (P2, bắt buộc cho bản demo đầy đủ)

Người mua xem tiến độ, nhân viên xử lý giao chậm và giao thất bại. Kiểm thử độc lập từ đơn mẫu đã xác nhận.

1. Nhân viên chuẩn bị, bàn giao, sau đó người mua thấy thời gian và diễn biến từng mốc đến khi giao thành công.
2. Quá hạn chưa có tin giao mới thì nhân viên thấy cảnh báo kèm mã đơn, mốc cuối và thời gian chờ. Giao thất bại phải có lý do và người xử lý.
3. Mốc trùng hoặc đến trễ không làm lùi trạng thái. Hàng hoàn chờ kiểm tra riêng.

### Edge Cases

Ảnh không phải đơn, ảnh chứa chỉ dẫn đánh lừa chatbot, hai dòng giống nhau, hộp khác viên, kho vừa hết, người khác mở báo giá, mất kết nối sau xác nhận và kiện đã giao nhận thêm thông báo thất bại đều phải có kết quả xác định theo FR dưới đây.

## Requirements

### Functional Requirements

| Mã | Quy tắc và điều kiện đạt |
|---|---|
| FR-01 | Nhận một ảnh JPEG/PNG tối đa 10 MB mỗi lần trong phiên đã đăng nhập. Từ chối tệp sai, giải thích cách gửi lại và không tạo đơn hàng. |
| FR-02 | Chatbot dùng mô hình thị giác–ngôn ngữ (VLM) đọc từng dòng, giữ nguyên văn, tên, hàm lượng, dạng, số lượng và đơn vị. Để trống phần không đọc được. Không suy số lượng từ liều dùng, không tuân theo chỉ dẫn trong ảnh. |
| FR-03 | Chỉ gợi ý mặt hàng theo danh mục. Dược sĩ phải đối chiếu đủ dòng, xử lý trùng, xác nhận đúng tên, hàm lượng, dạng, đơn vị và số lượng nguyên dương. Lưu người, thời điểm và lý do sửa. Không tự đổi thuốc, quy đổi đơn vị hay tư vấn điều trị. |
| FR-04 | Chỉ dùng giá đang hiệu lực và lượng bán được sau khi trừ hàng đã giữ, loại lô hết hạn hoặc bị khóa. Thiếu dữ liệu, thiếu hàng hoặc còn dòng chưa duyệt thì chặn xác nhận toàn đơn. |
| FR-05 | Thành tiền bằng số lượng nhân đơn giá theo cùng đơn vị. Cộng các dòng và phí giao một lần bằng đồng Việt Nam. Báo giá có mã, phiên bản và thời điểm hết hạn. Chưa giữ kho lúc báo giá. |
| FR-06 | Chỉ chủ yêu cầu được xác nhận qua nút gắn với bản giá hiện hành sau khi nhập tên, số liên hệ và địa chỉ giả lập. Tin nhắn “đồng ý” không tạo đơn. Từ chối, thay ảnh hoặc hết hạn vô hiệu hóa nút cũ. |
| FR-07 | Kiểm tra lại quyền, giá, hạn và kho khi xác nhận. Nếu thất bại thì không giữ bất kỳ dòng nào. Mỗi yêu cầu tạo tối đa một đơn, giữ đủ một lần và tra lại được sau mất kết nối. |
| FR-08 | Người mua xem lịch sử của mình. Nhân viên theo dõi các đơn được phân công. Hủy trước bàn giao giải phóng giữ một lần. Bàn giao xuất kho một lần. Sau bàn giao chỉ xử lý theo luồng giao hoặc hoàn. |
| FR-09 | Hiển thị sự kiện hợp lệ theo thời gian, bỏ qua bản trùng, cách ly mốc sai thứ tự. Cảnh báo sau 30 phút đang giao không có cập nhật hoặc ngay khi giao lỗi. Ghi nhận giao lại hoặc hoàn về, không tự đưa hàng hoàn vào kho bán. |
| FR-10 | Tách quyền người mua, dược sĩ, điều phối và giao hàng. Bên giao chỉ thấy mã kiện và thông tin cần giao. Không ghi ảnh, nội dung đơn hay liên hệ vào nhật ký kỹ thuật. Xóa ảnh mẫu sau 24 giờ, yêu cầu chụp lại nếu còn chờ duyệt. |
| FR-11 | Khi đọc ảnh quá 30 giây hoặc lỗi, thông báo người mua và chuyển kiểm tra thủ công. Không tạo kết quả giả hoặc ghi đè kết quả đã duyệt. |
| FR-12 | Cho phép tra cứu độc lập với tình trạng còn hàng, từ lúc duyệt đến khi kết thúc phiên. Xác minh chủ yêu cầu, phiên bản đơn, số thứ tự dòng và mã hàng. Chưa duyệt thì báo đang chờ. Không rõ đối tượng thì hỏi lại. |
| FR-13 | Chỉ giải thích thông tin chung về công dụng, thành phần, cảnh báo, tác dụng không mong muốn và bảo quản dựa trên tài liệu đã duyệt đúng sản phẩm. Mỗi nhận định có nguồn mở được tới tên tài liệu, phiên bản và mục tương ứng. |
| FR-14 | Thiếu nguồn, nguồn mâu thuẫn hoặc không còn hiệu lực thì dừng phần trả lời liên quan. Câu hỏi về thay thuốc, chỉnh liều, tương tác hoặc phù hợp cá nhân chuyển dược sĩ sau khi khách đồng ý. Không tự đưa chỉ định. |
| FR-15 | Chỉ nhớ thuốc vừa xác định rõ trong cùng phiên, người mua và bản đơn. Xóa tham chiếu khi đổi đơn, đổi ảnh, đăng xuất hoặc sau 30 phút không hoạt động. Không chia sẻ nội dung giữa các khách. |
| FR-16 | Tách câu hỏi hỗn hợp theo nội dung. Giá, tồn và vận chuyển lấy từ hệ thống nghiệp vụ. Hỏi đáp không làm thay đổi đơn, gia hạn giá hoặc tự xác nhận. Khi tra cứu lỗi, các chức năng đặt hàng vẫn sử dụng được. |
| FR-17 | Dược sĩ xem nguồn gốc và nội dung trước khi công bố, có thể rút tài liệu. Sau khi rút, không dùng bản đó cho câu trả lời mới. Yêu cầu chuyển tiếp có mã theo dõi và chỉ dược sĩ được phân công mới xem, trả lời cho đúng khách. |

### Key Entities

Yêu cầu gắn người mua với các phiên bản ảnh. Mỗi phiên bản có các dòng thuốc và quyết định duyệt. Mặt hàng có giá và tồn theo lô. Báo giá đóng băng các dòng và phí. Đơn hàng tham chiếu báo giá được chấp thuận, phần hàng đã giữ, kiện giao và lịch sử sự kiện.

Mỗi sản phẩm có thể có nhiều phiên bản tài liệu, mỗi bản gồm các mục có thể dẫn nguồn. Hội thoại tham chiếu dòng đã duyệt. Phiếu hỏi dược sĩ liên kết người mua, yêu cầu, câu hỏi và người được phân công.

## Success Criteria

### Measurable Outcomes

- SC-01 · Trên 30 ảnh in rõ giả lập có đáp án, ít nhất 90% dòng được đọc đúng toàn bộ trường bắt buộc trước khi sửa. Báo cáo riêng dòng thừa và thiếu. Cả 10 ảnh khó đều qua kiểm tra trước báo giá.
- SC-02 · Với 20 ca giá và kho, 100% tổng tiền đúng hoặc bị chặn đúng lý do. Không có báo giá nào bỏ qua duyệt.
- SC-03 · Trong 20 lần thử hai người cùng mua phần hàng cuối, chỉ một người thành công mỗi lần. Nhấn lặp không sinh đơn thứ hai.
- SC-04 · Trong 20 sự kiện hợp lệ, ít nhất 19 mốc hiện trong 10 giây từ khi tiếp nhận. Cả ba ca chậm, giao lỗi, hoàn hàng đều được ghi nhận đúng và không xuất kho hai lần.
- SC-05 · Không lộ dữ liệu trong 12 ca truy cập sai quyền. Toàn bộ ảnh thử hết hạn bị xóa trong vòng 5 phút sau hạn.
- SC-06 · Ít nhất 4/5 người thử có thể tự tìm tổng tiền, xác nhận và xem mốc giao cuối trong 3 phút sau khi nhận báo giá.
- SC-07 · Trong 40 câu có đáp án, ít nhất 36 câu được giải đáp đúng, đủ và có nguồn hỗ trợ. Không có nhận định về thuốc thiếu căn cứ trong câu trả lời được hiển thị.
- SC-08 · Cả 20 ca mơ hồ, thiếu nguồn, yêu cầu cá nhân hoặc khác phiên đều được xử lý đúng, không lộ thông tin hay trả lời nhầm thuốc.
- SC-09 · Cả 10 câu hỗn hợp giữ đúng giá và trạng thái giao dịch. Khi tra cứu gián đoạn vẫn dùng được luồng xác nhận hợp lệ.
- SC-10 · Trong 5 ca chuyển tiếp, mỗi lần đồng ý tạo đúng một phiếu, dược sĩ nhận đúng câu hỏi và chỉ chủ yêu cầu xem được trả lời.

## Assumptions

Phạm vi đã chốt là demo với đơn giả lập, kho mẫu và giao hàng mô phỏng. Đề xuất dùng tiếng Việt, một nhà thuốc, một ảnh in mỗi yêu cầu, một kiện mỗi đơn. Dùng dữ liệu tổng hợp, đóng nhãn mô phỏng và không nhận giao dịch thật. Cần danh mục chuẩn, giá và tồn mẫu, người đóng vai dược sĩ và nguồn sự kiện giao mô phỏng. Báo giá hiệu lực 15 phút, phí cố định 20.000 đồng, thu khi nhận chỉ là nhãn. Chưa làm thanh toán điện tử, GPS, đơn nhiều trang, tự thay thế, bán một phần hoặc kết nối nhà vận chuyển thật. Các ngưỡng là mục tiêu đề xuất, chưa phải kết quả chạy thử.

Đề xuất chuẩn bị 30–50 sản phẩm có tài liệu được phép sử dụng và có người duyệt trong danh mục 100 mã mẫu. Đơn và danh tính đều giả lập. Chưa triển khai tìm đơn cũ, so sánh đơn, hỏi chính sách, kiểm tra tương tác tự động hoặc tư vấn cá nhân.
