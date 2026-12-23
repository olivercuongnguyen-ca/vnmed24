# VNMED24 · Xem, chia sẻ và cập nhật PostgreSQL

Để nhóm cùng xem một DB qua mạng, dùng [Supabase staging](supabase.md). Các lệnh dưới đây dành cho DB local.

Áp dụng cho PostgreSQL 16 và migration `0001_foundation`. Các lệnh dùng PowerShell và Docker Desktop ở chế độ Linux containers. Mỗi người dùng một database riêng. Thay đổi trên máy A không tự xuất hiện trên máy B.

| Bạn muốn làm gì? | Bắt đầu ở đâu? |
|---|---|
| Nhận ZIP và muốn mở DB ngay, chưa có repo | Mục 1 |
| Xem DB của ứng dụng đang chạy | Mục 2 |
| Xem sơ đồ bảng bằng DBeaver hoặc pgAdmin | Mục 3 |
| Theo dõi luồng dữ liệu từ ảnh đến giao hàng | Mục 4 |
| Phát triển cùng nhóm, thêm cột, sửa luồng | Mục 5 |
| Gửi trạng thái dữ liệu cụ thể để tái hiện lỗi | Mục 6 |

## 1. Mở bản demo từ ZIP trên máy thành viên

Giải nén ZIP, mở PowerShell tại thư mục chứa `vnmed24-demo.dump`. Bản này được tạo từ migration và dữ liệu giả lập của dự án trong một DB trống. File không chứa mã nguồn, mật khẩu kết nối hay ảnh đơn thuốc. Chỉ khôi phục file từ nguồn nhóm tin cậy.

**Bước A.** Kiểm tra file. Mã SHA-256 của bản đi kèm phải khớp giá trị sau.

```powershell
(Get-FileHash .\vnmed24-demo.dump -Algorithm SHA256).Hash
# E33A471A39C1430016BB374B454DBCED3E852D1CB041D6632C6BC5A02D3D0140
```

**Bước B.** Tạo một container mới. Lệnh hỏi mật khẩu cục bộ do người nhận tự chọn. Lưu mật khẩu trong trình quản lý mật khẩu của bạn để kết nối sau này. Chỉ chạy bước này lần đầu, trên máy chưa có container cùng tên và cổng 55433 còn trống.

```powershell
$pass = Read-Host "Mật khẩu mới cho DB demo" -AsSecureString
$env:POSTGRES_PASSWORD = [System.Net.NetworkCredential]::new("",$pass).Password
try {
    docker run -d --name vnmed24-demo -p 127.0.0.1:55433:5432 -e POSTGRES_PASSWORD -e POSTGRES_USER=vnmed24 -e POSTGRES_DB=vnmed24 -v vnmed24_demo_data:/var/lib/postgresql/data postgres:16-alpine
} finally {
    Remove-Item Env:POSTGRES_PASSWORD -ErrorAction SilentlyContinue
}
docker exec vnmed24-demo pg_isready -h 127.0.0.1 -U vnmed24 -d vnmed24
```

Nếu chưa thấy `accepting connections`, đợi vài giây rồi chạy lại riêng lệnh pg_isready. Nếu Docker báo trùng tên hoặc cổng, kiểm tra `docker ps -a`. Khi DB ứng dụng đã dùng cổng 55433, chọn 55434 ở vế trái và đổi cổng trong công cụ xem DB tương ứng.

**Bước C.** Nhập bản mẫu **một lần vào DB trống**. Nếu đã có bảng thì dừng và chọn DB mới. Không xóa DB của bạn để nhập lại.

```powershell
docker cp .\vnmed24-demo.dump vnmed24-demo:/tmp/demo.dump
docker exec vnmed24-demo pg_restore -U vnmed24 -d vnmed24 --no-owner --no-acl --single-transaction --exit-on-error /tmp/demo.dump
if ($LASTEXITCODE -ne 0) { throw "Khôi phục chưa thành công" }
docker exec -it vnmed24-demo psql -U vnmed24 -d vnmed24
```

Chạy truy vấn kiểm tra ở mục 4 hoặc mở DBeaver theo mục 3. Tắt bằng `docker stop vnmed24-demo`, mở lại bằng `docker start vnmed24-demo`. Không cần nhập lại dữ liệu mỗi lần chạy.

