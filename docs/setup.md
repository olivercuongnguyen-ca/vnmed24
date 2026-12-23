# Khởi động VNMED24

Bước nền tảng gồm web React, FastAPI, migration PostgreSQL và dữ liệu tổng hợp. Trang đầu cho phép xem thông tin kết nối thật và chuyển giữa hai bản giới thiệu quy trình. Đăng nhập, gửi ảnh, suy luận VLM, RAG và đặt hàng thuộc các bước sau.

## Docker Compose

Cần Docker Desktop chạy Linux containers. Từ thư mục gốc, tạo cấu hình cục bộ một lần bằng PowerShell. Nếu đã có .env, giữ nguyên mật khẩu của volume hiện tại.

```powershell
if (!(Test-Path .env)) {
    $password = python -c "import secrets; print(secrets.token_urlsafe(32))"
    if (!$password) { throw "Không tạo được mật khẩu" }
    [IO.File]::WriteAllText("$pwd/.env", "POSTGRES_PASSWORD=$password")
}
docker compose config --quiet
docker compose up --build -d
docker compose ps -a
```

Có thể tự tạo .env theo [.env.example](../.env.example) với mật khẩu ngẫu nhiên nếu máy không có Python. Chỉ API và web được công bố qua loopback. Nếu cổng đang dùng, đặt WEB_PORT và API_PORT lần lượt là 3001 và 8001 trong .env rồi chạy lại.

- [Web](http://127.0.0.1:3000) hiển thị trạng thái, thời gian kiểm tra và số bản ghi mẫu.
- [OpenAPI](http://127.0.0.1:8000/docs) và [kiểm tra kết nối](http://127.0.0.1:8000/api/v1/health) trả về trạng thái cơ sở dữ liệu và khả năng tạo tệp tạm trong vùng ảnh. HTTP 503 khi không sẵn sàng.
- Dịch vụ init chạy Alembic rồi nạp mẫu. Trạng thái Exited (0) của init là bình thường. Xem lỗi bằng `docker compose logs init api web`.
- Dừng bằng `docker compose down`. Giữ volume và mật khẩu để dùng lại. Không dùng tùy chọn xóa volume nếu cần giữ dữ liệu.

## Vị trí lưu trữ

| Vị trí | Công dụng |
|---|---|
| Volume postgres | PostgreSQL 16, 13 bảng nghiệp vụ và bảng phiên bản Alembic |
| Volume images | Ảnh riêng ở /storage/prescriptions trong API. Chưa có đường dẫn phục vụ ảnh công khai. |
| storage/prescriptions/ | Vị trí tương đương khi chạy ngoài Docker, không đồng bộ với volume |
| fixtures/accounts.json | 2 khách và 1 dược sĩ giả lập, chưa cấp thông tin đăng nhập |
| knowledge/raw/ | Tài liệu nguồn cục bộ, Git bỏ qua |
| knowledge/processed/ | Kết quả xử lý trung gian, Git bỏ qua |
| knowledge/metadata/demo.json | Bộ nạp mẫu có 10 mã và 2 mục mỗi mã. Nội dung chỉ là văn bản thử nghiệm. |
| knowledge_documents, knowledge_chunks | Phiên bản nguồn, trạng thái duyệt và đoạn theo chủ đề. Dữ liệu mẫu chưa được duyệt. |

Không đưa dữ liệu bệnh nhân thật hoặc khóa dịch vụ vào repo. Chỉ thư mục metadata cần thiết cho việc nạp mẫu. Khi thay nội dung mẫu, tăng version để tạo tài liệu mới. Chạy lại cùng phiên bản không ghi đè nội dung hay tạo bản sao. Lệnh nạp lại là `docker compose exec api python -m app.seed_demo`.

## Kiểm thử

```powershell
docker compose --profile test run --rm --build tests
Set-Location frontend
npm.cmd ci
npm.cmd run build
npx.cmd playwright install chromium
npx.cmd playwright test
```

Bộ thử backend dùng test-db riêng ở bộ nhớ tạm. Playwright yêu cầu web đang chạy. Có thể dùng Edge đã cài trên Windows bằng cách đặt `$env:BROWSER_CHANNEL="msedge"` thay cho tải Chromium. Nếu đổi cổng web, đặt `$env:WEB_URL="http://127.0.0.1:3001"`.

## Chạy trực tiếp khi chưa có image

Cần PostgreSQL cục bộ với tài khoản vnmed24, hai database riêng vnmed24 và vnmed24_test cùng mật khẩu khớp .env. Dữ liệu này độc lập với Docker. Ví dụ sau dùng cổng 55432 cho cụm thử của dự án. Trên máy đã khởi tạo, cụm PostgreSQL 18 nằm trong .local/pg. Nếu máy vừa khởi động lại, từ thư mục gốc kiểm tra và bật cụm riêng bằng PowerShell. Không áp dụng lệnh này cho thư mục dữ liệu của dịch vụ PostgreSQL hệ thống.

```powershell
$pg = "C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe"
& $pg -D "$pwd/.local/pg" status
if ($LASTEXITCODE -eq 3) {
    & $pg -D "$pwd/.local/pg" -l "$pwd/.local/postgres.log" -o "-p 55432 -h 127.0.0.1" -w start
}
```

Trên máy mới, cần chuẩn bị PostgreSQL như mô tả ở trên hoặc dùng Docker Compose. Khi .venv đã có sẵn, bỏ qua lệnh tạo môi trường. Không dùng chung cổng web và API với Compose đang chạy.

```powershell
if (!(Test-Path .venv)) { uv venv --python 3.11 .venv }
uv pip install -r backend/requirements.txt
$env:VNMED_ROOT="$pwd"
$env:IMAGE_DIR="$pwd/storage/prescriptions"
$env:POSTGRES_HOST="127.0.0.1"
$env:POSTGRES_PORT="55432"
$env:POSTGRES_PASSWORD=((Get-Content .env | Where-Object { $_ -like 'POSTGRES_PASSWORD=*' }) -split '=',2)[1]
$env:PYTHONPATH="$pwd/backend"
$py="$pwd/.venv/Scripts/python.exe"
Set-Location backend
$env:POSTGRES_DB="vnmed24_test"
& $py -m alembic upgrade head
& $py -m pytest ../tests -q
$env:POSTGRES_DB="vnmed24"
& $py -m alembic upgrade head
& $py -m app.seed_demo
& $py -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Mở PowerShell thứ hai tại thư mục gốc, chạy `Set-Location frontend`, `npm.cmd ci` rồi `npx.cmd vite --host 127.0.0.1 --port 3000 --strictPort`. Trình duyệt gọi API qua proxy cùng nguồn.
