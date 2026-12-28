# VNMED24

VNMED24 là hệ thống quản lý đơn thuốc (OMS) cho nhà thuốc. Khách hàng có thể tải lên ảnh hoặc PDF đơn thuốc để AI trích xuất bản nháp, dược sĩ đối chiếu và định giá, theo dõi giao hàng, xử lý hoàn hàng và hỏi đáp thông tin thuốc dựa trên *Dược Thư Quốc Gia Việt Nam*.

Môi trường phát triển sử dụng dữ liệu giả lập và giao hàng mô phỏng.

## Tính năng và vai trò chính

- **Khách hàng (`BUYER`):** tải đơn thuốc (JPEG, PNG, WEBP, PDF), xem bản nháp, xác nhận hoặc hủy đơn, theo dõi giao hàng và gửi yêu cầu hoàn hàng.
- **Dược sĩ (`PHARMACIST`):** kiểm tra tài liệu gốc, chỉnh sửa dòng thuốc, chọn nguồn cung nội bộ hoặc đại lý đối tác, định giá (áp trần +30% cho thuốc ngoài danh mục niêm yết), duyệt xuất kho, từ chối đơn và duyệt hoàn hàng.
- **Giao hàng (`SHIPPER`):** cập nhật trạng thái vận chuyển (`SHIPPING`, `DELIVERED`).
- **Hỏi đáp thuốc (RAG):** tra cứu thông tin chung từ kho *Dược Thư Quốc Gia Việt Nam* đã duyệt, kèm trích dẫn nguồn; từ chối kê đơn hoặc đổi liều và hướng dẫn gặp dược sĩ khi cần.

## Cấu trúc dự án

```text
├── backend/    # FastAPI, SQLAlchemy Core, Alembic, pgvector, services/ai/
├── frontend/   # React 19, Vite, TypeScript
├── fixtures/   # Tài khoản mẫu (accounts.json)
├── tests/      # Bộ kiểm thử backend (pytest)
└── docs/       # Hướng dẫn cài đặt, database, Supabase và chi phí
```

## Hướng dẫn khởi động nhanh (Docker Local)

Yêu cầu Docker Desktop (Linux containers). Tại thư mục gốc của repo:

1. **Tạo file `.env`** từ [`.env.example`](.env.example) và điền `POSTGRES_PASSWORD` (hoặc tạo ngẫu nhiên bằng Python). Nếu đã có `.env`, giữ nguyên để khớp với volume database hiện tại.
2. **Khởi chạy hệ thống** (PostgreSQL `pgvector/pgvector:pg16`, migrate + seed mẫu, API và Web):

```powershell
docker compose up --build -d
```

3. **Truy cập dịch vụ:**
   - Web: `http://127.0.0.1:3000`
   - OpenAPI (Swagger): `http://127.0.0.1:8000/docs`
   - Health check: `http://127.0.0.1:8000/api/v1/health`
4. **Dừng hệ thống:**

```powershell
docker compose down
```

### Tài khoản mẫu

Sau khi khởi chạy, dữ liệu mẫu được nạp sẵn (idempotent) gồm:

- `buyer_a`, `buyer_b` (`BUYER`)
- `pharmacist` (`PHARMACIST`)
- `shipper` (`SHIPPER`)

Trang Giao dịch dùng tài khoản mô phỏng trên máy cục bộ. Khách gửi tệp hoặc gửi nháp có phiên bản. Dược sĩ phải kiểm tra bản gốc, chọn đúng nguồn và số lượng trước khi gửi giá. Khách xác nhận lại nếu báo giá đổi. Chỉ dược sĩ xuất hàng và duyệt hoàn. Chỉ shipper chuyển sang đang giao và đã giao. Hủy trước khi đang giao được bù tồn nếu đã xuất. Hệ thống không xử lý thanh toán hay vận chuyển thật.

## Chạy kiểm thử

```powershell
docker compose --profile test run --rm --build tests
```

## Phát triển AI và Database dùng chung

- **AI** · Compose mặc định dùng dữ liệu mô phỏng cho tệp gửi thẳng trong Giao dịch. Đọc ảnh thành bản nháp cần [worker cục bộ](docs/worker.md). Tra cứu chỉ đọc nguồn đã duyệt, BGE-M3 1024 chiều, có dự phòng từ khóa. Đăng nhập theo tên chỉ dùng nội bộ.
- **Supabase staging:** cấu hình dùng chung nằm trong [`compose.supabase.yaml`](compose.supabase.yaml). Xem hướng dẫn kết nối tại [docs/supabase.md](docs/supabase.md). Không đưa mật khẩu, `.env` hoặc thư mục `.local/` vào Git.

## Tài liệu liên quan

- [Hướng dẫn cài đặt chi tiết](docs/setup.md)
- [Xem, migrate và chia sẻ PostgreSQL local](docs/database.md)
- [Kết nối Supabase Free staging](docs/supabase.md)
- [Dự toán chi phí 6 tuần](docs/costs.md)
- [Đặc tả MVP v1 (tham khảo lịch sử)](specs/001-prescription-oms/spec.md)
- [Rà soát kiến trúc và Graphify](docs/cohesion.md)
- [Đo tải worker](docs/worker-load.md)
- [Quy trình giao dịch](specs/019-v2-integration/contracts/oms.md)
