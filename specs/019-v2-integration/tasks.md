# 019 · Công việc đã duyệt ngày 28/12
Đường dẫn sản phẩm tương đối với ShipPhamacy-v2, Lab tương đối với VNMED24-Antigravity-Lab.

## Phase 1 · Chuẩn bị
- [X] T001 Kiểm kê git, quyền GitHub, tài liệu và quyết định trong specs/019-v2-integration/spec.md.
- [X] T002 Tạo nhánh riêng, bảo vệ tài nguyên riêng trong .gitignore và backend/.dockerignore.

## Phase 2 · Nền tảng
- [X] T003 Đối soát tệp Lab và bản gốc bằng manifest riêng, tách tài nguyên dùng trong worker/.

## Phase 3 · US1
- [X] T004 [US1] Đóng gói worker/ và cấu hình scripts/start-worker.ps1, scripts/start-summary.ps1, compose.p3.yaml.
- [X] T005 [US1] Thử chạy độc lập và hướng dẫn cấu hình docs/worker.md.

## Phase 4 · US2
- [X] T006 [P] [US2] Tạo ma trận hồi quy và cạnh tranh tests/test_orders.py.
- [X] T007 [US2] Migration backend/migrations/versions/0008_orders.py và kiểm chứng dữ liệu.
- [X] T008 [US2] Xử lý trạng thái, xác nhận, tồn và hoàn trong backend/app/services/orders.py.
- [X] T009 [US2] Kết nối 14 thao tác backend/app/api/v1/orders.py và pharmacist.py, phân quyền, kiểm thử.

## Phase 5 · US3
- [X] T010 [US3] Nối frontend/src/Review.tsx và Orders.tsx, giao diện ba vai trò, kiểm thử frontend/e2e/orders.spec.ts.

## Phase 6 · US4
- [X] T011 [P] [US4] Gỡ vòng import Lab frontend/src/Photo.tsx và DemoChat.tsx, build và thử giao diện.
- [X] T012 [US4] Đo tải thật scripts/worker_load.py và viết docs/worker-load.md.

## Phase 7 · US5
- [X] T013 [P] [US5] Đánh giá 5 nhóm trong docs/cohesion.md.
- [X] T014 [US5] Tự động làm mới đồ thị bằng scripts/graph.py và .github/workflows/ci.yml. Kiểm tra xóa, đổi tên, tạo và sửa.

## Phase 8 · Bàn giao
- [ ] T015 Kiểm thử hồi quy, kiểm tra diff, lịch sử, clone sạch, cập nhật README.md.
- [ ] T016 Đẩy nhánh sản phẩm, mở PR và đối chiếu SHA, CI theo specs/019-v2-integration/quickstart.md.

## Dependencies & Execution Order
T001–003 trước khi sửa. US1 và US2 dùng tài nguyên riêng. US3 theo hợp đồng US2. US4 đo sau US1. US5 có thể rà soát độc lập. Bàn giao sau tích hợp.
