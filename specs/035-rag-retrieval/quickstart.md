# Kiểm thử Task 2

Trang http://127.0.0.1:13035 dùng bản chụp riêng. Thử câu mặc định và xem phần 8 của Ciprofloxacin. Thử “Thuốc Cephalexin có tác dụng gì đối với người bệnh?”, tích hỏi tiếp rồi nhập “Bảo quản thế nào?”. Trang chỉ hiện ID, tên mục và trang. Không có API ký hoặc sinh câu trả lời.

## Khởi động lại trên máy hiện tại

Từ thư mục gốc với Docker, mật khẩu Postgres cục bộ đã đặt và Ollama có qwen2.5:1.5b:

```powershell
docker compose -f compose.retrieval35.yaml up -d --wait db
docker compose -f compose.retrieval35.yaml up -d --build preview
```

Chỉ trên **volume thử mới** cần chạy `python scripts/retrieval35/snapshot.py` sau khi db sẵn sàng và trước khi mở preview. Script đọc một câu COPY từ vnmed24-review28-db-1. Nếu schema rag đã tồn tại thì không tạo đè. Không dùng SQL nạp kho hay tài khoản của demo. Mốc trong results.json phải trùng bản chụp. Các ID ở focus.json chỉ hợp lệ với kho đã dùng khi gán nhãn.

## Đo lại trong PowerShell

Bản gốc dùng image đã giữ vnmed24-retrieval35-baseline:93fc3d3, được build trước thay đổi. Để dựng lại image này từ Git ở trạng thái khác, dùng Python truyền tar nhị phân trực tiếp cho Docker. Không checkout lại nhánh làm việc.

```powershell
python -c "import subprocess as s; s.run(['docker','build','-t','vnmed24-retrieval35-baseline:93fc3d3','-'], input=s.check_output(['git','archive','93fc3d3:backend']), check=True)"
```

Chạy `python scripts/retrieval35/compare.py` để so sánh. Lệnh mặc định dùng nhãn Qwen đã lưu tại .local/baseline35.json nếu bản chụp trùng. Thêm `--fresh` để chạy lại Qwen một luồng cho bản gốc rồi phát lại nhãn cho bản mới. Bản chụp cần cập nhật bộ nhãn nếu ID thay đổi. Dừng đo nếu nhãn đoạn không còn khớp. Không đưa câu đánh giá vào KB.

```powershell
docker compose -f compose.retrieval35.yaml run --rm --no-deps -T -e CONSULT_INTENT=off preview python -m pytest -q -p no:cacheprovider /tests/test_retrieval35.py /tests/test_consult_intent.py /tests/test_consult_luna.py /tests/test_drug_definition.py
```

Mọi ca so sánh dừng ở đầu vào bộ sinh. Chỉ dùng câu giả lập. Không thể suy ra Answer Correctness, chất lượng câu chữ, hỗ trợ trích dẫn y khoa hoặc nghiệm thu SC-03/04 từ trang này.
