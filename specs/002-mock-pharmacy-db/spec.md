# 002 · CSDL nhà thuốc giả lập

Đã được người dùng xác nhận duyệt [Plan B](../../docs/mock-pharmacy-db-proposal.md). Các mục 3–6 của đề xuất là phạm vi và tiêu chí nghiệm thu.

- US1 · Nhóm dữ liệu kiểm kê được hai nguồn DAV, truy nguyên SKU và lý do loại, phân biệt giá tham khảo với giá giả lập.
- US2 · Nhóm kho kiểm tra tồn theo lô, FEFO, giữ, trả giữ, xuất và nhập bổ sung không ghi lặp.
- US3 · Nhóm OMS tra được giao dịch giả lập từ đơn thuốc đến vận đơn, bao gồm ca hủy và thiếu hàng.

Chỉ thao tác trên PostgreSQL mock hoặc test riêng. Không động tới v2, Supabase, RAG, API, ảnh thật hay Git remote.
