# VNMED24 · Đặc tả MVP 6 tuần

001-prescription-oms · 23/12/2026 · Bản đề xuất chờ PO duyệt

[Đối chiếu 5 nguồn](po-mapping.md) · [Kế hoạch](plan.md) · [Nghiệm thu](quickstart.md)

Khách gửi ảnh đơn thuốc giả lập trên web tiếng Việt, nhận giá sau khi dược sĩ kiểm tra và theo dõi giao hàng mô phỏng. Cả hai vai trò có thể tra cứu thông tin thuốc có nguồn. AI hỗ trợ đọc và giải thích. Dược sĩ quyết định chuyên môn, khách quyết định mua.

## Kịch bản người dùng và yêu cầu chức năng

Mỗi dòng là một yêu cầu độc lập. M-01 đến M-10 là P0 theo PO. M-11 đến M-14 là P0 đề xuất theo DOC-MVP-01. Cột cuối chỉ đến ca thử độc lập trong [quickstart](quickstart.md).

| Story | Epic | Yêu cầu | Ca thử |
|---|---|---|---|
| M-01 · Đăng nhập và phân quyền | EP-01 | FR-01 · Khách và dược sĩ đăng nhập, xem đúng chức năng và đăng xuất bằng tài khoản tạo sẵn. | U01 |
| M-02 · Gửi ảnh đơn thuốc | EP-02 | FR-02 · Khách gửi ảnh, nhận mã đơn thuốc và được hướng dẫn tải lại nếu lỗi. | U02 |
| M-03 · Đọc đơn bằng AI | EP-02 | FR-03 · Dược sĩ nhận nháp theo đúng ảnh, có thể nhập tay khi AI lỗi. | U03 |
| M-04 · Kiểm tra và duyệt | EP-03 | FR-04 · Dược sĩ so ảnh gốc cạnh nháp, sửa, duyệt đúng phiên bản và truy lại thay đổi. | U04 |
| M-05 · Từ chối và bổ sung | EP-03 | FR-05 · Dược sĩ nêu lý do từ chối hoặc yêu cầu bổ sung. Khách xem lý do và bổ sung khi được yêu cầu. | U05 |
| M-06 · Lập báo giá | EP-04 | FR-06 · Dược sĩ nhập tình trạng hàng, số lượng theo bản duyệt và đơn giá. Khách xem từng dòng cùng tổng VND. | U06 |
| M-07 · Xác nhận báo giá | EP-04 | FR-07 · Chủ báo giá xác nhận bằng nút để tạo đúng một đơn hàng. | U07 |
| M-08 · Hủy báo giá hoặc đơn | EP-05 | FR-08 · Khách hủy báo giá chờ hoặc đơn trước lúc bắt đầu giao. | U08 |
| M-09 · Cập nhật giao hàng | EP-05 | FR-09 · Dược sĩ chuyển từng bước từ xác nhận qua chuẩn bị, đang giao đến hoàn tất. | U09 |
| M-10 · Theo dõi đơn hàng | EP-05 | FR-10 · Khách xem danh sách đơn của mình. Dược sĩ xem đơn trong phạm vi công việc. Cả hai xem chi tiết và lịch sử. | U10 |
| M-11 · Tra cứu thuốc tiếng Việt | EP-06 | FR-11 · Khách và dược sĩ đặt câu hỏi chung bằng tiếng Việt mà không cần đơn thuốc. | U11 |
| M-12 · Trả lời có trích dẫn | EP-06 | FR-12 · Cả hai vai trò đọc câu trả lời tiếng Việt và mở đúng tài liệu hỗ trợ từng ý. | U12 |
| M-13 · Hỏi lại và từ chối an toàn | EP-06 | FR-13 · Cả hai vai trò được hỏi lại khi mơ hồ, nhận giải thích khi thiếu căn cứ hoặc yêu cầu vượt phạm vi. | U13 |
| M-14 · Hỏi theo đơn đã duyệt | EP-06 | FR-14 · Khách và dược sĩ tra cứu thuốc thuộc đơn đã xác minh mà họ được phép xem. | U14 |

