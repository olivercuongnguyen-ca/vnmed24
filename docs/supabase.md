# VNMED24 · Kết nối Supabase Free cho nhóm

[Ngân sách 6 tuần](costs.md) · [Docker local](setup.md) · [Xem dữ liệu và migration](database.md)

Staging lưu danh mục DAV và dữ liệu đơn hàng giả lập. Xem [hướng dẫn danh mục](../specs/005-real-medicine-catalog/quickstart.md). Backend và web vẫn chạy trên máy mỗi thành viên. Chỉ PostgreSQL dùng chung qua Supabase. Chưa triển khai Supabase Auth, Storage, dịch vụ AI hoặc website công khai.

| Môi trường | Web | API | PostgreSQL |
|---|---|---|---|
| Local | http://127.0.0.1:3000 | http://127.0.0.1:8000 | Docker, database vnmed24, schema public |
| Staging | http://127.0.0.1:3001 | http://127.0.0.1:8001 | Supabase, database postgres, schema vnmed24 |

Hai cấu hình hoạt động độc lập. Mọi lệnh dưới đây chạy trong PowerShell ở gốc repo có compose.supabase.yaml. Máy cần Docker Desktop và Python 3 để tạo mật khẩu ngẫu nhiên. Không cần cài Supabase CLI. Dùng tài khoản nhóm có phân quyền, không gửi file .env hoặc mật khẩu qua chat.

## Dự án đã khởi tạo ngày 23/12/2026

**Nhóm VNMED24 bắt đầu tại mục 2.** Đã có dự án dùng chung tại Singapore. Không tạo lại dự án, không cần chạy setup trên máy thành viên. Chỉ người phụ trách migration dùng mục 3 khi nâng phiên bản.

