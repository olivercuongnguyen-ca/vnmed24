# P1

- [x] T001 Xác minh môi trường Docker riêng và bản V2 hiện hành.
- [x] T002 Bổ sung kiểm thử 1024, chiều sai, tìm kiếm và chỉ mục trong tests/test_v2_architecture.py.
- [x] T003 Thêm migration 0003 và cập nhật backend/app/repositories/knowledge_repo.py.
- [x] T004 Kiểm tra nâng, hạ, chặn chuyển đổi khi có vector và chạy bộ kiểm thử.
- [x] T005 Cập nhật và kiểm tra DB, web, API localhost.

## Kết quả trên bản local P1

- 28 kiểm thử đạt. Một cảnh báo Starlette về cách truyền cookie trong kiểm thử phiên đăng nhập.
- DB thử giữ nội dung và HNSW khi hạ rồi nâng. Chặn đổi chiều khi còn vector ở cả hai chiều.
- Web 3010 trả HTTP 200, API 8010 kết nối DB và vùng lưu ảnh. Alembic ở 0003_embedding_1024.
- Dùng vector tổng hợp cho kiểm thử. Chưa nạp tài liệu hoặc chạy BGE-M3 thật.
