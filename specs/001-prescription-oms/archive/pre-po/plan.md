# Kế hoạch OMS tích hợp chatbot, VLM và RAG

**Ngày 23/12/2026 · Mã Spec Kit 001-prescription-oms · Git main · Bản đề xuất chờ duyệt**

[Đặc tả](spec.md) · [Cơ sở lựa chọn](research.md) · [Dữ liệu](data-model.md) · [Giao diện](contracts/oms.md) · [Nghiệm thu](quickstart.md) · [Công việc](tasks.md)

## Summary — Bản demo cần chứng minh điều gì?

Người mua gửi một ảnh, hỏi về từng thuốc đã duyệt và kiểm tra nguồn ngay trong chat, nhận được báo giá có thể kiểm tra từng dòng, xác nhận đúng một lần rồi biết kiện đang ở đâu trong quy trình giao. Nhà thuốc truy được nguồn từng mức giá và biết đơn nào cần can thiệp.

**Ví dụ xuyên suốt** · Mặt hàng mẫu A có 10 viên × 2.000 đồng = 20.000 đồng. B có 2 hộp × 35.000 đồng = 70.000 đồng. Tiền hàng 90.000 đồng, giao 20.000 đồng, khách xác nhận **110.000 đồng**. Nếu kho B chỉ còn một hộp lúc bấm, báo thiếu một hộp, không giữ A và không tạo đơn.

```mermaid
flowchart TD
 A[Chat nhận ảnh mẫu] --> B[VLM đọc từng dòng]
 B --> C[Đối chiếu danh mục và duyệt toàn ảnh]
 C -->|Chưa rõ| A
 C -->|Đã duyệt| Q[Cho phép hỏi về thuốc]
 Q --> R{Xác định đúng dòng?}
 R -->|Không| S[Hỏi lại người mua]
 S --> Q
 R -->|Có| T{Có đủ nguồn đúng sản phẩm?}
 T -->|Có| U[Trả lời kèm nguồn]
 T -->|Không| V[Đề nghị chuyển dược sĩ]
 C -->|Đã duyệt| D{Đủ hàng và có giá?}
 D -->|Thiếu| E[Báo dòng thiếu và chờ kiểm tra lại]
 E --> D
 D -->|Đủ| F[Thẻ báo giá có hạn]
 F -->|Từ chối| G[Kết thúc]
 F -->|Xác nhận| H{Kiểm tra lại giá và kho}
 H -->|Thay đổi| D
 H -->|Hợp lệ| I[Tạo đơn và giữ kho]
 I --> J[Soạn hàng và bàn giao]
 J --> K[Theo dõi mốc và cảnh báo]
 K --> L[Giao thành công hoặc xử lý giao lỗi]
```

## Technical Context — Kiến trúc đề xuất

Một ứng dụng web chia theo mô-đun, một cơ sở dữ liệu và một tiến trình nền. Chọn Python 3.11, FastAPI, SQLAlchemy, Alembic và PostgreSQL 16. Giao diện React với TypeScript. Chạy cục bộ qua Docker Compose, kiểm thử bằng pytest và Playwright. Đây là lựa chọn ban đầu cho kho mã trống.

| Thành phần | Trách nhiệm |
|---|---|
| Chat trên web | Hội thoại theo trạng thái, tải ảnh, hướng dẫn chụp lại, thẻ giá, nút xác nhận và lịch sử. |
| Hàng đợi dược sĩ | Đặt ảnh cạnh dòng nhận diện và ứng viên kho, đánh dấu khác biệt, duyệt hoặc yêu cầu ảnh mới. |
| Tiến trình nền | Nhận việc từ bảng công việc PostgreSQL, giới hạn thời gian đọc, kiểm tra phiên bản, dọn ảnh riêng và quét giao chậm. Khôi phục việc bị ngắt bằng hạn nhận việc. |
| OMS | Là nguồn duy nhất cho giá, khả dụng, đơn, giữ và xuất kho. Xem giao dịch trong data-model.md. |
| Điều phối | Bảng đơn theo trạng thái, thời gian từ mốc cuối và người phụ trách. Dùng tài khoản giao mẫu để phát mốc. |

Mục tiêu một kho, 100 mã hàng mẫu, 10 phiên đồng thời. Giới hạn ảnh và độ trễ theo FR-01, FR-11, SC-04. Chạy bộ giả lập cố định để kiểm tra OMS và chạy VLM thật trên ảnh tổng hợp để đo chất lượng riêng. Chưa chọn nhà cung cấp, ngân sách suy luận hoặc cam kết hỗ trợ chữ viết tay.

## Thiết kế tra cứu theo đơn

Ví dụ khi khách hỏi “Thuốc thứ hai có tác dụng gì, giá bao nhiêu?”, màn hình hiển thị hai khối riêng. Khối thông tin thuốc có trích dẫn mở được. Khối giá lấy từ phiên bản báo giá còn hiệu lực. Một khối gặp lỗi vẫn cho phép hiển thị khối còn lại.

