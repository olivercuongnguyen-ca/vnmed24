# VNMED24 · Công việc theo 14 story

[Đặc tả](spec.md) · [Lịch và người phụ trách](plan.md) · [Ca thử U01–14](quickstart.md) · [Ma trận](po-mapping.md)

US1–US14 tương ứng M-01–14. [P] cho phép làm song song khi đủ đầu vào. Đường dẫn mới là dự kiến. T003 ghi nhận nền tảng đã có. Chỉ triển khai mã và kiểm thử sau khi được duyệt. Giữ mã T001–T003, đánh số lại từ T004 cho phạm vi RAG mới. Số nhiệm vụ không quy định thứ tự sprint.

## Giai đoạn 1 · Chuẩn bị S01

- [ ] T001 Cương và PO ghi kết quả D01, D03–06 vào specs/001-prescription-oms/po-mapping.md, lên lịch D02 cho S02.
- [ ] T002 [P] Minh vẽ hai luồng OMS và hai chế độ chat tại docs/wireframes.md, ghi quyền và lỗi.
- [X] T003 Khởi tạo compose.yaml, backend/app/main.py, frontend/src/App.tsx, backend/migrations/ và dữ liệu mẫu.

## Giai đoạn 2 · Nền tảng chung S01

- [ ] T004 Minh và Thắng thống nhất 25 giao diện, tạo docs/api-contract/openapi.yaml, schemas/ và fixtures/ theo contracts/oms.md.
- [ ] T005 Minh dựng docs/api-contract/mock-server/ và bộ CT-01–20 tại docs/api-contract/contract-tests/ với Thắng.
- [ ] T006 [P] Thắng lập danh mục quyền nguồn, người duyệt và phiên bản tại knowledge/sources.md, thiết kế bộ ảnh và câu hỏi độc lập tại fixtures/evaluation/manifest.json.
- [ ] T007 [P] Minh đối chiếu backend/migrations/ với data-model.md, lập kế hoạch thay đổi quyền và kiểm thử ánh xạ trạng thái tại docs/database.md.

## Giai đoạn 3 · US1 · M-01 · Đăng nhập và phân quyền · Tuần 1

Đạt khi U01 qua độc lập với dữ liệu mẫu. Khách và dược sĩ đăng nhập, xem đúng chức năng và đăng xuất bằng tài khoản tạo sẵn.

- [ ] T008 [US1] Hoàn thiện đăng nhập, đăng xuất, kiểm tra quyền và phiên cho tài khoản mẫu tại backend/app/seed_demo.py và backend/app/access.py theo data-model.md Account.role, Request.owner.
- [ ] T009 [US1] Tạo màn hình frontend/src/Login.tsx và kiểm tra chéo quyền bằng tests/test_access.py.

## Giai đoạn 4 · US2 · M-02 · Gửi ảnh đơn thuốc · Tuần 2

Đạt khi U02 qua độc lập với dữ liệu mẫu. Khách gửi ảnh, nhận mã đơn thuốc và được hướng dẫn tải lại nếu lỗi.

- [ ] T010 [US2] Xử lý ảnh riêng, phát hiện lỗi, gửi lại và loại kết quả cũ tại backend/app/requests.py theo data-model.md Request.revision, Request.state.
- [ ] T011 [US2] Tạo khung chat gửi ảnh ở frontend/src/Chat.tsx và thử ảnh mờ, lỗi và thay ảnh ở tests/test_images.py.

## Giai đoạn 5 · US3 · M-03 · Đọc đơn bằng AI · Tuần 2

Đạt khi U03 qua độc lập với dữ liệu mẫu. Dược sĩ nhận nháp theo đúng ảnh, có thể nhập tay khi AI lỗi.

- [ ] T012 [US3] [P] Chuẩn bị tập phát triển và ít nhất 100 ảnh kiểm định độc lập có nhãn ở fixtures/prescriptions/manifest.json.
- [ ] T013 [US3] Tích hợp VLM, cờ lỗi, nháp và chế độ nhập tay ở ai-service/extraction.py và backend/app/reader.py và frontend/src/Draft.tsx theo data-model.md Line.extraction.
- [ ] T014 [US3] Thắng tạo phép đo từng trường tại backend/app/evaluate.py và kiểm tra công thức bằng tests/test_metrics.py.

## Giai đoạn 6 · US4 · M-04 · Kiểm tra và duyệt · Tuần 3

Đạt khi U04 qua độc lập với dữ liệu mẫu. Dược sĩ so ảnh gốc cạnh nháp, sửa, duyệt đúng phiên bản và truy lại thay đổi.

