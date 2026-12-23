# VNMED24 · Công việc theo MVP sáu tuần

Người dùng đã duyệt khởi tạo nền tảng T003 và dữ liệu mẫu. Các quyết định nghiệp vụ và M-11 vẫn chờ PO. [P] có thể làm song song khi đủ đầu vào. US1–US11 tương ứng M-01–M-11. Số nhiệm vụ nhóm theo story, lịch thực hiện theo tuần ghi tại từng nhóm và [kế hoạch](plan.md). Đường dẫn là dự kiến.

## Phase 1 · Chuẩn bị tuần 1

- [ ] T001 Chốt các quyết định PO, tiêu chí và người duyệt trong specs/001-prescription-oms/po-mapping.md. Ghi kết quả cho M-11 riêng.
- [ ] T002 [P] Vẽ luồng khách và dược sĩ gồm trạng thái lỗi ở docs/wireframes.md.

## Phase 2 · Nền tảng tuần 1

- [X] T003 Tạo compose.yaml, backend/app/main.py, frontend/src/App.tsx và backend/migrations/ cho hai giao diện, dịch vụ ảnh, cơ sở dữ liệu và môi trường thử riêng.

## Phase 3 · US1 / M-01 · Tuần 1 · Đăng nhập đúng quyền, U01

- [ ] T004 Tạo tài khoản mẫu và phiên tại backend/app/seed_demo.py và backend/app/access.py theo data-model.md Account.role, Request.owner.
- [ ] T005 Tạo màn hình frontend/src/Login.tsx và kiểm tra chéo quyền bằng tests/test_access.py.

## Phase 4 · US2 / M-02 · Tuần 2 · Gửi ảnh, U02

- [ ] T006 Xử lý ảnh riêng, phát hiện lỗi, gửi lại và loại kết quả cũ tại backend/app/requests.py theo data-model.md Request.revision, Request.state.
- [ ] T007 Tạo khung chat gửi ảnh ở frontend/src/Chat.tsx và thử ảnh mờ, lỗi và thay ảnh ở tests/test_images.py.

## Phase 5 · US3 / M-03 · Tuần 2 · Đọc nháp, U03

- [ ] T008 [P] Chuẩn bị tập phát triển và ít nhất 100 ảnh kiểm định độc lập có nhãn ở fixtures/prescriptions/manifest.json.
- [ ] T009 Tích hợp VLM, cờ lỗi, nháp và chế độ nhập tay ở backend/app/reader.py và frontend/src/Draft.tsx theo data-model.md Line.extraction.
- [ ] T010 Tạo phép đo từng trường tại backend/app/evaluate.py và kiểm tra công thức bằng tests/test_metrics.py.

## Phase 6 · US4 / M-04 · Tuần 3 · Duyệt, U04

- [ ] T011 Lưu sửa và duyệt theo data-model.md Line.approved, Review.decision tại backend/app/reviews.py.
- [ ] T012 Hiển thị hàng đợi và so ảnh tại frontend/src/Review.tsx, kiểm tra lịch sử sửa ở tests/test_review.py.

## Phase 7 · US5 / M-05 · Tuần 3 · Từ chối hoặc bổ sung, U05

- [ ] T013 Bổ sung hai quyết định và lý do bắt buộc vào backend/app/reviews.py.
- [ ] T014 Hiển thị lý do và nút gửi lại đúng trường hợp trong frontend/src/Chat.tsx, kiểm tra ở tests/test_decisions.py.

## Phase 8 · US6 / M-06 · Tuần 4 · Gửi giá, U06

- [ ] T015 Tạo kiểm tra duyệt, hàng và tổng tiền tại backend/app/quotes.py theo data-model.md Quote.lines, Quote.state.
- [ ] T016 Tạo biểu mẫu giá và thẻ khách ở frontend/src/Quote.tsx, kiểm thử chặn giá sai tại tests/test_quotes.py.

## Phase 9 · US7 / M-07 · Tuần 4 · Xác nhận, U07

- [ ] T017 Tạo giao dịch xác nhận và ràng buộc duy nhất tại backend/app/checkout.py theo data-model.md Order.source, Order.status, Event.transition.
- [ ] T018 Nối nút xác nhận ở frontend/src/Quote.tsx, thử đồng thời và gửi lặp bằng tests/test_checkout.py.

## Phase 10 · US8 / M-08 · Tuần 5 · Hủy, U08

- [ ] T019 Xử lý hủy báo giá và hủy đơn có khóa tại backend/app/cancel.py theo data-model.md Quote.state, Order.status.
- [ ] T020 Hiển thị điều kiện hủy tại frontend/src/Cancel.tsx, thử xung đột giao bằng tests/test_cancel.py.

## Phase 11 · US9 / M-09 · Tuần 5 · Cập nhật giao, U09

- [ ] T021 [P] Tạo chuyển trạng thái cho dược sĩ trong backend/app/delivery.py theo data-model.md Order.status, Event.transition.
- [ ] T022 Nối nút cập nhật trong frontend/src/Delivery.tsx và thử chuyển sai trong tests/test_delivery.py.

## Phase 12 · US10 / M-10 · Tuần 5 · Theo dõi, U10

- [ ] T023 Đọc lịch sử đúng quyền tại backend/app/tracking.py.
- [ ] T024 Tạo trang frontend/src/Tracking.tsx, thử cập nhật và tải lại bằng frontend/e2e/tracking.spec.ts.

## Phase 13 · US11 / M-11 đề xuất · Tuần 2–5 · Hỏi đáp có nguồn, U11

- [ ] T025 [P] Tuần 2, sau khi PO duyệt, chuẩn bị 20 mục có nguồn và 30 câu thử trong fixtures/knowledge/manifest.json theo data-model.md Passage.source.
- [ ] T026 Tuần 3, kiểm tra quyền và truy xuất đúng dòng, chủ đề tại backend/app/retrieval.py theo data-model.md Context.scope.
- [ ] T027 Tuần 4, nối mô hình diễn giải và mở nguồn, tách giá khỏi câu trả lời ở backend/app/chat.py và frontend/src/Knowledge.tsx.
- [ ] T028 Tuần 5, kiểm tra 30 ca gồm từ chối và lỗi trong tests/test_knowledge.py, ghi đánh giá nguồn vào reports/rag.md.

## Phase 14 · Đóng băng và nghiệm thu

- [ ] T029 Cuối tuần 5, chạy xuyên suốt frontend/e2e/oms.spec.ts và ghi phiên bản đóng băng vào reports/freeze.md.
- [ ] T030 Tuần 6, chạy U01–U10, đo SC-01–04 và báo cáo riêng U11/SC-05 trong reports/acceptance.md.
- [ ] T031 Tuần 6, sửa lỗi, kiểm thử lại, đối chiếu danh sách Critical trong reports/issues.md và ghi biên bản demo vào reports/acceptance.md.

## Phụ thuộc và cách triển khai

T001–T003 mở nền tảng. M-01 → M-02 → M-03 → M-04/05 → M-06 → M-07 → M-08/09/10. Sau M-07, T019 và T021 có thể làm đồng thời, thử xung đột sau khi cả hai hoàn tất. M-11 bắt đầu chuẩn bị song song M-02, cần dòng duyệt M-04 để nối dữ liệu. T029 chốt tất cả tính năng được duyệt. Mỗi story có thể thử bằng dữ liệu khởi đầu ở quickstart.md. Không thêm chức năng mới tuần 6.