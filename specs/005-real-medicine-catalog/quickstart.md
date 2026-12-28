# Danh mục thuốc DAV trên Supabase

Mở http://127.0.0.1:3001/medicines. Web gọi API qua proxy cùng origin. Trang chi tiết có đường dẫn /medicines/{id}. Sử dụng cấu hình kết nối và chứng chỉ trong [hướng dẫn Supabase](../../docs/supabase.md).

## Khởi động localhost

Chạy từ thư mục gốc bằng PowerShell. Không cần nạp lại dữ liệu khi khởi động.

```powershell
$cloud = @('--env-file','.env.supabase','-f','compose.supabase.yaml')
docker compose @cloud up -d --build api web
Invoke-RestMethod http://127.0.0.1:8001/api/v1/medicines/stats
```

GET /api/v1/medicines hỗ trợ q, ingredient, form, country, classification (OTC hoặc UNKNOWN), page từ 1, limit từ 1 đến 100 (mặc định 20). Kết quả gồm items, total, page, limit. GET /api/v1/medicines/{id} bổ sung packages với đơn vị, giá kê khai và nguồn. ID ngoài danh mục trả 404, lỗi DB trả 503.

## Quản trị dữ liệu

Chỉ dùng trên schema vnmed24 đã khởi tạo. Kiểm tra dự án, dung lượng và sao lưu trước khi nâng cấp. Đặt đúng hai CSV trong dataset/data_bo_yte/data theo FILES ở backend/app/dav.py. Lệnh migration chạy độc lập, không seed. Bỏ qua bước migration nếu đã ở 0004.

```powershell
docker compose @cloud run --rm --build catalog alembic upgrade 0004_dav_catalog
docker compose @cloud run --rm --build catalog
```

Lệnh thứ hai tiếp tục đợt lỗi theo kích thước ban đầu. Lần chạy đầu có thể thêm python -m app.import_dav /dav --batch-size 500 sau tên service catalog. Dữ liệu đã công bố chỉ được kiểm đếm lại. Phiên bản này khóa theo checksum của bộ DAV tháng 12/2026. Không tự thay thế bằng tệp mới.

```sql
SELECT stage, count(*) AS batches, sum(row_count) AS rows,
       count(*) FILTER (WHERE error IS NOT NULL) AS failures
FROM vnmed24.import_batches GROUP BY stage;
SELECT stage,batch_no,error FROM vnmed24.import_batches WHERE error IS NOT NULL;
SELECT id,started_at,published_at,report->'rejected' FROM vnmed24.import_runs;
```

Mỗi payload gốc là mảng giá trị CSV theo thứ tự cột trong report.headers của phiên nhập, bắt đầu từ dòng dữ liệu số 1. Chỉ quản trị viên đọc bảng gốc. Nếu mất kết nối khi ghi, đợt chưa được commit sẽ chạy lại dù chưa có nhật ký lỗi. Vượt ngưỡng 450.000.000 byte thì kiểm tra dung lượng trước khi chạy lại. Nếu cần ngừng hiển thị khẩn cấp, quản trị viên đặt published_at về NULL cho đúng phiên và tạm dừng nhập. Không xóa thuốc đã liên kết OMS.

## Kiểm thử

Chạy tests/test_dav.py trên PostgreSQL vnmed24_test riêng đã chạy migration. Kiểm thử web trên bộ dữ liệu đã công bố bằng PowerShell trong frontend.

```powershell
$env:DAV_WEB='http://127.0.0.1:3001'
$env:BROWSER_CHANNEL='msedge'
node_modules/.bin/playwright.cmd test medicines.spec.ts
```
