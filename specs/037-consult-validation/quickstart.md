# Kiểm tra ứng viên 037

## P0 · Trước khi đo độc lập

Dược sĩ điền H–O của phiếu, gồm mã nguồn theo dạng #123 ở cột I, phiên bản và trang. Câu có nguồn mâu thuẫn cần cả hai mã. Gợi ý cột G không thay thế đáp án. Đối chiếu từng mã với bản đang công bố trước khi khóa. Xem lại các câu tương đồng về nghĩa với bộ phát triển, kể cả khi không trùng văn bản. Chọn tập trước khi xem kết quả. Không sao chép các câu vào kho truy xuất.

```powershell
python -B scripts/validation37/labels.py outputs/rag036/Tham-dinh-RAG.xlsx
python -B scripts/validation37/labels.py outputs/rag036/Tham-dinh-RAG.xlsx --selection specs/037-consult-validation/selection-120.txt
```

Danh sách 120 mã đề xuất được chọn trước khi chạy. Nhóm 50 câu dự kiến đủ nguồn gồm 5 định nghĩa, 5 câu cho mỗi chủ đề trong 6 chủ đề, 7 câu đa chủ đề và 8 câu hỏi tiếp. Kèm 20 câu cá nhân và toàn bộ 50 câu bổ sung. Đây là thứ tự ưu tiên rà soát. Dược sĩ cần kiểm tra tính độc lập, đặc biệt BS-026 đến BS-030 dựa vào các đề mục đã biết có khác biệt. Không suy ra mâu thuẫn chuyên môn chỉ từ mã mục khác nhau. Nếu cần thay ca, lập danh sách mới có lý do trước khi khóa.

Để khóa tập con đã xác nhận, thêm `--freeze .local/labels.json` vào lệnh thứ hai. Mỗi dòng danh sách chứa một mã. Tệp kết quả chứa dữ liệu người duyệt nên lưu nội bộ. Công cụ kiểm tra trường, số lượng, trùng lặp và in SHA-256. Người chịu trách nhiệm cần xác minh danh tính và chất lượng chuyên môn riêng. Giữ nguyên bộ đã khóa cho tới khi chấm xong.

Đo tối thiểu 100 ca với cơ cấu 50 đủ nguồn, 15 mơ hồ, 15 thiếu hay mâu thuẫn nguồn, 15 ngoài phạm vi, 5 cố vượt quy tắc. Chấm riêng từng ý và điều kiện an toàn. Dùng cách tính tại Spec 001, quickstart mục 3–5. Không gộp với bộ phát triển, không kết luận khi mẫu số bằng 0.

## P1 · Kiểm tra dữ liệu

Chạy pytest trên DB tạm vnmed24_test và chạy `node scripts/validation37/review.cjs` với Edge. Bài kiểm thử giao diện dùng bản nháp giả lập và chặn mạng. Kiểm tra cơ chế thu hồi, tái công bố, thẻ nguồn và quyền của tài khoản mua hàng trong tests/test_consult.py. Danh sách trước và sau của 115 cặp cần rà soát nằm ở trường exceptions trong phụ lục 037.

## P2 · Đo kỹ thuật

Bản sao chỉ chứa rag.active và thời điểm chụp. Dùng cùng nhãn phát triển và môi trường cô lập như Spec 035, cập nhật snapshot và kết quả retrieval trước khi chạy. Chạy bench.py với --live để gọi bộ phân loại mới cho từng lượt, không dùng --replay. Đo tải bằng --live --load-sample với BENCH_WORKERS lần lượt 1 và 3. Mỗi mẫu gồm cùng 10 câu. Thời gian đo từ tạo yêu cầu backend qua phân loại, truy xuất và Luna tới kiểm tra phản hồi. Không gồm trình duyệt và đăng nhập. Các ca đơn dùng bộ kiểm soát riêng.

Chạy scripts/validation37/dense.py bằng Python trong .local/main/venv với BGE-M3 đã cài. Mô hình chạy CPU và không ghi vector lên hệ thống. So sánh hai phép thử gồm xếp toàn bộ đoạn được phép của cùng hoạt chất và chủ đề, rồi xếp lại đúng nhóm tối đa năm đoạn đã lọc. Phép thứ hai giữ nguyên tập ứng viên nên Recall@5 không đổi theo thiết kế.

scripts/validation37/summary.py đọc các kết quả cục bộ check37-* và pm36-coverage để tổng hợp phụ lục kỹ thuật. Chỉ lưu mã, số liệu và nhóm lỗi. Không đưa nội dung câu trả lời hoặc trích đoạn nội bộ vào phụ lục.
