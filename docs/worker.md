# Worker cục bộ độc lập

V2 có thể chạy bằng Docker với dữ liệu mẫu. Chỉ bật mô hình thật trên máy được cấp tài nguyên. Dùng dữ liệu giả lập. Không đưa tệp nhạy cảm, PDF, trọng số hoặc token vào Git.

## Cấu hình Windows

Tại thư mục gốc, chuẩn bị Python 3.11, uv, Docker Desktop và các tệp cục bộ được phép sử dụng.

- `.local/vlm/bin/llama-server.exe` cùng DLL, `.local/vlm/Qwen3VL-2B-Instruct-Q4_K_M.gguf`, `.local/vlm/mmproj-Qwen3VL-2B-Instruct-Q8_0.gguf`.
- `.local/chat/bge/` gồm bốn tệp khớp SHA-256 trong worker/model.py. Chỉ mục tên `.local/chat/dav-names.npz` chứa revision khớp BGE, names và vectors. Thiếu chỉ mục sẽ không có gợi ý vector.
- Đặt hai tài liệu được cấp quyền vào dataset/ theo tên trong compose.p3.yaml. Muốn chạy OCR nhập liệu riêng, cài thêm pypdfium2, tesserocr và đặt vie.traineddata trong .local/vlm. Không tự duyệt nội dung OCR.
- Hai CSV danh mục cùng checksum đã khai báo trong backend/app/dav.py nằm trong dataset/dav. Không dùng danh mục thay cho tồn bán hàng.

```powershell
uv venv .local/main/venv --python 3.11
uv pip install --python .local/main/venv/Scripts/python.exe -r worker/requirements.txt
if (!(Test-Path .local/main/service_token)) {
  .local/main/venv/Scripts/python.exe -c "from pathlib import Path; import secrets; Path('.local/main/service_token').write_text(secrets.token_hex(32))"
}
$env:WORKER_PORT='8145'
./scripts/start-worker.ps1 -Port 8145
docker compose -f compose.yaml -f compose.p3.yaml up -d --build web
docker compose -f compose.yaml run --rm --no-deps -v "${pwd}/dataset/dav:/dav:ro" api python -m app.import_dav /dav
```

Cổng mặc định là 8045. Nếu dùng cổng khác, đặt WORKER_PORT trùng -Port. Ứng dụng dùng host.docker.internal. Chỉ lắng nghe loopback, không ghi nội dung yêu cầu. /ready kiểm tra tệp, không thay cho phép thử suy luận. /extract nhận ảnh, /nearby nhận một tên và /embed nhận tối đa 10 đoạn. Khi bận trả 429 và có thể tra cứu bằng từ khóa.

Để bật xếp hạng tóm tắt tùy chọn, chạy scripts/start-summary.ps1 rồi thêm -f compose.summary.yaml sau compose.p3.yaml. Cổng 8046 dùng token riêng. Xác minh dịch vụ bằng /v1/models và một yêu cầu /v1/chat/completions giả lập. Chỉ chấp nhận hoán vị các nguồn đã kiểm chứng.

Chạy hồi quy trên DB thử riêng, không đồng thời với tiến trình thử khác trong cùng dự án Compose.

```powershell
docker compose -f compose.yaml --profile test run --build --rm -e WORKER_PORT=8145 -e P5_BGE=1 -v "${pwd}/.local/main/service_token:/run/secrets/worker_token:ro" tests
```

Để thử trình duyệt với worker thật, đặt SYNTHETIC_RX thành đường dẫn ảnh đơn giả lập và WEB_URL thành địa chỉ web. Chạy Playwright từ frontend. Không dùng dữ liệu bệnh nhân.