| Thông số | Giá trị |
|---|---|
| Dashboard | [vnmed24](https://supabase.com/dashboard/project/mazinlhiwuealejfhmpk) |
| Project ref | `mazinlhiwuealejfhmpk` |
| Session pooler | `aws-1-ap-southeast-1.pooler.supabase.com` |
| Port và database | `5432` và `postgres` |
| Schema | `vnmed24` |
| Tài khoản API qua pooler | `vnmed24_api.mazinlhiwuealejfhmpk` |

Hiện tại ở migration `0004_dav_catalog` với 19.132 thuốc DAV và 10 thuốc mẫu. Hai view dav_catalog và dav_packages chỉ công bố danh mục đã đối soát. Xem [biên bản](../specs/005-real-medicine-catalog/results.md).

Lần kiểm tra ban đầu trên cloud với migration `0001_foundation`, 13 bảng nghiệp vụ, 3 tài khoản giả lập, 10 sản phẩm, 10 tài liệu, 20 đoạn và 0 đơn hàng. Role API không đọc bảng users hoặc sửa medicines. Trình kiểm tra bảo mật Supabase không báo cảnh báo mức warn trở lên tại thời điểm kiểm tra. Tên môi trường staging của nhóm chỉ mục đích sử dụng của dự án riêng này, không phải một nhánh trả phí trên Supabase.

Máy đã cấu hình có thể mở lại bằng lệnh ở mục 4. Cổng 3001 chỉ dùng trên máy chạy Docker. Muốn xem từ máy khác, thành viên cần được cấp quyền vào Dashboard hoặc cấu hình kết nối riêng. Không chia sẻ mật khẩu quản trị.

## 1. Tạo dự án mới khi cần môi trường riêng

1. Vào [Supabase Dashboard](https://supabase.com/dashboard), đăng nhập và chọn tổ chức **Free** còn hạn mức. Chọn New project, tên **vnmed24**, ưu tiên Singapore nếu có. Dùng mật khẩu DB ngẫu nhiên, lưu trong trình quản lý mật khẩu. Dừng nếu giao diện yêu cầu trả phí hoặc nâng gói.
2. Khi dự án sẵn sàng, mở **Connect → Session pooler**. Chọn PostgreSQL cổng 5432. Tách mã dự án sau phần `postgres.` của username và hostname giữa @ với :5432. Không sử dụng URL REST, anon key, service_role key hay cổng 6543.
3. Từ **Database Settings → SSL Configuration**, tải chứng chỉ CA của dự án. [Supabase hướng dẫn xác minh chứng chỉ](https://supabase.com/docs/guides/platform/ssl-enforcement). Cấu hình dùng verify-full và kiểm tra hostname. Không tắt xác minh TLS khi gặp lỗi.
4. Giữ schema vnmed24 ngoài danh sách Exposed schemas của Data API. Backend kết nối trực tiếp bằng PostgreSQL. Xem [hướng dẫn giới hạn Data API](https://supabase.com/docs/guides/api/securing-your-api).

## 2. Chuẩn bị thông tin kết nối

Tạo file cấu hình trên mỗi máy nếu chưa có.

```powershell
New-Item -ItemType Directory -Force .local/supabase | Out-Null
if (!(Test-Path .env.supabase)) { Copy-Item .env.supabase.example .env.supabase }
```

Sửa .env.supabase theo thông tin thực tế. Giá trị dưới đây dùng cho dự án chung.

```dotenv
SUPABASE_PROJECT_REF=mazinlhiwuealejfhmpk
SUPABASE_HOST=aws-1-ap-southeast-1.pooler.supabase.com
CLOUD_WEB_PORT=3001
CLOUD_API_PORT=8001
```

Đặt chứng chỉ CA đã tải ở `.local/supabase/ca.crt`. Lưu đúng nội dung PEM, không lưu trang HTML. Các file trong .local và .env.supabase được Git bỏ qua.

### Chỉ máy trưởng nhóm

Chạy một lần trước khi khởi tạo. Trên máy đã có app_password, giữ nguyên file. Khi chuyển máy hoặc dự án đã khởi tạo, nhận lại mật khẩu ứng dụng từ kho bí mật của nhóm, tránh tạo mật khẩu khác.

```powershell
if (!(Test-Path .local/supabase/app_password)) {
    $generated = python -c "import secrets; print(secrets.token_urlsafe(36))"
    if (!$generated) { throw "Không tạo được mật khẩu" }
    [IO.File]::WriteAllText("$pwd/.local/supabase/app_password", $generated)
    Remove-Variable generated
}
$secret = Read-Host "Mật khẩu database của dự án Supabase" -AsSecureString
[IO.File]::WriteAllText("$pwd/.local/supabase/admin_password", [System.Net.NetworkCredential]::new("",$secret).Password)
Remove-Variable secret
```

Các file mật khẩu chứa văn bản thuần để Docker Compose gắn vào container. Chỉ lưu trên máy tin cậy, giới hạn quyền đọc và không đồng bộ thư mục này. Sau khi chạy setup có thể gỡ file admin_password cục bộ nếu đã lưu mật khẩu an toàn. Không ghi mật khẩu vào URL, frontend hoặc ảnh chụp màn hình.

### Máy thành viên

Frontend và tester chỉ cần API của nhóm nếu đã có backend dùng chung. Nếu tự chạy backend staging, dùng chứng chỉ, cấu hình host và mật khẩu của vai trò **vnmed24_api** được trưởng nhóm cấp qua kho bí mật. Không lấy mật khẩu postgres và không tạo mật khẩu ngẫu nhiên mới trên máy thành viên.

```powershell
$secret = Read-Host "Mật khẩu ứng dụng vnmed24_api" -AsSecureString
[IO.File]::WriteAllText("$pwd/.local/supabase/app_password", [System.Net.NetworkCredential]::new("",$secret).Password)
Remove-Variable secret
```

## 3. Khởi tạo schema và dữ liệu mẫu

Chỉ người phụ trách migration chạy bước này, trên dự án riêng của VNMED24. Xác nhận lại mã dự án trong Dashboard trước khi chạy.

```powershell
$cloud = @('--env-file', '.env.supabase', '-f', 'compose.supabase.yaml')
docker compose @cloud --profile admin config --quiet
if ($LASTEXITCODE) { throw "Cấu hình chưa hợp lệ" }
docker compose @cloud --profile admin run --rm --build setup
if ($LASTEXITCODE) { throw "Kiểm tra lỗi setup trước khi chạy API" }
```

Setup tạo schema vnmed24, áp dụng Alembic đến head, nạp bộ mẫu từ fixtures và knowledge/metadata, tạo vai trò đăng nhập vnmed24_api nếu chưa có. Vai trò này được cấp USAGE trên schema và SELECT trên ba bảng medicines, knowledge_documents, knowledge_chunks phục vụ trang trạng thái cùng hai view dav_catalog và dav_packages. Chưa cấp quyền đọc users, ghi đơn hàng hay thay cấu trúc bảng. Dùng migration có rà soát khi cần bổ sung quyền cho nghiệp vụ mới.

Lệnh trên không sao chép DB từ máy cá nhân. Chạy lại không đổi mật khẩu vai trò hiện hữu hay ghi đè các bản mẫu cùng phiên bản. Không khôi phục dump schema public vào Supabase. Mỗi lần nhóm cập nhật migration, thử ở local trước rồi trưởng nhóm chạy lại setup.

## 4. Chạy API và web trên mỗi máy

```powershell
$cloud = @('--env-file', '.env.supabase', '-f', 'compose.supabase.yaml')
docker compose @cloud up -d --build --wait api web
docker compose @cloud ps
Invoke-RestMethod http://127.0.0.1:3001/api/v1/health
```

Với bộ mẫu mới, kết quả dự kiến là database và storage đều true, medicines 10, documents 10, chunks 20. Trường storage kiểm tra vùng ảnh Docker trên máy. Không dùng kết quả này để xác nhận Supabase Storage. Xem [Swagger staging](http://127.0.0.1:8001/docs). Dừng bản staging bằng `docker compose @cloud down`. PostgreSQL trên Supabase vẫn được giữ.

## 5. Theo dõi trên Dashboard và DBeaver

Trong Table Editor chọn schema **vnmed24**. Người quản lý có thể chạy truy vấn sau trong SQL Editor.

```sql
SELECT version_num FROM vnmed24.alembic_version;
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'vnmed24' ORDER BY table_name;
SELECT count(*) AS medicines FROM vnmed24.medicines;
SELECT pg_size_pretty(pg_database_size(current_database())) AS total_database;
```

Trong DBeaver chọn PostgreSQL, nhập host Session pooler, port 5432, database postgres và username `vnmed24_api.<project-ref>`. Dùng mật khẩu ứng dụng, bật SSL verify-full và trỏ Root certificate tới ca.crt. Chọn schema vnmed24. Vai trò này đọc được ba bảng nền tảng và hai view danh mục. Thay đổi dữ liệu staging là thay đổi chung, hãy thử luồng mới trên Docker local.

## 6. Khắc phục lỗi

| Hiện tượng | Việc cần kiểm tra |
|---|---|
| Thiếu host, ref, password hoặc ca.crt | Xem lại mục 2. File mẫu chưa trỏ đến dự án thật. |
| Tenant or user not found | Đối chiếu host và ref trong cùng mục Connect, kiểm tra dự án có bị tạm dừng không. |
| Password authentication failed | Tách mật khẩu admin và ứng dụng. Mật khẩu ứng dụng mới tạo trên máy khác không khớp vai trò đã cấp. |
| Lỗi chứng chỉ | Tải lại đúng CA và xác minh hostname Session pooler, không hạ sslmode. |
| Không thấy bảng | Chọn đúng schema và kiểm tra bước setup. Xem log bằng docker compose @cloud logs --tail 50 api. |
| Quá nhiều kết nối | Dừng các bản API không dùng. Mỗi tiến trình giới hạn 2 kết nối thường và 1 kết nối bổ sung. |

[Tài liệu chính thức về kết nối PostgreSQL và Session pooler](https://supabase.com/docs/guides/database/connecting-to-postgres).
