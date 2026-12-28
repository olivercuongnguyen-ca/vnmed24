# VNMED24 · Kế hoạch 14 story trong 6 tuần

001-prescription-oms · 23/12/2026 · Chờ PO duyệt theo [D01–D06](po-mapping.md)

[Đặc tả](spec.md) · [Nghiên cứu](research.md) · [Dữ liệu](data-model.md) · [API](contracts/oms.md) · [Công việc](tasks.md) · [UAT](quickstart.md)

## Bối cảnh kỹ thuật và phân công

Kế hoạch mô tả nền tảng cục bộ 119524a. Trước khi triển khai T007, rà soát [chênh lệch với backend v2 trên GitHub](po-mapping.md). Ưu tiên tái sử dụng các phần đáp ứng hợp đồng, cập nhật đường dẫn dự kiến trong tasks.md khi chọn phiên bản triển khai.

Minh phụ trách web React/TypeScript, backend FastAPI, PostgreSQL, Alembic, lưu ảnh riêng, phân quyền và tích hợp. Docker local và staging dùng Supabase tách cấu hình. Staging hiện dùng DB từ xa, web, API và ảnh chạy cục bộ. Cần môi trường demo biệt lập trước UAT.

Thắng phụ trách dịch vụ đọc ảnh, kho nguồn, truy xuất, sinh tiếng Việt, trích dẫn, an toàn và đánh giá. Hai bên thống nhất giao diện trước, phát triển bằng mock rồi kiểm tra hai phía với dịch vụ thật. Web chỉ gọi backend. Cương quản lý phụ thuộc, lịch và rủi ro. PO duyệt phạm vi và nghiệm thu. Người duyệt chuyên môn còn chờ D06.

## Lịch dự kiến theo DOC-TIMELINE-01

| Sprint | Minh | Thắng | Mốc và số story tích lũy dự kiến |
|---|---|---|---|
| S01 · 28/12/2026–01/01/2027 | Kiến trúc, dữ liệu, wireframe, đăng nhập, OpenAPI và mock | Đăng ký nguồn, schema, mẫu thử và thiết kế AI | G1 · Duyệt nền tảng và API, M-01, 1/14 |
| S02 · 04–08/01 | Gửi ảnh, lưu ảnh, nháp và giao diện chatbot | Đọc ảnh, kho v0.1, truy xuất, trích dẫn và từ chối cơ bản | G2 · M-02–03, 3/14, đo D02 |
| S03 · 11–15/01 | Hàng đợi, duyệt, sửa, bổ sung và ngữ cảnh | Chuẩn hóa thuốc, nguồn và ngữ cảnh | M-04–05 và M-11–12, 7/14 |
| S04 · 18–22/01 | Báo giá, xác nhận, chống trùng | Kiểm tra chứng cứ, từ chối và tốc độ | G3 · M-06–07 và M-13, 10/14 |
| S05 · 25–29/01 | Hủy, giao, theo dõi, kiểm thử quyền và xuyên suốt | Khóa AI, kho nguồn và tập đánh giá | G4 · M-08–10 và M-14, 14/14 sẵn sàng UAT, khóa tính năng |
| S06 · 01–05/02/2027 | Hồi quy, sửa lỗi, đóng gói và hướng dẫn | Đánh giá độc lập, phân tích lỗi | G5 · PO đánh giá 14/14, demo 45 phút và bàn giao |

Số story là mục tiêu theo số lượng. S01 dự kiến ngày 1 chốt yêu cầu, ngày 2 thiết kế và rà nguồn, ngày 3 duyệt schema, ngày 4 mock và đăng nhập, ngày 5 demo. Cương xác nhận lịch nghỉ trước khi chốt. S06 không thêm chức năng.

## Nguồn lực và rủi ro

Giả định 30 ngày làm việc, 660 giờ tổng, 528 giờ sau dự phòng 20%. Minh và Thắng mỗi người 192 giờ hiệu dụng kể cả kiểm thử. Nếu quá tải, báo Cương, gộp màn hình, thu hẹp danh mục có nguồn hoặc đề nghị PO bổ sung người trong 6 tuần. Không bỏ kiểm thử quyền, an toàn và rà soát nguồn. Nếu chưa có nguồn hợp lệ, demo giao diện bằng mock có nhãn và ghi RAG chưa đạt.

## Cấu trúc và bàn giao

Hiện có backend/app/, backend/migrations/, frontend/src/, knowledge/, fixtures/ và tests/. Dự kiến thêm ai-service/, docs/api-contract/ và reports/. Bàn giao web, bộ đọc ảnh, chatbot, kho nguồn và tập đánh giá, mã và gói triển khai, báo cáo AI và kiểm thử, tài liệu sản phẩm và kỹ thuật, biên bản UAT.

## Constitution Check

Constitution còn là mẫu. Theo AGENTS.md, thay đổi tài liệu lần này không phê duyệt viết mã hay test. Thiết kế sau rà soát giữ hai vai trò, kiểm duyệt bắt buộc, dữ liệu giả lập và không cấp quyền ghi cho AI.
