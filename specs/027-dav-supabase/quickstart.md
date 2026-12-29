# Chạy mô phỏng DAV trên PostgreSQL local

Từ gốc dự án cần Docker Compose, POSTGRES_PASSWORD của môi trường local trong .env, hai CSV đã ghim trong ../dataset/data_bo_yte/data và Node nếu chạy Vite. Không dùng .env.supabase. Chỉ sử dụng PostgreSQL riêng dav_supabase_test.

## Khởi chạy

```powershell
$env:DAV_SIM_PASSWORD=[guid]::NewGuid().ToString('N')
docker compose -f compose.dav-sim.yaml up -d --build
```

Giữ cùng biến DAV_SIM_PASSWORD cho phiên Compose. Nếu đổi mật khẩu, chạy lại toàn bộ init và api cùng nhau. Không dùng mật khẩu thật. Init nạp dữ liệu lần đầu, các lần sau đối chiếu lại trước khi tạo lại dữ liệu phụ trong giao dịch.

Phiên kiểm thử dùng image Python có sẵn với mã backend hiện tại gắn chỉ đọc. Đây là cách thay thế lệnh khởi chạy trên khi đã có image và frontend/node_modules.

```powershell
$env:DAV_API_IMAGE='vnmed24-review28-api:latest'
$env:DAV_SIM_PASSWORD=[guid]::NewGuid().ToString('N')
docker compose -f compose.dav-sim.yaml up -d --no-build api
$env:VITE_API_PROXY='http://127.0.0.1:18027'
npm.cmd --prefix frontend run dev -- --port 13027 --strictPort
```

Mở [danh mục](http://127.0.0.1:13027/medicines). Chỉ kiểm thử phân hệ DAV. Các bảng đơn hàng, kho, RAG và tài khoản nghiệp vụ không thuộc mô hình này.

## Kiểm tra

Từ gốc dự án trong terminal khác, dùng cùng tên image nếu áp dụng cách thứ hai. Biến mật khẩu dưới đây chỉ để Compose phân tích cấu hình khi chạy kiểm tra quản trị độc lập. Lệnh kiểm tra không thay mật khẩu dịch vụ.

```powershell
$env:DAV_SIM_PASSWORD=[guid]::NewGuid().ToString('N')
Get-Content -Raw tests/check_dav_sim.py | docker exec -i vnmed24-dav-sim-api-1 python -
Get-Content -Raw tests/check_dav_sim.py | docker exec -i -e DAV_GROUPS=0 vnmed24-dav-sim-api-1 python -
Get-Content -Raw tests/check_dav_sim.py | docker compose -f compose.dav-sim.yaml run --rm --no-deps -T init sh -ec 'PYTHONPATH=/srv python /scripts/clean_dav.py /dav --out /tmp/check && python -'
Set-Location frontend
$env:DAV_GROUPS_WEB='http://127.0.0.1:13027'
$env:BROWSER_CHANNEL='msedge'
node node_modules/@playwright/test/cli.js test dav-groups.spec.ts --workers=1 --output=test-results/dav27
```

Thử tắt nhóm chỉ áp dụng cho tiến trình kiểm thử. Dừng Vite bằng Ctrl+C nếu chạy riêng. Tại gốc dự án, dùng terminal khởi chạy để dừng bằng `docker compose -f compose.dav-sim.yaml down`. Volume giữ nguyên. Không chuyển cấu hình này thành kết nối Supabase thật.