- [ ] T015 [US4] Lưu sửa và duyệt theo data-model.md Line.approved, Review.decision tại backend/app/reviews.py.
- [ ] T016 [US4] Hiển thị hàng đợi và so ảnh tại frontend/src/Review.tsx, kiểm tra lịch sử sửa ở tests/test_review.py.

## Giai đoạn 7 · US5 · M-05 · Từ chối và bổ sung · Tuần 3

Đạt khi U05 qua độc lập với dữ liệu mẫu. Dược sĩ nêu lý do từ chối hoặc yêu cầu bổ sung. Khách xem lý do và bổ sung khi được yêu cầu.

- [ ] T017 [US5] Bổ sung hai quyết định và lý do bắt buộc vào backend/app/reviews.py.
- [ ] T018 [US5] Hiển thị lý do và nút gửi lại đúng trường hợp trong frontend/src/Chat.tsx, kiểm tra ở tests/test_decisions.py.

## Giai đoạn 8 · US6 · M-06 · Lập báo giá · Tuần 4

Đạt khi U06 qua độc lập với dữ liệu mẫu. Dược sĩ nhập tình trạng hàng, số lượng theo bản duyệt và đơn giá. Khách xem từng dòng cùng tổng VND.

- [ ] T019 [US6] Tạo kiểm tra duyệt, hàng và tổng tiền tại backend/app/quotes.py theo data-model.md Quote.lines, Quote.state.
- [ ] T020 [US6] Tạo biểu mẫu giá và thẻ khách ở frontend/src/Quote.tsx, kiểm thử chặn giá sai tại tests/test_quotes.py.

## Giai đoạn 9 · US7 · M-07 · Xác nhận báo giá · Tuần 4

Đạt khi U07 qua độc lập với dữ liệu mẫu. Chủ báo giá xác nhận bằng nút để tạo đúng một đơn hàng.

- [ ] T021 [US7] Tạo giao dịch xác nhận và ràng buộc duy nhất tại backend/app/checkout.py theo data-model.md Order.source, Order.status, Event.transition.
- [ ] T022 [US7] Nối nút xác nhận ở frontend/src/Quote.tsx, thử đồng thời và gửi lặp bằng tests/test_checkout.py.

## Giai đoạn 10 · US8 · M-08 · Hủy báo giá hoặc đơn · Tuần 5

Đạt khi U08 qua độc lập với dữ liệu mẫu. Khách hủy báo giá chờ hoặc đơn trước lúc bắt đầu giao.

- [ ] T023 [US8] Xử lý hủy báo giá và hủy đơn có khóa tại backend/app/cancel.py theo data-model.md Quote.state, Order.status.
- [ ] T024 [US8] Hiển thị điều kiện hủy tại frontend/src/Cancel.tsx, thử xung đột giao bằng tests/test_cancel.py.

## Giai đoạn 11 · US9 · M-09 · Cập nhật giao hàng · Tuần 5

Đạt khi U09 qua độc lập với dữ liệu mẫu. Dược sĩ chuyển từng bước từ xác nhận qua chuẩn bị, đang giao đến hoàn tất.

- [ ] T025 [US9] [P] Tạo chuyển trạng thái cho dược sĩ trong backend/app/delivery.py theo data-model.md Order.status, Event.transition.
- [ ] T026 [US9] Nối nút cập nhật trong frontend/src/Delivery.tsx và thử chuyển sai trong tests/test_delivery.py.

## Giai đoạn 12 · US10 · M-10 · Theo dõi đơn hàng · Tuần 5

Đạt khi U10 qua độc lập với dữ liệu mẫu. Khách xem danh sách đơn của mình. Dược sĩ xem đơn trong phạm vi công việc. Cả hai xem chi tiết và lịch sử.

- [ ] T027 [US10] Đọc lịch sử đúng quyền tại backend/app/tracking.py.
- [ ] T028 [US10] Tạo danh sách, chi tiết và lịch sử trên frontend/src/Tracking.tsx, thử cập nhật và tải lại bằng frontend/e2e/tracking.spec.ts.

## Giai đoạn 13 · US11 · M-11 · Tra cứu thuốc tiếng Việt · Tuần 2–3

Đạt khi U11 qua độc lập với dữ liệu mẫu. Khách và dược sĩ đặt câu hỏi chung bằng tiếng Việt mà không cần đơn thuốc.

- [ ] T029 [P] [US11] Thắng thực hiện phần AI cho tra cứu thuốc tiếng việt tại ai-service/search.py theo AI-02–03.
- [ ] T030 [US11] Minh triển khai tại backend/app/search.py và frontend/src/search.tsx. Tra cứu chung, chỉ mục nguồn được phép và giao diện chat hai vai trò.
- [ ] T031 [US11] Minh và Thắng kiểm tra U11 trên cả hai vai trò ở tests/test_search.py, ghi lỗi và phiên bản.

