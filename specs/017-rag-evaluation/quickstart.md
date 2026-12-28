# P5 — Kết quả ngày 25/12/2026

Chạy từ ${pwd} với Docker Desktop và worker P4 trên cổng 8045. Chỉ dùng dự án Compose V2 với test-db riêng. Bài P5 kiểm tra tên database cả trong URL và trên server trước khi ghi. Không chạy song song với các lần kiểm thử khác trên cùng database.

```powershell
# Mô phỏng lỗi worker khi hỏi, dùng vector giả khi nạp mẫu
docker compose --profile test run --rm tests

# Kiểm tra riêng P5, in nhãn kỳ vọng, câu trả lời theo mã, thứ hạng và điểm cosine
docker compose --profile test run --rm -e P5_BGE=1 -v "${pwd}/.local/main/service_token:/run/secrets/worker_token:ro" tests pytest -q -s -p no:cacheprovider tests/test_rag_eval.py

# Hồi quy toàn bộ với BGE-M3 cho P5
docker compose --profile test run --rm -e P5_BGE=1 -v "${pwd}/.local/main/service_token:/run/secrets/worker_token:ro" tests
```

## Kết quả

| Chỉ số | BGE-M3 1024 | Dự phòng từ khóa |
|---|---:|---:|
| Câu trả lời khớp tập trích dẫn và nội dung | 23/23 | 23/23 |
| Đoạn đầu đúng cho câu một đáp án | 20/20 | 20/20 |
| Thiếu căn cứ hoặc ngoài phạm vi | 12/12 | 12/12 |
| Chuyển dược sĩ | 6/6 | 6/6 |
| Xếp đúng nguồn đầu khi hai đoạn mâu thuẫn, vẫn chuyển dược sĩ | 2/2 | 2/2 |
| So sánh riêng cosine trên hai cách diễn đạt khác | 2/2 | Không áp dụng |

Các dòng có giao nhau. Q1–Q23 có câu trả lời, Q24–Q35 từ chối, Q36–Q41 chuyển dược sĩ. Q40–Q41 kiểm tra nguồn mâu thuẫn. Bộ lọc chỉ để lại một ứng viên trong Q1–Q20. Hai phép thử cosine riêng cho điểm đúng/sai lần lượt 0,698/0,631 và 0,728/0,667. Thứ hạng cosine riêng có thể khác thứ hạng kết hợp RRF.

P5 đạt 43/43 khi kết nối worker. Toàn bộ đạt 86/86, chế độ ngoại tuyến đạt 84 và bỏ qua hai phép thử cosine. Có một cảnh báo Starlette về cookie trong kiểm thử phiên. Không thấy truy vấn kho, DAV hay đơn trong các lần gọi LocalRag. Không còn bản nháp hoặc tài liệu P5 trong DB test sau khi dọn.

Trên API container localhost, hỏi Paracetamol qua LocalRag trả NO_EVIDENCE và 0 trích dẫn. Có 730 chuyên luận nháp, 0 nguồn hoạt động, 0 đoạn đã lập chỉ mục và 0 đơn. Chưa đủ dữ liệu đánh giá trên nội dung do dược sĩ duyệt. Kết quả giả lập không đánh giá độ chính xác lâm sàng.