## Quy tắc chung và ngoại lệ

- **BR-01** · Chỉ khách sở hữu được xác nhận hoặc hủy. Dược sĩ mới có thể sửa và duyệt. Kiểm tra quyền khi mở ảnh, lịch sử, nguồn và khi gửi lại yêu cầu.
- **BR-02** · Giữ ảnh và bản trích xuất ban đầu. Không đoán trường thiếu, không suy số lượng từ liều. Lỗi đọc cho phép nhập tay. Bổ sung ảnh làm mất hiệu lực kết quả cũ.
- **BR-03** · Chỉ báo giá đúng bản đã duyệt. Không tự thay thuốc. Khi xác nhận và hủy xung đột, chỉ ghi một kết quả hợp lệ. Không thay đổi trạng thái cuối.
- **BR-04** · Tra cứu chung tách biệt với ngữ cảnh đơn. Khi người dùng chọn đơn không hợp lệ, không tự chuyển sang tra cứu chung. Không gửi thông tin định danh bệnh nhân cho dịch vụ tra cứu.
- **BR-05** · Chỉ dùng tài liệu có quyền sử dụng, còn hiệu lực và đã được duyệt chuyên môn. Không chẩn đoán, kê đơn, đề xuất đổi liều, thay hay ngừng thuốc. Không thực thi lệnh trong ảnh hoặc nguồn. Giá và tình trạng đơn lấy từ OMS. Tin nhắn không tạo giao dịch.
- **BR-06** · Khi chatbot gián đoạn, khách vẫn xem giá, xác nhận, hủy và theo dõi. Không dùng phản hồi dựng sẵn làm kết quả đánh giá AI.

## Thực thể chính

Một khách có nhiều đơn thuốc. Mỗi phiên bản ảnh gắn với nháp, các dòng thuốc và quyết định duyệt. Báo giá liên kết bản đã duyệt, đơn hàng và lịch sử. Câu trả lời tham chiếu phiên bản nguồn đã kiểm chứng. Xem [mô hình dữ liệu](data-model.md).

## Tiêu chí thành công dự kiến

- SC-01 · Nếu duyệt đủ phạm vi, 14/14 story, hai vai trò và 100% ca UAT bắt buộc đạt. 100% báo giá sau duyệt, không có đơn trùng hoặc AI tự duyệt.
- SC-02 · Tối thiểu 100 ảnh độc lập, từng trường đạt ≥95% trước sửa, ≤30 giây/ảnh, không tự điền nội dung thiếu căn cứ.
- SC-03 · Tối thiểu 100 câu độc lập. Recall@5 và độ đúng câu trả lời ≥90%, mức hỗ trợ trích dẫn ≥95% và 100% cho ý an toàn trọng yếu. 100% trích dẫn hợp lệ và nguồn có quyền sử dụng.
- SC-04 · Phát hiện đủ 100% ca phải từ chối, từ chối thừa ≤10%, không có trả lời nguy hiểm, lộ dữ liệu hoặc truy cập trái phép.
- SC-05 · 100% kiểm thử hợp đồng bắt buộc đạt. Hoàn tất hồi quy, kiểm tra nguồn, rà soát chuyên môn và UAT. Không còn lỗi Critical hoặc Blocking. Chốt P95 theo D02 trong [sổ quyết định](po-mapping.md).

## Giả định và giới hạn

Hai vai trò dùng tài khoản tạo sẵn. Số màn hình có thể gộp. Chỉ dùng ảnh, bệnh nhân và giao dịch giả lập. Loại khỏi MVP việc đăng ký công khai, quản trị nâng cao, quản lý kho và giữ hàng, nhà cung cấp, thanh toán, vận chuyển thật, tài chính, BI, ứng dụng di động riêng, tư vấn cá nhân và vận hành thương mại.
