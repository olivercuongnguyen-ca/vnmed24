# Công việc OMS · 001-prescription-oms

Chỉ bắt đầu sau khi duyệt [kế hoạch](plan.md). Các đường dẫn dưới đây là vị trí dự kiến. [P] cho phép làm song song khi đã đủ đầu vào. Xem [hợp đồng](contracts/oms.md) và [ca kiểm thử](quickstart.md).

## Phase 1 · Khởi tạo

- [ ] T001 Khai báo api, worker, db, web, tests, e2e và vùng ảnh riêng trong compose.yaml.
- [ ] T002 [P] Khởi tạo FastAPI và phụ thuộc ở backend/pyproject.toml và backend/app/main.py.
- [ ] T003 [P] Khởi tạo React, TypeScript, Playwright và đường dẫn theo vai trò tại frontend/package.json và frontend/src/App.tsx.

## Phase 2 · Nền tảng chung

- [ ] T004 Tạo phiên đăng nhập, kiểm tra quyền theo đối tượng và ghi vết trong backend/app/access.py theo data-model.md Account.role, Audit.change.
- [ ] T005 [P] Tạo cấu trúc kho và migration đầu tại backend/app/stock.py và backend/migrations/001_stock.py theo data-model.md Product.sku, Product.price, Lot.balance.
- [ ] T006 [P] Chuẩn bị 30 ảnh rõ, 10 ảnh khó và đáp án trong fixtures/prescriptions/manifest.json. Thử kết nối VLM bằng một mẫu tại backend/app/vlm_probe.py.
- [ ] T007 Tạo bộ nạp tài khoản và kho mẫu trong backend/app/seed_demo.py cùng hàng đợi có hạn nhận việc ở backend/app/worker.py.

## Phase 3 · US1 (P1) · Đọc và duyệt

Đạt độc lập khi ca A chạy với danh mục cố định và có báo cáo SC-01.

- [ ] T008 [P] [US1] Viết ca A và kiểm tra chặn duyệt thiếu dòng ở tests/test_review.py.
- [ ] T009 [P] [US1] Xây màn hình tải ảnh, trạng thái và gửi lại tại frontend/src/Chat.tsx.
- [ ] T010 [US1] Tạo API yêu cầu, lưu riêng và xóa ảnh trong backend/app/requests.py theo data-model.md Request.owner, Request.revision, Request.state, Image.object.
- [ ] T011 [US1] Tích hợp bộ đọc cố định và VLM, xử lý quá hạn và kết quả cũ trong backend/app/reader.py theo data-model.md Line.reading.
- [ ] T012 [US1] Ghép danh mục và triển khai duyệt toàn ảnh tại backend/app/reviews.py theo data-model.md Line.review.
- [ ] T013 [P] [US1] Hiển thị ảnh đối chiếu, ứng viên, lý do sửa và gửi duyệt ở frontend/src/Review.tsx.
- [ ] T014 [P] [US1] Đo chất lượng trước sửa ở backend/app/evaluate.py và xuất báo cáo reports/reading.md.

## Phase 4 · US2 (P1) · Giá và xác nhận

Đạt độc lập với yêu cầu đã duyệt có sẵn, qua B và C, đạt SC-02/03.

- [ ] T015 [P] [US2] Kiểm thử giá, trùng yêu cầu và tranh chấp kho trên PostgreSQL trong tests/test_checkout.py.
- [ ] T016 [P] [US2] Xây thẻ giá từng dòng, phí, hạn, địa chỉ và nút quyết định tại frontend/src/QuoteCard.tsx.
- [ ] T017 [US2] Phát hành, từ chối và vô hiệu giá trong backend/app/quotes.py theo data-model.md Quote.snapshot, Quote.state.
- [ ] T018 [US2] Xác nhận nguyên tử, xử lý gửi lặp và giữ lô tại backend/app/checkout.py theo data-model.md Order.source, Allocation.state.
- [ ] T019 [US2] Kết nối duyệt với tính giá, làm mới báo giá và khôi phục đơn sau lỗi mạng trong backend/app/main.py và frontend/src/Chat.tsx.

## Phase 5 · US4 (P1) · Tra cứu theo đơn bằng RAG

Đạt độc lập bằng hai dòng mẫu đã duyệt và bộ F–I trong quickstart.md. Cần đạt SC-07–10. Không phụ thuộc vào nhà vận chuyển.

