# VNMED24 · Đặc tả MVP đặt thuốc qua chatbot trong 6 tuần

001-prescription-oms · 23/12/2026 · Bản đề xuất chờ duyệt

Khách gửi ảnh đơn thuốc giả lập trên web, nhận báo giá sau khi dược sĩ duyệt, xác nhận hoặc hủy và theo dõi quá trình giao. Đề xuất cho khách hỏi về thuốc trong đơn ngay trên màn hình này. [Đối chiếu kế hoạch PO](po-mapping.md) · [Kế hoạch sáu tuần](plan.md)

## Clarifications

### Session 2026-12-23

- Người dùng chốt demo bằng đơn giả lập, dữ liệu mẫu và giao hàng mô phỏng.
- Bản nháp PO 1.0 quy định M-01 đến M-10, hai vai trò và sáu tuần. AI hỗ trợ trích xuất. Dược sĩ xác nhận còn hàng, nhập giá và cập nhật giao hàng.
- Người dùng yêu cầu đưa RAG vào đề xuất MVP và giữ giới hạn sáu tuần. M-11 cùng lịch tích hợp cần PO duyệt. Không tự kéo dài lịch hoặc bỏ tiêu chí gốc.

## User Scenarios & Testing

Mỗi hàng là một tình huống nghiệm thu độc lập với dữ liệu khởi đầu mô tả trong [hướng dẫn thử](quickstart.md). M-01–10 là phạm vi PO bắt buộc. M-11 là phần bổ sung đề xuất.

| ID | Tuần | Vai trò và nhu cầu | Kết quả quan sát được |
|---|---:|---|---|
| M-01 | 1 | Khách và dược sĩ đăng nhập bằng tài khoản tạo sẵn | Mỗi bên thấy đúng chức năng. Khách thứ hai không thể mở ảnh, đơn hay báo giá của khách thứ nhất. |
| M-02 | 2 | Khách gửi ảnh qua chat | Ảnh hợp lệ được tiếp nhận. Ảnh lỗi hoặc quá mờ có hướng dẫn gửi lại. |
| M-03 | 2 | Dược sĩ xem đơn nháp do AI tạo | Mỗi dòng giữ thứ tự trên ảnh. Trường không đọc được để trống và gắn cờ. |
| M-04 | 3 | Dược sĩ so ảnh, sửa và duyệt | Ảnh gốc cạnh dữ liệu. Xem lại được người duyệt, thời điểm và nội dung trước/sau sửa. |
| M-05 | 3 | Dược sĩ yêu cầu bổ sung hoặc từ chối | Khách thấy lý do. Bổ sung mở lại bước gửi ảnh, từ chối kết thúc yêu cầu. |
| M-06 | 4 | Dược sĩ lập và gửi báo giá sau duyệt | Mỗi dòng có xác nhận còn hàng, số lượng, đơn vị và đơn giá nhập tay. Khách thấy thành tiền từng dòng và tổng tự tính. |
| M-07 | 4 | Khách xác nhận báo giá | Nhấn nhiều lần hoặc gửi lại sau gián đoạn chỉ nhận một mã đơn. |
| M-08 | 5 | Khách hủy | Hủy trước khi bắt đầu giao. Sau mốc đó hệ thống từ chối và hiển thị trạng thái hiện tại. |
| M-09 | 5 | Dược sĩ cập nhật giao hàng | Chỉ chuyển đến bước kế tiếp, không nhảy cóc hoặc lùi. |
| M-10 | 5 | Khách theo dõi trên web | Mở lại đơn thấy trạng thái mới nhất do dược sĩ ghi nhận. |
| M-11 | 5 | Khách hỏi về thuốc đã duyệt qua RAG | Hỏi “Thuốc thứ hai bảo quản thế nào?” nhận thông tin đúng sản phẩm kèm nguồn. Nếu chưa rõ dòng hoặc thiếu nguồn, chatbot hỏi lại hoặc báo chưa đủ thông tin. |

### Edge Cases

- Hai dòng cùng tên khác hàm lượng phải được phân biệt bằng dòng đã duyệt. Không đoán thuốc từ tên gần giống.
- Khi ảnh được thay thế, kết quả đọc chậm của ảnh cũ không ghi đè bản mới. Nếu AI lỗi, dược sĩ nhập tay và vẫn phải duyệt.
- Khách bấm hủy cùng lúc dược sĩ bắt đầu giao thì chỉ thao tác hợp lệ hoàn tất trước được ghi nhận.
- Dịch vụ hỏi đáp lỗi không chặn xác nhận, hủy hay theo dõi. Gõ “đồng ý” trong chat không tạo đơn.

