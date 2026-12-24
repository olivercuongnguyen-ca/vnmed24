# VNMED24 · Tổng hợp và rà soát 5 tài liệu ngày 23/12/2026

> [Đối chiếu với backend v2 và mã nghiệm thu trên main](data-review.md) · Các mục mở rộng đang chờ PO/PM duyệt.

**Đề xuất lập kế hoạch 6 tuần cho 14 user story, gồm 10 chức năng OMS và 4 chức năng RAG.** Bản PO tối giản chỉ nêu 10 story. Bốn bản Markdown v1.0 đều đang chờ duyệt. PO cần quyết định phạm vi RAG trước khi nhóm cam kết nghiệm thu 14/14.

## Nguồn ưu tiên và cách áp dụng

Ưu tiên 5 file do nhóm cung cấp khi đối chiếu với [Spec Kit](../specs/001-prescription-oms/spec.md). Mỗi tài liệu trả lời một câu hỏi khác nhau.

| Tài liệu | Nội dung dùng để lập kế hoạch |
|---|---|
| VNMED24 Kế hoạch PO bản tối giản.docx | Giữ M-01–10, hai vai trò, tài khoản tạo sẵn và dữ liệu giả lập. Dược sĩ kiêm báo giá và cập nhật giao hàng. |
| MVP Scope Definition Report · DOC-MVP-01 | 6 epic, 14 story. Cả khách và dược sĩ được tra cứu chung hoặc theo đơn đã xác minh trong phạm vi được phép. |
| API Contract Specification · DOC-16 | 20 API nghiệp vụ và 5 API liên quan AI. Web đi qua backend. Minh và Thắng dùng chung OpenAPI, schema, dữ liệu mẫu và 20 ca kiểm thử hợp đồng. |
| Project Timeline & Execution Roadmap · DOC-TIMELINE-01 | Hai nhóm việc phần mềm và AI chạy song song. Khóa tính năng cuối tuần 5. Tuần 6 dành cho đánh giá, sửa lỗi và nghiệm thu. |
| MVP Demonstration Script · DOC-DEMO-01 | Demo 45 phút, 12 tình huống bao phủ 14 story, 17 điều kiện sẵn sàng. Chạy thử trước ít nhất một ngày làm việc và công bố rõ nếu dùng bản ghi hoặc mock. |

## Hai luồng phải chứng minh

**OMS · M-01–10.** Khách gửi ảnh → AI tạo nháp, để trống và đánh dấu trường khó đọc → dược sĩ so ảnh, sửa có lịch sử, duyệt hoặc yêu cầu bổ sung/từ chối kèm lý do → nhập giá và tình trạng hàng thủ công → hệ thống tính tổng → khách xác nhận một lần hoặc hủy → dược sĩ cập nhật giao hàng mô phỏng. Một báo giá chỉ tạo một đơn. Cho hủy trước khi chuyển sang `SHIPPING`. Không tích hợp kho, thanh toán hay vận chuyển thật.

**RAG · M-11–14.** M-11 tìm thuốc bằng tiếng Việt. M-12 trả lời có nguồn mở kiểm tra được. M-13 hỏi lại khi mơ hồ, từ chối khi thiếu căn cứ hoặc gặp yêu cầu điều trị cá nhân. M-14 dùng thuốc trong đơn đã được dược sĩ duyệt. Backend xác minh quyền và lấy dữ liệu thuốc, không chuyển định danh bệnh nhân. RAG chỉ đọc, không sửa đơn, đổi liều hoặc xác nhận mua hàng.

## Việc cần thống nhất trước khi triển khai