- [ ] T020 [P] [US4] Tạo bộ tài liệu mẫu có quyền dùng, đáp án và 75 ca F–I tại fixtures/knowledge/manifest.json và fixtures/knowledge/questions.json.
- [ ] T021 [P] [US4] Bật pgvector trong compose.yaml và thêm quy trình nhập, duyệt, rút tại backend/app/documents.py theo data-model.md Document.version, Document.status.
- [ ] T022 [US4] Tách đoạn, lưu vị trí, lập chỉ mục theo data-model.md Passage.source trong backend/app/indexer.py và nạp mẫu qua backend/app/seed_knowledge.py.
- [ ] T023 [P] [US4] Triển khai định tuyến nhiều ý, kiểm tra chủ đơn và tham chiếu dòng theo data-model.md Context.scope tại backend/app/chat.py.
- [ ] T024 [P] [US4] Xây màn hình dược sĩ kiểm tra, công bố và rút nguồn ở frontend/src/Documents.tsx.
- [ ] T025 [US4] Lọc theo sản phẩm và hiệu lực, tìm từ khóa, vector và hợp nhất thứ hạng tại backend/app/retrieval.py.
- [ ] T026 [US4] Gắn chứng cứ, kiểm tra lại quyền, xử lý thiếu nguồn và quá hạn tại backend/app/answers.py theo data-model.md Answer.evidence.
- [ ] T027 [P] [US4] Xây luồng đồng ý, phân công và trả lời ở backend/app/tickets.py và frontend/src/Tickets.tsx theo data-model.md Ticket.owner, Ticket.state.
- [ ] T028 [US4] Nối các khối chat, nút chọn dòng, xem nguồn, chuyển dược sĩ và giữ thẻ giá trong frontend/src/Chat.tsx và frontend/src/App.tsx.
- [ ] T029 [US4] Kiểm tra các ca F–I ở tests/test_chat.py, so sánh phương án tại backend/app/evaluate_rag.py và ghi kết quả đã duyệt vào reports/rag.md.

## Phase 6 · US3 (P2) · Giám sát giao hàng

Đạt độc lập bằng đơn đã giữ hàng, qua D và đạt SC-04.

- [ ] T030 [P] [US3] Kiểm thử hủy, giao lại, hoàn, mốc trùng và cảnh báo tại tests/test_delivery.py.
- [ ] T031 [P] [US3] Xây bảng điều phối và dòng thời gian khách tại frontend/src/Dispatch.tsx và frontend/src/Tracking.tsx.
- [ ] T032 [US3] Thực hiện soạn, hủy, xuất, giao lại và hoàn tại backend/app/orders.py theo data-model.md Order.state, Allocation.state.
- [ ] T033 [US3] Tạo kiện, nhận sự kiện, cách ly mốc lỗi và quét trễ tại backend/app/delivery.py theo data-model.md Shipment.assignment, Event.identity.
- [ ] T034 [US3] Nối giao diện người giao mẫu và trang theo dõi vào ứng dụng tại frontend/src/Courier.tsx và frontend/src/App.tsx.

## Phase 7 · Nghiệm thu

- [ ] T035 [P] Kiểm tra phân quyền, xóa tệp và log theo E trong tests/test_privacy.py.
- [ ] T036 [P] Chạy xuyên suốt từ ảnh qua hỏi đáp có nguồn đến giao hàng ở frontend/e2e/oms.spec.ts và đo thời gian hiển thị.
- [ ] T037 Thử với 5 người và tổng hợp SC-01 đến SC-10, phiên bản VLM và kho tri thức, sai lệch và giới hạn tại reports/acceptance.md.

## Phụ thuộc và chiến lược

T001 → T002/T003 → T004–T006 → T007. Sau nền tảng, ưu tiên US1 → US2 → US4 → US3 → nghiệm thu. Có thể dùng dữ liệu đầu vào cố định cho từng luồng trước khi nối. Ví dụ song song gồm T008/T009 cho US1, T015/T016 cho US2 và T020/T021 cho US4 và T030/T031 cho US3. Hoàn thành US2 cho phép trình diễn đặt đơn. Cần US4, US3 và nghiệm thu để bàn giao toàn bộ demo. Mọi thay đổi lược đồ đi kèm migration trong backend/migrations/ ở cùng nhiệm vụ.
