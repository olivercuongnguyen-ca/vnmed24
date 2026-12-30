# Chạy bộ 200 câu ở chế độ thử

Chỉ áp dụng với bản Excel bổ sung lưu tại commit 398b2bd. Phạm vi là các nhãn kỳ vọng của 200 câu. Quyền nguồn, tài khoản dược sĩ, nội dung ký và cổng nghiệm thu chuyên môn giữ nguyên.

## Kiểm tra và khóa

Tại thư mục gốc của kho, dùng Python 3.11 trở lên. Chạy lệnh đầu để kiểm tra điều kiện chính thức. Lệnh thứ hai tạo bản khóa thử mới khi đã xác nhận đúng tệp.

```powershell
python -B scripts/validation37/labels.py outputs/rag038/Tham-dinh-RAG-bo-sung.xlsx
python -B scripts/validation37/labels.py outputs/rag038/Tham-dinh-RAG-bo-sung.xlsx --test-approved --freeze .local/test-approved38.json
```

Trạng thái mong đợi trong lần thử là `official_ready False`, `test_ready True` và 200 mã `TEST_APPROVED`. Tệp JSON đóng gói không chứa tên người rà soát. Tệp thử dùng định dạng riêng, có `clinical_approval=false`. Tệp đã tồn tại sẽ không bị ghi đè. Không dùng tham số chọn tập con. Nếu Excel thay đổi, xác minh lại trước khi cho phép dùng phiên bản khác.

## Chạy trên bản sao

Dùng môi trường thử 037 đã cấu hình, DB bản sao retrieval35 chỉ đọc và mạng đọc trạng thái hiệu lực nguồn. Khóa Luna được nạp vào biến môi trường của tiến trình. Chỉ thực hiện khi được phép chạy Luna. Không ghi bí mật vào kho hoặc báo cáo.

```powershell
$hash=(Get-FileHash -LiteralPath .local/test-approved38.json -Algorithm SHA256).Hash.ToLowerInvariant()
if ($hash -ne 'a8d2436b1affd6b8c4d7142bfe3cb61ac7062840b105656239d83a7f08f533a1') { throw 'Sai tệp khóa thử' }
if (Test-Path .local/test-approved38-results.jsonl) { throw 'Đã có kết quả. Lưu riêng trước lượt mới.' }
docker compose -p vnmed24-check37 -f compose.retrieval35.yaml -f .local/check37.yaml up -d --wait db
if ($LASTEXITCODE) { throw 'Không mở được bản sao' }
docker compose -p vnmed24-check37bench -f compose.answers35.yaml -f .local/check37-bench.yaml run --rm -T --no-deps -e TEST_APPROVED_SHA256=$hash -v "${PWD}/.local/test-approved38.json:/pilot.json:ro" bench python /lab/pilot.py | Set-Content -Encoding ascii .local/test-approved38-results.jsonl
if ($LASTEXITCODE) { throw 'Lượt thử chưa hoàn tất' }
python -B scripts/validation37/pilot_report.py --test-approved
```

Tệp theo từng câu được giữ cục bộ. Báo cáo kỹ thuật ở `reports/038-test-approved.json` chứa số đo và mã đối chiếu. Bộ 120 câu ưu tiên nằm trong 200 câu đã chạy. Trạng thái duyệt thử chỉ cho biết nhãn nào được dùng để chấm. Một ca bị chặn bởi chính bộ thử vẫn tính là lỗi. Không tính ca sai nhóm nguồn là đạt dù đủ trích dẫn. Kiểm tra thủ công từng ý và nguồn vẫn cần cho SC-03/04.
