# Kế hoạch 019 · VNMED24 V2
Đã duyệt ngày 28/12/2026 theo AGENTS.md.

## Summary
Tách V2 thành sản phẩm cài độc lập, chuyển phần nghiên cứu Antigravity sang vùng riêng có kiểm kê, hoàn tất 14 thao tác và luồng web. Đồng bộ nhánh sản phẩm đã rà soát lên GitHub qua PR. Không đẩy Lab lên repo công khai.

## Technical Context
Python, FastAPI, SQLAlchemy Core, Alembic, PostgreSQL và pgvector, React và TypeScript, Pytest, Playwright, Docker Compose, worker Windows, Graphify. Dùng CSDL thử cô lập và dữ liệu giả. Xem research.md, data-model.md, contracts/oms.md và quickstart.md.

## Constitution Check
Constitution hiện là mẫu trống. AGENTS.md ở cả hai worktree yêu cầu duyệt trước mọi thay đổi code và test. Chỉ tạo tài liệu ở bước hiện tại. Sau duyệt dùng speckit-implement. Dừng phần liên quan khi phát sinh thay đổi nghiệp vụ đáng kể.

## Project Structure
### Documentation (this feature)
specs/019-v2-integration chứa đặc tả, kế hoạch, hợp đồng, mô hình, kiểm thử và công việc. Chuyển tài liệu đã duyệt vào nhánh sản phẩm.

### Source Code (repository root)
- Kiểm kê hai worktree, giữ nguyên bản gốc chưa commit. Tạo nhánh feature/v2-integration từ main đã đối chiếu. Chuyển có chọn lọc V2, kiểm tra lịch sử, loại bí mật và dữ liệu riêng.
- Tách nghiên cứu từ ShipPhamacy sang VNMED24-Antigravity-Lab. ShipPhamacy-v2 là sản phẩm. Tạo bản đối soát trước khi chuyển hoạt động. Không thay đổi dữ liệu gốc, không xóa worktree và không publish Lab.
- Đóng gói mã worker tối thiểu trong worker/, cấu hình token riêng, đường dẫn model và PDF ngoài Git. Tách cả dịch vụ 8046. Giữ API nội bộ và chế độ chạy giả lập.
- Bổ sung migration, repository, service giao dịch, hai router và màn hình theo vai trò. Kiểm thử theo từng luồng.
- Tách phần dùng chung của giao diện Lab. Đo tải thật 8045 và rà soát năm nhóm. Tự động cập nhật Graphify cục bộ khi thay đổi code và kiểm tra CI trên mã sản phẩm. Giữ đồ thị ngữ nghĩa riêng và không tự gửi tài liệu ra dịch vụ ngoài.
- Kiểm tra diff và tệp chưa theo dõi, dependency, quyền phân phối, clone sạch, đẩy nhánh và mở PR. Xác minh remote và CI. Không tự merge main.

## Complexity Tracking
- Rủi ro thất lạc thay đổi chưa commit và phụ thuộc ẩn. Đối soát file, kiểm tra chạy độc lập, giữ nguyên bản nguồn để quay lại.
- Sai giá, xuất hai lần hoặc hoàn sai. Dùng transaction, khóa, revision và test cạnh tranh. Không thử trên dữ liệu thật.
- Trễ worker. Đo trước khi thay đổi cách chạy mô hình. Cơ chế đồ thị phải tránh tự kích hoạt khi ghi đầu ra và giữ bản tốt gần nhất nếu thất bại.