1. **Chuẩn bị tài liệu.** Dược sĩ kiểm tra quyền sử dụng, mã sản phẩm, phiên bản và mục của tài liệu. Tách theo tiêu đề, giữ số trang hoặc vị trí đoạn, tạo chỉ mục từ khóa và vector trong PostgreSQL với pgvector. Chỉ công bố khi lập chỉ mục xong và được duyệt.
2. **Định tuyến.** Máy chủ kiểm tra phiên và quyền. Xử lý yêu cầu chuyên môn trước truy xuất. Tách các ý về đơn hàng, giá, tồn và kiến thức. Mọi thao tác đặt hàng tiếp tục qua nút xác nhận riêng.
3. **Xác định dòng.** Dùng thứ tự dòng hiển thị ổn định từ bản duyệt, tên và lựa chọn rõ của khách. Không dùng độ giống ngữ nghĩa để chọn thuốc. Nếu còn nhiều ứng viên, yêu cầu chọn trước khi tìm tài liệu.
4. **Tìm và tổng hợp.** Lọc theo mã hàng chính xác, bản còn hiệu lực và mục cần tìm. Xếp hạng từ khóa và vector riêng rồi hợp nhất theo thứ hạng. Gửi tối đa 5 đoạn cùng câu hỏi đã loại thông tin cá nhân cho mô hình ngôn ngữ. Không đưa ảnh, đơn cá nhân hoặc toàn bộ lịch sử vào kho vector.
5. **Kiểm tra đầu ra.** Yêu cầu mô hình gắn mã đoạn cho từng ý. Kiểm tra lại quyền, bản đơn, trạng thái nguồn và mã đoạn trước khi hiển thị. Mã dẫn nguồn hợp lệ chưa chứng minh nội dung đúng, nên dùng đánh giá thủ công theo [kịch bản](quickstart.md). Khi không chắc chắn, dừng phần đó và đề nghị chuyển tiếp.
6. **Duy trì giao dịch.** Giới hạn 10 giây cho tra cứu. Nếu quá hạn, trả trạng thái tạm lỗi, giữ thẻ giá và cho thử lại. Khi khách đồng ý chuyển, tạo phiếu riêng, không sửa đơn.

## Constitution Check — Trước và sau thiết kế

Tệp constitution vẫn là mẫu chưa phê duyệt. Áp dụng AGENTS.md cho việc lập tài liệu. Đã tách yêu cầu, giả định và phương án kỹ thuật. Sau thiết kế, các thao tác ghi đều đi qua quyền và trạng thái OMS. Chỉ hoàn thành bước đề xuất. Chờ duyệt trước khi viết mã hoặc kiểm thử tự động.

Sau khi bổ sung RAG, bộ đọc và mô hình trả lời không có quyền ghi vào kho hay đơn hàng. Tài liệu cần duyệt trước công bố. Không dùng thông tin cá nhân làm dữ liệu tìm kiếm chung.

## Project Structure

Tài liệu trong specs/001-prescription-oms/. Cấu trúc dự kiến gồm backend/app/ cho API, nghiệp vụ và worker, frontend/src/ cho bốn giao diện, fixtures/ cho dữ liệu tổng hợp, tests/ cho kiểm thử. Chưa tạo các thư mục mã nguồn này.

## Lộ trình và điều kiện hoàn thành

Ước lượng cho một người phát triển toàn thời gian, có sẵn quyền dùng VLM và người hỗ trợ duyệt mẫu. Chưa gồm thủ tục vận hành thật.

| Mốc | Ngày công | Kết quả kiểm tra |
|---|---:|---|
| 1 · Nền tảng | 3–4 | Đăng nhập theo vai trò, kho mẫu, ảnh và đáp án chuẩn, thử được một ảnh với VLM. |
| 2 · US1 | 5–7 | Đọc ảnh, rà soát, chụp lại, đo SC-01. |
| 3 · US2 | 5–6 | Demo đến xác nhận, kiểm chứng giá và tranh chấp kho SC-02/03. |
| 4 · US4 | 8–12 | Chuẩn bị kho 2–3 ngày, tích hợp tìm kiếm và hội thoại 4–6 ngày, đánh giá và chuyển tiếp 2–3 ngày. Đạt SC-07–10. |
| 5 · US3 | 4–5 | Có dòng thời gian và xử lý giao lỗi, đạt SC-04. |
| 6 · Nghiệm thu | 3–4 | Đo SC-05/06, chạy lại SC-01–04 và SC-07–10, ghi sai lệch và giới hạn. |

Tổng 28–38 ngày công cho bốn luồng, giả định có sẵn tài liệu được phép sử dụng và quyền gọi mô hình. Chưa tính thời gian xin tài liệu hoặc chờ duyệt bên ngoài. Nếu chưa có VLM, có thể làm giao diện và giao dịch bằng dữ liệu cố định, nhưng chưa nghiệm thu phần đọc ảnh.

## Complexity Tracking — Quyết định trước khi bắt đầu

Đã chốt đồ án demo với đơn giả lập, kho mẫu và giao hàng mô phỏng. Các đề xuất còn chờ duyệt gồm một kho, dược sĩ duyệt mọi đơn, xử lý toàn đơn, phí và hạn báo giá. Nếu dùng dữ liệu thật hoặc giao thật, cần lập lại phạm vi sau rà soát pháp lý, dữ liệu và tích hợp. Không có cấu hình bật bán thật trong bản demo.

Cần duyệt thêm phạm vi tra cứu theo đơn hiện tại, tập tài liệu 30–50 sản phẩm và tiêu chí SC-07–10. Tìm lịch sử và hỏi chính sách được tách khỏi ước lượng. Chi tiết ở [hợp đồng chatbot](contracts/oms.md) và [đánh giá RAG](research.md).
