# VNMED24 · Sử dụng PostgreSQL mock Plan B

[Đề xuất đã duyệt](mock-pharmacy-db-proposal.md) · [ERD và từ điển](../specs/002-mock-pharmacy-db/data-model.md) · [Báo cáo kiểm kê](../specs/002-mock-pharmacy-db/results.md)

## Kết nối

Trong DBeaver hoặc pgAdmin chọn PostgreSQL, host `127.0.0.1`, port `5434`, database `vnmed24_mock`, schema `public`, user `vnmed24`. Mật khẩu lấy từ `POSTGRES_PASSWORD` của file `.env` khi khởi tạo volume. Có thể đổi port bằng `MOCK_PORT`. Không chia sẻ file môi trường.

Từ thư mục gốc dự án, mở SQL trực tiếp bằng lệnh sau.

```powershell
docker compose -f compose.mock.yaml exec mock-db psql -U vnmed24 -d vnmed24_mock
```

```sql
SELECT sku_code, on_hand, reserved, available FROM mock_stock ORDER BY sku_code LIMIT 10;
SELECT status, count(*) FROM mock_orders GROUP BY status;
SELECT o.id, o.status, o.tracking_code, i.name, i.quantity, i.unit, i.unit_price,
       b.batch_number, r.quantity AS allocated, r.status AS allocation_status
FROM mock_orders o JOIN order_items i ON i.order_id=o.id
JOIN inventory_reservations r ON r.order_item_id=i.id
JOIN inventory_batches b ON b.id=r.batch_id
WHERE o.id=(SELECT min(id) FROM mock_orders WHERE status='SHIPPING');
SELECT report FROM import_runs;
```

Một dòng thuốc có thể lấy từ nhiều lô. Khi tổng hợp tiền dùng `order_items` trước khi nối với bảng phân bổ.

## Khởi tạo và chạy lại

Cần Docker Compose, `DB_TARGET=local` hoặc không đặt biến này, `POSTGRES_PASSWORD` trong `.env` và hai tệp CSV gốc trong `dataset/data_bo_yte/data/` theo [danh sách và checksum](../backend/app/dav.py). Chỉ mount dữ liệu nguồn ở chế độ đọc. Các lệnh sau chạy từ thư mục gốc.

```powershell
docker compose -f compose.mock.yaml build cli
docker compose -f compose.mock.yaml run --rm --no-deps cli validate
docker compose -f compose.mock.yaml run --rm cli seed --profile demo --seed 42 --as-of 2026-12-24
docker compose -f compose.mock.yaml run --rm cli stats
docker compose -f compose.mock.yaml run --rm cli verify
```

Lệnh `seed` tự chạy migration riêng và nhập danh mục trước khi tạo kho. Dùng `import-dav` thay `seed` nếu chỉ cần danh mục. Chỉ chạy `verify` sau seed. Nếu checksum sai, đối chiếu lại hai tệp trước khi chạy tiếp. Không dùng `alembic upgrade head` của dự án chính với DB mock.

Chạy lại cùng profile, ngày, seed và dữ liệu sẽ kiểm tra DB hiện có, trả `created: false`. Thay cấu hình bị từ chối khi đã có kho. Dùng dịch vụ test tạm cho profile khác. Volume demo `vnmed24_mock_postgres` lưu lâu dài. Dừng và mở lại bằng `docker compose -f compose.mock.yaml stop mock-db` và `docker compose -f compose.mock.yaml up -d mock-db`. Không dùng tùy chọn xóa volume.

## Bổ sung hàng

Ví dụ sau thay đổi tồn của SKU đang hết hàng trong bản demo ban đầu. Chỉ dùng khi cần nhập thêm. Thay mã yêu cầu cho mỗi giao dịch mới.

```powershell
docker compose -f compose.mock.yaml run --rm cli restock --sku SKU-001bbf4959eeca70105c --quantity 500 --request-id RESTOCK-001
```

Cùng mã và nội dung sẽ trả `replay: true`. Dùng lại mã với SKU hoặc số lượng khác bị từ chối. Bổ sung hàng không tự gửi lại báo giá. Khi có RESTOCK, kiểm kê phản ánh tồn thực tế thay vì ép về tỷ lệ ban đầu.

## Kiểm thử biệt lập

Dịch vụ `mock-test` dùng tmpfs. Dừng dịch vụ này sẽ bỏ dữ liệu test. Mỗi profile nên dùng tên project riêng với `-p` để cách ly vùng tạm. Không chạy đồng thời kiểm thử tranh chấp với người khác trên cùng DB test.

```powershell
docker compose -f compose.mock.yaml run --rm check seed --profile demo
docker compose -f compose.mock.yaml run --rm --entrypoint python check -m pytest -q -p no:cacheprovider /tests/test_mock_db.py
docker compose -f compose.mock.yaml stop mock-test
docker compose -f compose.mock.yaml -p vnmed24-mock-small run --rm check seed --profile small
docker compose -f compose.mock.yaml -p vnmed24-mock-small stop mock-test
docker compose -f compose.mock.yaml -p vnmed24-mock-full run --rm check seed --profile full
docker compose -f compose.mock.yaml -p vnmed24-mock-full stop mock-test
```

Bản mock dùng nền v1, không phục vụ API và không phải đích nạp dữ liệu RAG hoặc v2.
