# Task 1 · Diễn đạt đúng thông tin được hỏi

[Dashboard so sánh](http://127.0.0.1:13036) · [Chỉ số tổng hợp](../scripts/answers35/results.json) · [Phiếu rà soát 150 ca](../specs/035-rag-retrieval/task1/pharmacist-review.csv)

## Kết quả đối chứng

So sánh lớp sinh ở 33ad6b3 và bản cải tiến Task 1 trên bản chụp 20:43:34 ngày 29/12/2026 giờ Việt Nam, 4.528 đoạn của 574 hoạt chất. Mỗi bản chạy hai luồng trên 126 ca giả lập. Tái sử dụng nhãn phân loại của Task 2 và các nhãn có sẵn ở lượt đối chứng. Không thay đổi demo 13028 và không chấm dữ liệu người dùng.

| Chỉ số phát triển | Gốc | Bản cải tiến |
|---|---:|---:|
| Trả lời trên nhóm đủ nguồn | 77/79 | 77/79 |
| Khớp tiêu chí kỹ thuật trên nhóm đủ nguồn | 75/79 (94,94%) | 77/79 (97,47%) |
| Định nghĩa một câu | 4/4 | 4/4 |
| Đúng chủ đề và từ khóa trọng tâm | 1/3 | 3/3 |
| Đủ các chủ đề | 1/3 | 2/3 |
| Đúng nhánh chuyển chuyên môn trong bộ bổ sung | 6/11 | 11/11 |
| ID, số thứ tự, tiêu đề và trang khớp nguồn | 77/77 | 77/77 |
| Thời gian trung bình của ca có trả lời | 3,313 giây | 3,994 giây |
| P95 của ca có trả lời | 6,375 giây | 8,175 giây |
| Gọi Luna, gồm lần thử lại | 92 | 103 |
| Token vào / ra | 50.650 / 25.820 | 75.074 / 33.272 |

Tập 79 câu gồm 64 câu tra cứu có nguồn trong bộ 100 và 15 câu mới. 47 ca còn lại gồm 18 câu hỏi theo đơn, 15 câu dự kiến từ chối, ba câu thiếu nguồn bảo quản Ibuprofen và 11 ca tư vấn cá nhân. Bộ đo chặn gọi ngoài cho các ca âm tính. EV-099 có nguồn Azithromycin trong bản chụp dù bộ cũ giả định thiếu nguồn, nên vẫn bị chặn ở lớp thử. Không tính ca này là thành công của bộ lọc. Các ca chuyển chuyên môn chỉ hiển thị hướng dẫn, không tự liên hệ nhân viên.

Đo dựa trên tên hoạt chất, tập chủ đề của các đoạn được dẫn, số câu ở yêu cầu ngắn và từ khóa ở nơi đã gán nhãn. Không dùng chỉ số này thay thế Answer Correctness hoặc Citation Support. Không đánh giá được lời giải thích có dễ hiểu hoặc đủ chi tiết chỉ bằng số trích dẫn. Các kết quả đo một lượt có thể thay đổi theo phản hồi của Luna. Thời gian không bao gồm toàn bộ chi phí Qwen vì có phát lại nhãn. Số token là số ghi nhận của hai lần đo hoàn tất, không phải hóa đơn.

## Ca đáng chú ý

- A10 chuyển từ trả lời công dụng sang đúng tác dụng phụ được hỏi, đổi nguồn 31 sang 390.
- A5 trả đủ cả công dụng và lưu ý. A8 kế thừa đúng chủ đề bảo quản khi hỏi về tủ lạnh.
- A7 (hai chủ đề của Amlodipin) và EV-044 (bảo quản Amoxicillin) dừng vì chưa xác minh được bằng chứng sau một lần thử lại. Chưa xác định được lý do chi tiết. Không tự dùng đoạn trích thay thế. Lệnh chẩn đoán bổ sung qua Luna bị xét duyệt tự động từ chối do chưa xác minh phạm vi dữ liệu gửi đi.
- Sau phép đo, bổ sung kiểm tra khi câu trả lời bỏ mức độ, tự khẳng định không có tác dụng và giữ yêu cầu mở rộng khi thử lại. Bản cuối đã chạy 74 kiểm thử ngoại tuyến, chưa đo lại 126 ca qua Luna. Dashboard hiển thị kết quả đo lưu trước các chỉnh sửa này.

## Vận hành

Bảng so sánh chỉ phát lại kết quả giả lập trong thư mục .local, không nhận câu hỏi mới và không giữ khóa API. Dùng `docker compose -f compose.answers35.yaml up -d --no-deps dashboard` với image vnmed24-answers35:after và hai tệp kết quả có sẵn. Script metrics.py tổng hợp ngoại tuyến. Không đưa tệp câu trả lời đầy đủ, khóa, PDF hoặc dữ liệu người bệnh vào Git. Phiên bản thử nằm trong workspace, chưa triển khai sang demo chính.

Chỉ gửi tên chuẩn, ý định tạo từ nhãn cho phép và tối đa ba đoạn đủ quyền. Bộ đo đối chiếu ID, nội dung, hoạt chất, chủ đề và quyền với nguồn còn hiệu lực qua truy vấn chỉ đọc. Giới hạn về phủ định, số liệu, chống chỉ định và kiểm tra từ khóa là quy tắc kỹ thuật, chưa chứng minh tính đúng y khoa. Cơ chế cảnh báo khi có nguy cơ ngộ độc tham khảo [NHS — Poisoning](https://www.nhs.uk/conditions/poisoning/).

## Chuyển thẩm định

150 ca đề xuất có 100 câu đơn chủ đề, 15 ca ghép hoặc hỏi tiếp và 35 ca giới hạn, an toàn. Chưa có dược sĩ xác nhận. Người rà soát cần kiểm tra câu, hành vi dự kiến, điền nhóm chunk đủ chứng cứ, các ý bắt buộc, điều kiện an toàn, ý cấm suy diễn, mã người duyệt và ngày duyệt. Tách phần chấm này khỏi bộ phát triển. Cần chấm từng ý theo SC-03/04, kiểm tra cả từ chối thừa và câu nguy hiểm trước khi nghiệm thu.
