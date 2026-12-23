# VNMED24

VNMED24 là đồ án xây dựng hệ thống quản lý đơn hàng (OMS) cho nhà thuốc. Khách hàng gửi ảnh đơn thuốc qua chatbot trên web, nhận báo giá đã được dược sĩ kiểm tra và theo dõi đơn đến khi giao xong.

**Trạng thái hiện tại** · Đã khởi tạo web, API, cơ sở dữ liệu và kho tài liệu mẫu. Các chức năng nghiệp vụ và AI đang ở giai đoạn thiết kế. Toàn bộ kịch bản sử dụng dữ liệu giả lập và giao hàng mô phỏng.

[Khởi động dự án](docs/setup.md) · [Xem và chia sẻ database](docs/database.md) · [Đặc tả MVP](specs/001-prescription-oms/spec.md) · [Kế hoạch 6 tuần](specs/001-prescription-oms/plan.md) · [Danh sách công việc](specs/001-prescription-oms/tasks.md)

## Database dùng chung

[Hướng dẫn Supabase Free](docs/supabase.md) · [Dự toán sáu tuần](docs/costs.md)

Docker local vẫn là mặc định. Cấu hình staging dùng compose.supabase.yaml riêng. Dự án Supabase tại Singapore đã được khởi tạo. Thành viên mới làm theo mục 2 và 4 của hướng dẫn, không cần tạo dự án khác. Không đưa mật khẩu vào Git.

## Từ ảnh đơn thuốc đến giao hàng

1. **Khách hàng** gửi ảnh đơn thuốc. Nếu ảnh quá mờ, hệ thống hướng dẫn chụp lại.
2. **Mô hình thị giác và ngôn ngữ (VLM)** đọc ảnh, tạo bản nháp và đánh dấu các trường chưa đọc được.
3. **Dược sĩ** đối chiếu ảnh gốc, sửa và duyệt đơn hoặc nêu lý do từ chối, yêu cầu bổ sung.
4. **Dược sĩ** xác nhận tình trạng còn hàng và nhập đơn giá. Hệ thống tính thành tiền từng dòng và tổng báo giá.
5. **Khách hàng** xác nhận hoặc hủy. Dược sĩ cập nhật từng mốc giao hàng để khách theo dõi trên web. Khách có thể hủy trước khi đơn chuyển sang trạng thái Đang giao.

MVP có hai vai trò với tài khoản tạo sẵn. Quản lý tồn kho, giữ hàng, thanh toán và kết nối đơn vị vận chuyển thật nằm ngoài phạm vi.

## Đề xuất hỏi đáp về thuốc

Ngoài 10 câu chuyện người dùng trong kế hoạch của Product Owner (PO), nhóm đề xuất thêm **M-11** trong cùng 6 tuần. Phần này đang chờ PO duyệt.

Ví dụ, khách có thể hỏi “Thuốc thứ hai bảo quản thế nào?”. Chatbot xác định dòng thuốc đã được dược sĩ duyệt, truy xuất tài liệu đúng sản phẩm rồi diễn giải kèm nguồn để khách kiểm tra. Cách kết hợp truy xuất tài liệu và tạo câu trả lời này gọi là RAG.

Bản đề xuất giới hạn ở công dụng chung và cách bảo quản của 10 sản phẩm mẫu. Khi chưa xác định được thuốc, chatbot hỏi lại. Nếu thiếu nguồn hoặc khách cần tư vấn cá nhân, chatbot hướng khách đến dược sĩ.

## Lộ trình MVP

| Tuần | Kết quả dự kiến |
|---|---|
| 1 | Chốt quy tắc, phác thảo giao diện và đăng nhập theo vai trò |
| 2 | Gửi ảnh và tạo đơn nháp bằng VLM |
| 3 | Dược sĩ sửa, duyệt, từ chối hoặc yêu cầu bổ sung |
| 4 | Lập báo giá, xác nhận đơn và thử hỏi đáp có nguồn nếu được duyệt |
| 5 | Hủy đơn, cập nhật và theo dõi giao hàng, đóng băng tính năng |
| 6 | Sửa lỗi, kiểm thử nghiệm thu với người dùng và demo cuối |

## Tiêu chí nghiệm thu của PO

- 100% báo giá được lập sau khi dược sĩ duyệt đúng phiên bản đơn.
- Không tạo đơn trùng khi khách xác nhận nhiều lần.
- Độ chính xác trích xuất trước khi sửa đạt ít nhất 95% **cho từng trường** trên tối thiểu 100 ảnh giả lập.
- Không còn lỗi nghiêm trọng mức Critical.

Đây là mục tiêu nghiệm thu. Chưa có kết quả đo thực tế.

## Tài liệu Spec Kit

| Tài liệu | Nội dung |
|---|---|
| [Đối chiếu yêu cầu PO](specs/001-prescription-oms/po-mapping.md) | Phạm vi gốc, đề xuất M-11 và các quyết định cần duyệt |
| [Cơ sở lựa chọn giải pháp](specs/001-prescription-oms/research.md) | Phương án kỹ thuật và rủi ro cần kiểm chứng |
| [Mô hình dữ liệu](specs/001-prescription-oms/data-model.md) | Thực thể, quyền sở hữu và trạng thái đơn |
| [Hợp đồng API](specs/001-prescription-oms/contracts/oms.md) | Giao diện dự kiến cho khách hàng và dược sĩ |
| [Kịch bản nghiệm thu](specs/001-prescription-oms/quickstart.md) | Các ca kiểm thử và cách đo độ chính xác |
| [Checklist đặc tả](specs/001-prescription-oms/checklists/requirements.md) | Nội dung đã rà soát và các điểm chờ duyệt |

[Bản lưu trước khi đối chiếu PO](specs/001-prescription-oms/archive/pre-po/spec.md) chỉ dùng để tham khảo lịch sử thiết kế.