## Giai đoạn 14 · US12 · M-12 · Trả lời có trích dẫn · Tuần 2–3

Đạt khi U12 qua độc lập với dữ liệu mẫu. Cả hai vai trò đọc câu trả lời tiếng Việt và mở đúng tài liệu hỗ trợ từng ý.

- [ ] T032 [P] [US12] Thắng thực hiện phần AI cho trả lời có trích dẫn tại ai-service/citations.py theo AI-02–03.
- [ ] T033 [US12] Minh triển khai tại backend/app/citations.py và frontend/src/citations.tsx. Sinh câu trả lời bám nguồn, kiểm tra từng trích dẫn và hiển thị đoạn chứng cứ.
- [ ] T034 [US12] Minh và Thắng kiểm tra U12 trên cả hai vai trò ở tests/test_citations.py, ghi lỗi và phiên bản.

## Giai đoạn 15 · US13 · M-13 · Hỏi lại và từ chối an toàn · Tuần 2–4

Đạt khi U13 qua độc lập với dữ liệu mẫu. Cả hai vai trò được hỏi lại khi mơ hồ, nhận giải thích khi thiếu căn cứ hoặc yêu cầu vượt phạm vi.

- [ ] T035 [P] [US13] Thắng thực hiện phần AI cho hỏi lại và từ chối an toàn tại ai-service/safety.py theo AI-02–03.
- [ ] T036 [US13] Minh triển khai tại backend/app/safety.py và frontend/src/safety.tsx. Phân biệt mơ hồ, từ chối, lỗi kỹ thuật và kiểm soát nội dung trước khi trả.
- [ ] T037 [US13] Minh và Thắng kiểm tra U13 trên cả hai vai trò ở tests/test_safety.py, ghi lỗi và phiên bản.

## Giai đoạn 16 · US14 · M-14 · Hỏi theo đơn đã duyệt · Tuần 3–5

Đạt khi U14 qua độc lập với dữ liệu mẫu. Khách và dược sĩ tra cứu thuốc thuộc đơn đã xác minh mà họ được phép xem.

- [ ] T038 [P] [US14] Thắng thực hiện phần AI cho hỏi theo đơn đã duyệt tại ai-service/context.py theo AI-02–05.
- [ ] T039 [US14] Minh triển khai tại backend/app/context.py và frontend/src/context.tsx. Backend dựng ngữ cảnh tối thiểu, tích hợp AI, kiểm tra phiên bản và cô lập lỗi.
- [ ] T040 [US14] Minh và Thắng kiểm tra U14 trên cả hai vai trò ở tests/test_context.py, ghi lỗi và phiên bản.

## Giai đoạn 17 · Tích hợp và bàn giao

- [ ] T041 S02 · Minh và Thắng nối bản thử đọc ảnh và chat, đo D02 và ghi kết quả tích hợp trong reports/baseline.md.
- [ ] T042 S05 · Minh kiểm thử xuyên suốt tại frontend/e2e/oms.spec.ts, xác minh phân quyền, giao dịch đồng thời, mất AI và CT-01–20 trong reports/integration.md.
- [ ] T043 [P] S05 · Thắng khóa phiên bản AI, nguồn đã duyệt và hai tập độc lập tại fixtures/evaluation/manifest.json. Cương kiểm tra đủ 14 story và ghi reports/freeze.md sau T042.
- [ ] T044 S06 · Thắng đánh giá SC-02–04 trên ≥100 ảnh và ≥100 câu, ghi reports/ai-evaluation.md với người duyệt chuyên môn.
- [ ] T045 [P] S06 · Minh kiểm tra SC-01, SC-05, hồi quy, sửa lỗi và đóng gói theo docs/setup.md, ghi reports/issues.md.
- [ ] T046 S06 · Cương chạy thử 17 điều kiện, tổ chức UAT và 12 tình huống, PO ghi kết luận vào reports/acceptance.md sau T044–045.

## Phụ thuộc và cách triển khai

S01 chốt giao diện trước tích hợp. US1 mở quyền cho các luồng. US2 → US3 → US4 và US5. US4 → US6 → US7 → US8–10. US8 thử xung đột cùng US9. US11 bắt đầu song song US2 sau khi có nguồn hợp lệ. US12 cần kết quả US11. US13 thử bằng mock từ S02 rồi xác minh với US12. US14 cần US4, US11–13 và quyền US1 để hoàn tất.

Ví dụ S02, Minh phát triển gửi ảnh, Thắng chuẩn bị trích xuất và truy xuất, hai bên dùng chung mẫu T004 rồi chạy T041. S05 hoàn tất tích hợp trước khi khóa. S06 chỉ sửa lỗi, đánh giá và bàn giao.