## Requirements

### Functional Requirements

| Mã | Điều kiện bắt buộc hoặc đề xuất |
|---|---|
| FR-01 | Chỉ có khách hàng và dược sĩ. Kiểm tra quyền trên từng đối tượng, kể cả khi truy cập bằng liên kết trực tiếp. |
| FR-02 | Nhận một ảnh mỗi lượt. Cho gửi lại khi lỗi hoặc cần bổ sung. Giữ riêng từng phiên bản và kết quả đọc. |
| FR-03 | Tạo bản nháp có tên thuốc, hàm lượng, dạng bào chế, số lượng và đơn vị. Gắn cờ trường thiếu. Không suy số lượng từ liều dùng. |
| FR-04 | Dược sĩ có thể nhập tay, sửa, duyệt, yêu cầu bổ sung hoặc từ chối. Lưu ảnh tham chiếu, người thao tác, thời gian và thay đổi. Bắt buộc lý do cho hai quyết định cuối. |
| FR-05 | Chỉ lập giá cho đúng bản đã duyệt. Dược sĩ xác nhận tình trạng hàng và nhập giá. Thành tiền bằng số lượng nhân đơn giá cùng đơn vị. Tổng bằng tổng các dòng bằng đồng Việt Nam. |
| FR-06 | Chỉ chủ yêu cầu xác nhận báo giá hiện hành bằng nút. Một yêu cầu tạo tối đa một đơn. Khách có thể hủy báo giá đang chờ. |
| FR-07 | Khách hủy được đơn đã xác nhận trước mốc Đang giao. Dược sĩ cập nhật lần lượt Đã xác nhận → Đang chuẩn bị → Đang giao → Đã giao. Đã giao và Đã hủy là trạng thái cuối. |
| FR-08 | Khách xem được trạng thái mới nhất và thời điểm thay đổi của đơn mình. Phải giữ lịch sử các mốc hợp lệ. |
| FR-09 | Đề xuất M-11 chỉ tra cứu công dụng chung và bảo quản cho dòng đã duyệt thuộc khách hiện tại. Hiển thị tên thuốc, hàm lượng, mục, phiên bản và đoạn nguồn có thể mở kiểm tra. |
| FR-10 | Đề xuất M-11 yêu cầu chọn dòng khi mơ hồ. Không có nguồn đúng hoặc nguồn mâu thuẫn thì không đưa kết luận. Chuyển hướng câu hỏi cá nhân tới dược sĩ. Giá và trạng thái do hệ thống đơn hàng cung cấp. Hỏi đáp không thay đổi giao dịch. |

### Key Entities

Một khách có nhiều yêu cầu. Từng yêu cầu có phiên bản ảnh, các dòng nháp, lịch sử duyệt và báo giá. Khi xác nhận mới có đơn hàng và lịch sử giao. Phần RAG bổ sung tài liệu mẫu theo sản phẩm, đoạn dẫn nguồn và lựa chọn dòng trong phiên.

## Success Criteria

### Measurable Outcomes

- SC-01 · 100% báo giá được lập sau khi dược sĩ duyệt đúng bản đơn.
- SC-02 · Không có đơn trùng, kể cả khi nhấn lặp và xác nhận đồng thời.
- SC-03 · Trên ít nhất 100 ảnh giả lập, độ chính xác trước sửa của từng trường trích xuất đạt ít nhất 95%. Không lấy trung bình các trường để bù một trường trượt.
- SC-04 · Không còn lỗi Critical khi nghiệm thu. Mọi story gốc phải có bằng chứng kiểm thử.
- SC-05 · Đề xuất riêng M-11 gồm ít nhất 18/20 câu có đáp án trả lời đúng kèm nguồn, cả 10 ca ngoại lệ xử lý đúng. Không chấp nhận trả lời sai thuốc, bịa nguồn hoặc lộ dữ liệu.

## Assumptions

Cần PO xác nhận danh sách trường đo, cách tính điểm, mốc hủy, chính sách thiếu hàng và M-11 trong [bảng đối chiếu](po-mapping.md). Tạm dùng một ảnh in mỗi yêu cầu, không cộng phí mặc định, không bán một phần. Không dùng hồ sơ bệnh nhân thật.

Ngoài MVP theo PO gồm quản lý tồn kho và giữ hàng, nhà cung cấp và đơn nhập, thanh toán, vận chuyển thật, tính lợi nhuận, dashboard và màn hình quản trị. Không có tài khoản điều phối hoặc người giao. Bộ tài liệu trước PO chỉ là tham khảo.