Bản này độc lập với ứng dụng Docker Compose. Muốn kiểm thử API trên bản độc lập, dùng backend chạy trên máy theo docs/setup.md, đặt POSTGRES_HOST=127.0.0.1, POSTGRES_PORT=55433, POSTGRES_DB=vnmed24 và dùng mật khẩu của bản demo. Không chạy các bước test hay seed của hướng dẫn đó trên bản vừa nhận. Frontend gọi API, không đưa mật khẩu PostgreSQL vào mã React.

## 2. Xem DB ứng dụng đang chạy

Trong thư mục gốc có compose.yaml, mở PowerShell. Nếu chưa có mã nền tảng, lấy nhánh chứa compose.yaml từ nhóm hoặc dùng mục 1.

```powershell
docker compose ps
docker compose exec -T api alembic current
docker compose exec -it db psql -U vnmed24 -d vnmed24
```

Trong cửa sổ psql, dùng từng lệnh sau. Gõ `\q` để về PowerShell.

```text
\conninfo
\dt
\d+ prescriptions
\d+ orders
\q
```

Xem nhanh số liệu tại [API health](http://127.0.0.1:8000/api/v1/health). Theo dõi log bằng `docker compose logs --tail 50 -f db api`. Nhấn Ctrl+C để dừng xem log. Log không hiển thị mọi thay đổi bản ghi.

## 3. Kết nối DBeaver, pgAdmin hoặc công cụ SQL

Bản ZIP ở mục 1 đã mở cổng trên máy cá nhân. Với DB của ứng dụng, compose.yaml mặc định chỉ cho dịch vụ trong Docker truy cập qua `db:5432`. Nếu muốn mở bằng giao diện trên Windows, tạo file **.local/db-view.yaml** trong repo với nội dung dưới đây. Thư mục .local được Git bỏ qua. Chọn 55434 nếu đang chạy bản ZIP.

```yaml
services:
  db:
    ports:
      - "127.0.0.1:55433:5432"
```

Từ thư mục gốc, áp dụng cấu hình sau. Thao tác có thể tạo lại container DB và ngắt kết nối ngắn, giữ nguyên volume. Lưu công việc đang sửa trước khi chạy.

```powershell
docker compose -f compose.yaml -f .local/db-view.yaml up -d --wait
docker compose -f compose.yaml -f .local/db-view.yaml port db 5432
```

Dùng cả hai tham số -f khi muốn giữ cấu hình này. Muốn quay lại DB chỉ truy cập nội bộ, chạy `docker compose -f compose.yaml up -d --wait`. Không dùng `down -v` vì có thể mất dữ liệu.

| Trường | Giá trị trên Windows |
|---|---|
| Driver | PostgreSQL |
| Host | 127.0.0.1 |
| Port | 55433 hoặc cổng bạn chọn |
| Database | vnmed24 |
| Username | vnmed24 |
| Password | Bản ZIP dùng mật khẩu tự đặt. DB ứng dụng dùng POSTGRES_PASSWORD trong .env của máy đó. |
| Schema | public |

Trong DBeaver chọn New Database Connection → PostgreSQL → Test Connection → Finish. Mở Schemas → public → Tables, chọn bảng → View Data. Chọn các bảng cần xem rồi mở ER Diagram để xem khóa ngoại. Trong pgAdmin trên Windows, dùng Register → Server → Connection với cùng các giá trị.

Để chỉ quan sát, bật chế độ chỉ đọc trong công cụ. Tài khoản khởi tạo có quyền sửa dữ liệu. Không mở cổng ra mạng LAN/Internet hay gửi .env để thành viên khác đăng nhập vào máy bạn.

## 4. Đọc bảng và theo dõi luồng

| Luồng | Bảng cần xem |
|---|---|
| Tài khoản và vai trò | users |
| Gửi ảnh, AI đọc từng dòng, dược sĩ sửa | prescriptions → prescription_images → prescription_items và prescription_reviews |
| Báo giá | quotes → quote_items |
| Đặt và giao | orders → order_events |
| Tài liệu tra cứu | medicines → knowledge_documents → knowledge_chunks |
| Ngữ cảnh hội thoại | chat_sessions |

Chạy SQL trong psql hoặc SQL Editor của DBeaver.

```sql
SELECT version_num,
       (SELECT count(*) FROM users) AS accounts,
       (SELECT count(*) FROM medicines) AS products,
       (SELECT count(*) FROM knowledge_documents) AS documents,
       (SELECT count(*) FROM knowledge_chunks) AS chunks,
       (SELECT count(*) FROM orders) AS orders
FROM alembic_version;
```

Bản mẫu ban đầu trả `0001_foundation | 3 | 10 | 10 | 20 | 0`. Có 13 bảng ứng dụng và 1 bảng phiên bản Alembic. Tài liệu là dữ liệu giả lập chưa duyệt. Bảng đơn trống là đúng ở bước khởi tạo.

```sql
SELECT p.id AS request_id, p.state, q.id AS quote_id,
       q.state AS quote_state, o.id AS order_id, o.status
FROM prescriptions p
LEFT JOIN quotes q ON q.prescription_id = p.id
LEFT JOIN orders o ON o.quote_id = q.id
ORDER BY p.id DESC LIMIT 20;
```

Trong psql, gõ `\watch 3` ngay sau truy vấn để làm mới mỗi 3 giây. Ctrl+C dừng làm mới. Khi cần kiểm tra lịch sử, thay 1 bằng mã đơn cần xem.

```sql
SELECT created_at, actor_id, previous_status, next_status
FROM order_events WHERE order_id = 1 ORDER BY id;

SELECT m.code, m.name, d.version, d.approved_at, c.topic, c.body
FROM medicines m
JOIN knowledge_documents d ON d.medicine_id = m.id
JOIN knowledge_chunks c ON c.document_id = d.id
WHERE m.code = 'DEMO-1' ORDER BY c.topic;
```

## 5. Cùng phát triển và chỉnh luồng qua Git

**Cách làm hằng ngày** là mỗi người có DB cục bộ riêng và dùng Git để chia sẻ migration, mã xử lý và dữ liệu mẫu. Không chép trực tiếp thư mục volume hoặc liên tục ghi đè DB của nhau bằng dump.

1. Nhận bản mã có compose.yaml, backend/migrations và fixtures. Dùng docs/setup.md để tạo .env riêng. Chạy `docker compose up --build -d`. Dịch vụ init áp dụng migration và seed mẫu.
2. Tạo nhánh riêng, ví dụ `git switch -c feature/order-flow`. Kiểm tra `docker compose exec -T api alembic current` và `docker compose exec -T api alembic heads`.
3. Nếu chỉ đổi luồng, cập nhật đặc tả, API, quy tắc chuyển trạng thái và kiểm thử. Ví dụ khi đổi mốc hủy, kiểm tra M-08, M-09 và U08, U09. Sửa tay một đơn trong DBeaver chỉ ảnh hưởng dữ liệu trên máy đó.
4. Nếu phải đổi cấu trúc, thêm migration mới. Không sửa file 0001 đã chia sẻ. Chạy lệnh sau ở gốc repo để file được tạo trực tiếp trên máy, tránh mất khi container kết thúc.

```powershell
docker compose run --rm --no-deps -v "${PWD}/backend/migrations:/srv/migrations" api alembic revision -m "add order note"
```

5. Điền các hàm upgrade và downgrade trong file mới ở backend/migrations/versions. Dự án hiện dùng migration viết tay. Kiểm tra trên database test riêng trước khi áp dụng lên DB làm việc.

```powershell
docker compose --profile test run --rm --build tests
if ($LASTEXITCODE -ne 0) { throw "Kiểm thử chưa đạt" }
docker compose up --build -d --wait
docker compose exec -T api alembic current
docker compose exec -T api alembic heads
```

6. Nếu có nhiều head, cả nhóm thống nhất cách hợp nhất migration trước khi merge. Đưa migration, mã liên quan, test và dữ liệu giả lập cần thiết vào cùng pull request. Người nhận cập nhật nhánh rồi chạy lại `docker compose up --build -d --wait`. Đối chiếu current với head. Nếu đang dùng cấu hình DBeaver, thêm hai tham số -f như mục 3.

Tài khoản mẫu ở fixtures/accounts.json, tài liệu mẫu ở knowledge/metadata/demo.json. Seed chỉ thêm bản ghi còn thiếu. Thay đổi nội dung tài liệu cần phiên bản mới. Không đưa khóa API, file .env, ảnh hoặc dump chứa dữ liệu cá nhân vào Git.

## 6. Chuyển bản chụp DB để tái hiện một tình huống

Chỉ dùng khi cần cùng bộ dữ liệu cụ thể. Kiểm tra trước rằng **toàn bộ** DB chỉ chứa dữ liệu được phép chia sẻ. Lệnh sau xuất cả dữ liệu, bao gồm các bảng tài khoản và hội thoại nếu đã có. Dùng bản demo sạch ở mục 1 cho người mới.

**Máy gửi** chạy ở gốc repo. File có tên theo thời điểm và nằm trong thư mục được Git bỏ qua. Dùng docker compose cp để giữ nguyên dữ liệu nhị phân trên Windows PowerShell.

```powershell
New-Item -ItemType Directory -Force .local/share | Out-Null
$file = "vnmed24-$(Get-Date -Format yyyyMMdd-HHmmss).dump"
docker compose exec -T db pg_dump -U vnmed24 -d vnmed24 -Fc --no-owner --no-acl -f "/tmp/$file"
if ($LASTEXITCODE -ne 0) { throw "Lỗi xuất DB" }
docker compose cp "db:/tmp/$file" ".local/share/$file"
if ($LASTEXITCODE -ne 0) { throw "Lỗi sao chép" }
Get-FileHash ".local/share/$file" -Algorithm SHA256
docker compose exec -T db rm -- "/tmp/$file"
git rev-parse --short HEAD
docker compose exec -T api alembic current
```

Gửi file qua kênh riêng được nhóm cho phép, kèm SHA-256, phiên bản migration và commit tương ứng nếu mã đã commit. Dump chứa khóa tham chiếu tệp của đơn, không chứa ảnh trong volume, file nguồn thô hay mã xử lý.

**Máy nhận đã có Compose** đặt file vào .local/share và đổi tên file ví dụ bên dưới. Khôi phục vào database mới để so sánh. Nếu tên đã tồn tại, chọn tên khác và dùng nhất quán.

```powershell
$file = "vnmed24-20261223-150000.dump"
Get-FileHash ".local/share/$file" -Algorithm SHA256
# Đối chiếu mã trước khi tiếp tục.
docker compose exec -T db createdb -U vnmed24 vnmed24_review
if ($LASTEXITCODE -ne 0) { throw "Không tạo được DB mới, dừng nhập" }
docker compose cp ".local/share/$file" db:/tmp/review.dump
if ($LASTEXITCODE -ne 0) { throw "Lỗi sao chép" }
docker compose exec -T db pg_restore -U vnmed24 -d vnmed24_review --no-owner --no-acl --single-transaction --exit-on-error /tmp/review.dump
if ($LASTEXITCODE -ne 0) { throw "Khôi phục lỗi" }
docker compose exec -T db rm -- /tmp/review.dump
docker compose exec -it db psql -U vnmed24 -d vnmed24_review
```

Kiểm tra bằng truy vấn mục 4. Nếu dùng DBeaver, đổi Database sang vnmed24_review. Ứng dụng vẫn sử dụng vnmed24. Không chạy seed hoặc thử nghiệm trên bản chụp cần giữ nguyên.

## 7. Lỗi thường gặp

| Hiện tượng | Cách kiểm tra |
|---|---|
| Không tìm thấy compose.yaml | Kiểm tra thư mục hiện tại và nhánh đã nhận đủ mã nền tảng chưa. |
| Connection refused | Kiểm tra docker compose ps và cổng theo mục 3. Không dùng host db từ DBeaver trên Windows. |
| Sai mật khẩu | Xác minh đúng cổng, database và mật khẩu ban đầu. Đổi .env không tự đổi mật khẩu trong volume đã tạo. |
| relation already exists | Đang nhập vào DB có bảng. Tạo DB trống khác thay vì ghi đè. |
| Đồng đội không thấy thay đổi | Kiểm tra commit, migration và DB đang kết nối. Dữ liệu local không tự đồng bộ qua Git. |
| Cần môi trường test chung | Dùng một máy chủ staging riêng, tài khoản riêng theo quyền và mạng riêng. Giữ DB cá nhân độc lập khi thử migration. |
