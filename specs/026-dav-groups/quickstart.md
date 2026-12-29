# Tra cứu DAV theo SĐK ở máy thử nghiệm

Địa chỉ [danh mục](http://127.0.0.1:13026/medicines) và [thống kê](http://127.0.0.1:18026/api/v1/medicines/stats). API chỉ bật nhóm khi DAV_GROUPS=1 và tên database là dav_groups_test. Dự án Docker riêng vnmed24-dav-groups không công khai cổng PostgreSQL.

## Khởi chạy từ gốc dự án trên máy mới

Cần Docker, POSTGRES_PASSWORD trong .env và hai tệp CSV đã ghim ở ../dataset/data_bo_yte/data (đổi bằng DAV_DIR). Init tạo lại 11 CSV trong thư mục tạm và so SHA-256 với bản đợt 1. Không chỉnh danh sách checksum để bỏ qua lỗi. Không chạy hai web server trên cùng cổng.

```powershell
docker compose -f compose.dav-groups.yaml up -d --build
```

Phiên nghiệm thu sử dụng image Python có sẵn làm môi trường chạy, gắn mã backend hiện tại chỉ đọc. Web chạy Vite trực tiếp. Lệnh tương đương khi đã có image và node_modules:

```powershell
$env:DAV_API_IMAGE='vnmed24-review28-api:latest'
docker compose -f compose.dav-groups.yaml up -d --no-build api
$env:VITE_API_PROXY='http://127.0.0.1:18026'
npm.cmd --prefix frontend run dev -- --port 13026 --strictPort
```

## Kiểm thử lại

Trong terminal khác, từ gốc dự án. Nếu dùng image có sẵn, đặt DAV_API_IMAGE như trên trước khi chạy kiểm tra DB.

```powershell
python -B -m unittest discover -s tests -p test_clean_dav.py
Get-Content -Raw tests/check_dav_groups.py | docker compose -f compose.dav-groups.yaml run --rm -T init sh -ec 'PYTHONPATH=/srv python /scripts/clean_dav.py /dav --out /tmp/verify && python -'
Set-Location frontend
npm.cmd run build
$env:DAV_GROUPS_WEB='http://127.0.0.1:13026'
$env:BROWSER_CHANNEL='msedge'
node node_modules/@playwright/test/cli.js test dav-groups.spec.ts --workers=1 --output=test-results/dav26
```

Dừng Vite bằng Ctrl+C nếu chạy riêng. Từ gốc dự án dùng `docker compose -f compose.dav-groups.yaml down` để dừng cụm thử nghiệm, giữ volume. Không cần hoàn tác dữ liệu trên các DB khác.