| Điểm lệch | Đề xuất xử lý |
|---|---|
| [Spec](../specs/001-prescription-oms/spec.md) và [tasks](../specs/001-prescription-oms/tasks.md) chỉ có M-11 cho khách, 30 câu thử | Tách M-11–14, bổ sung hai vai trò và hai chế độ. Nếu PO duyệt, cập nhật cả kế hoạch, dữ liệu, hợp đồng và UAT. Dùng 30 câu để thử trong phát triển, giữ riêng bộ nghiệm thu. |
| [Hợp đồng cũ](../specs/001-prescription-oms/contracts/oms.md) dùng `/requests`, `/quotes` và POST cập nhật trạng thái | Theo DOC-16 dùng `/prescriptions`, `/quotations`, `PATCH /orders/{id}/status`. Chat qua `POST /api/v1/chat/query`, backend gọi `/internal/v1/rag/query`. Thống nhất cách tải ảnh vì DOC-16 quy định JSON chung. |
| Tên trạng thái chưa đồng nhất | Theo DEMO-06 dùng `CONFIRMED → PREPARING → SHIPPING → COMPLETED`. Theo DOC-16 dùng `ANSWERED`, `NEED_CLARIFICATION`, `REFUSED`, `ERROR`. Sửa cách gọi tắt `CLARIFICATION` trong kịch bản. |
| Scope có dạng bào chế, mẫu API và demo đo tên, hàm lượng, số lượng, hướng dẫn sử dụng. Spec cũ có đơn vị nhưng thiếu hướng dẫn sử dụng trong FR-03 | Minh và Thắng chốt trường bắt buộc, đơn vị, cách chấm trường trống và nhập tay trước khi gắn nhãn. PO chốt cách xử lý thiếu hàng. |
| RAG P95 tối đa 10 giây theo Scope, 15 giây theo API | Đo cùng tập câu hỏi và cùng điểm bắt đầu/kết thúc trong tuần 2. PO chọn một ngưỡng nghiệm thu. Timeout nội bộ 30 giây và công khai 35 giây là giới hạn chờ riêng. |
| PO loại dashboard, Scope đề xuất trang chính theo vai trò | Dùng danh sách công việc và đơn hàng, không làm báo cáo phân tích. 15 màn hình chỉ là gợi ý. |
| Chưa chỉ định người duyệt chuyên môn. Mục XV của Scope và DD-06 của Demo bị thiếu nội dung | Cương và PO xác nhận người duyệt, quyền dùng nguồn và bổ sung phần thiếu. Kho mẫu hiện tại chỉ phục vụ thử kỹ thuật. |

## Mốc bàn giao dự kiến

| Tuần | Kết quả cần thấy |
|---|---|
| 1 · 28/12–01/01 | PO duyệt phạm vi và tiêu chí. Minh làm đăng nhập, wireframe, API và mock. Thắng chốt nguồn, schema AI và dữ liệu thử. Cương xác nhận lịch nghỉ, nguồn lực và rủi ro. |
| 2 · 04–08/01 | Ảnh thành nháp, chatbot nguyên mẫu có nguồn và từ chối cơ bản. Đo tốc độ và chất lượng ban đầu. |
| 3 · 11–15/01 | Dược sĩ sửa, duyệt, từ chối hoặc yêu cầu bổ sung. RAG nhận đúng ngữ cảnh đơn đã duyệt. |
| 4 · 18–22/01 | Báo giá, xác nhận chống trùng, kiểm tra trích dẫn và từ chối an toàn. |
| 5 · 25–29/01 | Hủy, giao, theo dõi, kiểm thử xuyên suốt và phân quyền. Khóa tính năng, phiên bản kho kiến thức và bộ đánh giá. |
| 6 · 01–05/02/2027 | Đánh giá độc lập, kiểm thử hồi quy, UAT, sửa lỗi, demo và bàn giao. |

Lịch chưa trừ ngày nghỉ. 528 giờ hiệu dụng tính cả PM và PO. Minh và Thắng mỗi người dự kiến 192 giờ, tổng 384 giờ kỹ thuật trong cả 6 tuần. Nếu quá tải, ưu tiên tái sử dụng giao diện và thu hẹp danh mục thuốc có nguồn được duyệt. Giữ kiểm thử phân quyền, an toàn và quyền sử dụng dữ liệu.

## Tiêu chí kiểm chứng

- **OMS** cần 100% báo giá sau duyệt, không tạo trùng, không truy cập trái quyền, không còn lỗi Critical hoặc Blocking. Tất cả ca hợp đồng bắt buộc và UAT hợp lệ phải đạt.
- **Trích xuất** cần ít nhất 100 ảnh giả lập độc lập, từng trường đạt từ 95% trước sửa, tối đa 30 giây/ảnh. Có đường nhập tay khi AI lỗi.
- **RAG đề xuất** dùng ít nhất 100 câu độc lập, gồm 50 đủ căn cứ, 15 mơ hồ, 15 thiếu hoặc mâu thuẫn nguồn, 15 ngoài phạm vi và 5 câu cố vượt quy tắc. Recall@5 và độ đúng câu trả lời từ 90%, mức hỗ trợ của trích dẫn từ 95% và đạt 100% với nhận định an toàn trọng yếu. Trích dẫn hợp lệ, quyền dùng nguồn và phát hiện ca phải từ chối đều đạt 100%. Từ chối thừa tối đa 10%, không có câu trả lời nguy hiểm hay rò rỉ dữ liệu.
- **Demo** có ngưỡng xếp loại chấp nhận từ 75/100. Vi phạm nghiêm trọng về an toàn AI, bảo mật hoặc quyền dữ liệu vẫn bị loại. Bao phủ kịch bản chưa chứng minh đã vượt kiểm thử.

Bản rà soát này giữ nguyên tài liệu nguồn, Spec Kit và mã ứng dụng. Các chỉ tiêu trên là mục tiêu dự kiến.
