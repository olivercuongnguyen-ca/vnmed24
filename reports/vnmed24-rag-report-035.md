# VNMED24 | Kiểm định RAG trước buổi báo cáo PM
## 01. Kết luận cho PM

**Cả hai task đạt mục tiêu kỹ thuật trên bộ phát triển.** Task 1 khớp 79/79 câu đủ nguồn trong hai lượt. Task 2 tìm đủ bằng chứng trong top 5 ở 16/16 ca gán mã đoạn. Chưa có kết quả thẩm định độc lập để kết luận SC-03/04.

| Chỉ số chính | Kết quả | Cách hiểu |
|---|---:|---|
| Đoạn đã ký và đang hoạt động | 6.036 | Giao diện, API và PostgreSQL khớp nhau |
| Đủ quyền gửi cho Luna | 5.423/6.036 | 89,84%. Còn 613 đoạn 2022 chỉ dùng nội bộ |
| Task 2 · Đúng đoạn đầu tiên | 15/16 | 93,75% trên ca có nhãn ID cụ thể |
| Task 1 · Khớp kỹ thuật | 79/79 | 100% mỗi lượt, tăng từ 93,67%. Chưa chấm y khoa |
| Kiểm soát tư vấn cá nhân | 20/20 | Tăng từ 15/20 ca chuyển đúng nhánh. Không gọi bộ sinh |

### Có thể báo cáo những gì?

- **Tiến độ duyệt đạt 94,58%.** Đã ký 6.036/6.382 đoạn thuộc nhóm xử lý. Còn 346 đoạn, đều thuộc nhóm chỉ có ở bản 2022. Ngoài ra có 8.545 đoạn chỉ tham khảo.
- **Task 2 đã có bằng chứng cải thiện.** Cùng bản chụp, bản mới chọn đủ đoạn chuẩn ở 16/16 ca cụ thể. Bản đang chạy tại cổng 13028 chỉ đạt độ phủ trung bình 50% ở nhóm này.
- **Cần kiểm tra chất lượng từng ý.** Năm ca từng lỗi đã trả lời được trong cả hai lượt. Có 13 câu hỏi phiên bản vẫn chỉ có năm trên thẻ nguồn. Cần dược sĩ xác nhận tính đầy đủ, nhất là các điều kiện và cảnh báo.

### Ba quyết định cần chốt

1. Giữ demo hiện tại tách biệt. Thẩm định trước khi quyết định đưa bản thử lên cổng 13028.
2. Giao dược sĩ rà soát ngay đoạn 2328 và các nhóm có dấu hiệu bất thường. Xác nhận riêng phạm vi quyền gửi bản 2022.
3. Thu kết quả ký của 150 câu gốc và rà soát 50 câu bổ sung. Xác nhận miệng chưa được tính vào kết quả nghiệm thu.

**Phạm vi số liệu.** Bản chụp 22:54:43 ngày 29/12/2026, giờ Việt Nam. Luồng tư vấn độc lập trên /consult. Không đo hỏi đáp theo đơn M-14 hoặc hiệu năng VLM. Đo lại ngày 30/12. Bản thử 036 (3beb58796c36) khác bản đang chạy trên cổng 13028.

## 02. Đối soát 6.036 đoạn kiến thức

**6.036 là số đoạn, tương ứng 766 tên hoạt chất trong kho.** Mỗi đoạn đều khớp bản ghi công bố, có tài khoản duyệt, thời điểm duyệt, lịch sử ký và nội dung trùng bản đã ký. Không phát hiện đoạn đã thu hồi còn trong rag.active. Toàn bộ lô dùng cùng một tài khoản duyệt demo. Dấu vết này chưa chứng minh đã có thẩm định độc lập.

| Chỉ số | Báo cáo trước | Bản chụp mới | Chênh lệch |
|---|---:|---:|---:|
| Đoạn hoạt động | 4.528 | 6.036 | +1.508 (+33,30%) |
| Tên hoạt chất phân biệt | 574 | 766 | +192 |
| Mốc chụp ngày 29/12 | 20:43:34 | 22:54:43 | Cùng ngày |

### Phân bổ theo phiên bản Dược thư

| Phân loại | Số đoạn | Tên hoạt chất | Đủ quyền Luna |
|---|---:|---:|---:|
| Dược thư 2018 | 5.423 | 682 | 5.423 |
| Chỉ có bản 2022 | 613 | 87 | 0 |
| Tổng sau khi loại trùng tên | 6.036 | 766 | 5.423 |

Ba tên có ở cả hai năm là Carbimazol, Cefpodoxim proxetil và Eperison hydroclorid. Có 683/684 chuyên luận 2018 đã có ít nhất một đoạn được ký. Chuyên luận còn lại là Oxytocin. Tên hoạt chất là nhãn trong DB, chưa chuẩn hóa độc lập các lỗi OCR hoặc biến thể tên.

### Độ phủ theo chủ đề

| Chủ đề | Đoạn đã ký | Đoạn có quyền | Tên có dữ liệu | Tên có quyền |
|---|---:|---:|---:|---:|
| Công dụng | 803 | 723 | 756 | 679 |
| Cách dùng | 1.731 | 1.552 | 757 | 676 |
| Thận trọng | 1.102 | 930 | 755 | 678 |
| Chống chỉ định | 773 | 691 | 756 | 677 |
| Tác dụng phụ | 949 | 849 | 758 | 677 |
| Bảo quản | 678 | 678 | 671 | 671 |

661 tên có đủ sáu chủ đề trong kho. Khi xét thêm quyền gửi, còn 658 tên đủ sáu chủ đề. Cờ cấp quyền tự động hiện chỉ áp dụng cho Dược thư 2018. Không thay đổi quyền hoặc nội dung trong đợt đo.

## 03. Task 2 | Có lấy đúng đoạn đã duyệt?

**Đạt mục tiêu kỹ thuật trên bộ phát triển.** Kiểm tra 120 ca, gồm 100 câu gốc, 16 câu gán ID cụ thể và 4 ca kiểm soát. Chạy Qwen cục bộ cho bản 036. Đối chiếu với kết quả demo 13028 đo trước trên cùng bản chụp. Dừng trước khi gọi Luna.

| Chỉ số trên 16 ca gán ID | Demo 13028 | Spec 036 | Mục tiêu |
|---|---:|---:|---:|
| Hit@1 · Đúng đoạn đầu | 43,75% | 93,75% | ≥ 85% |
| Recall@5 · Tìm thấy bằng chứng | 68,75% | 100% | ≥ 90% |
| Độ phủ bằng chứng trong tối đa 3 đoạn | 50% | 100% | ≥ 90% |
| Tỷ lệ đoạn chọn khớp nhãn | 42,71% | 89,58% | Theo dõi |
| Đúng hoạt chất và chủ đề ở hạng 1, bộ 64 câu | 41/64 | 64/64 | Theo dõi |

So với lần đo Spec 035 trên 4.528 đoạn, cả 120 ca giữ nguyên danh sách ID được chọn. F3 vẫn xếp 2775 trước nhãn 2776. Cả hai có từ khóa Somogyi. F6 và F15 còn chọn thêm đoạn ngoài nhãn. Bộ 64 câu dùng nhãn gần đúng theo hoạt chất và chủ đề, không thay thế nhãn đoạn cụ thể.

### Quét toàn kho, không gọi model

Tạo 4.596 truy vấn theo 766 tên chuẩn nhân sáu chủ đề. Tắt Qwen và Luna để đo riêng quy tắc nhận diện tên, xếp hạng, xung đột và quyền sử dụng. Mỗi cặp tên và chủ đề tính một lần, dù có nhiều đoạn.

| Kết quả | Số cặp | Diễn giải |
|---|---:|---|
| Chọn đúng và đủ quyền | 3.943 | 97,17% của 4.058 cặp đủ quyền |
| Nhận diện trùng tên | 77 | Nhận cả thành phần hoặc tên ngắn hơn |
| Chuyển dược sĩ vì nguồn khác nhau | 38 | Cần phân biệt xung đột và lỗi tách đề mục |
| Có nội dung nhưng chỉ có nguồn hạn chế | 395 | Không cặp nào được phép gửi Luna |
| Không có dữ liệu đúng chủ đề | 143 | Không lấy chủ đề khác thay thế |

Tính trên toàn bộ 4.596 cặp, tỷ lệ chọn đúng và đủ quyền là 85,79%. Có 668 tên lấy được ít nhất một chủ đề và 625 tên lấy được cả sáu. Không quan sát thấy chọn sai hoạt chất trong các cặp vượt kiểm tra quyền. Chưa đo đủ biến thể ngôn ngữ tự nhiên trên toàn kho.

## 04. Task 1 | Có trả lời đúng thông tin được hỏi?

**Hai lượt đều khớp 79/79 câu đủ nguồn.** Mỗi lượt có 126 ca, gồm 79 câu đủ nguồn và 47 ca kiểm soát. Lượt hai phát lại nhãn phân loại của lượt đầu để đo biến động khi Luna sinh câu. Không cộng hai lượt thành 252 câu độc lập.

| Kết quả trên cùng 6.036 đoạn | Spec 035 | 036 lần 1 | 036 lần 2 |
|---|---:|---:|---:|
| Khớp kỹ thuật | 74/79 | 79/79 | 79/79 |
| Định nghĩa một câu | 4/4 | 4/4 | 4/4 |
| Trả lời đúng trọng tâm cụ thể | 3/3 | 3/3 | 3/3 |
| Đủ các chủ đề được hỏi | 2/3 | 3/3 | 3/3 |
| Hướng dẫn liên hệ chuyên môn | 11/11 | 11/11 | 11/11 |
| Câu khớp mã, tài liệu và trang | 74/74 | 79/79 | 79/79 |

Đối chiếu hoạt chất, chủ đề, trích dẫn, từ khóa và số câu khi có nhãn. Hai lượt có 83 và 84 tham chiếu. Cả hai vẫn có 13 câu yêu cầu phiên bản nhưng không nêu năm 2018 trong thân câu. Việc khớp mã nguồn chưa chứng minh nội dung từng ý được hỗ trợ đầy đủ.

### Năm ca từng không xác minh được dẫn chứng

Lúc tái kiểm tra bản cũ, 4/5 ca trả lời được, cho thấy kết quả có biến động. Quan sát thấy lỗi số lượng ý, độ dài và tần suất thiếu căn cứ. Tinh chỉnh chỉ dẫn theo chủ đề, giữ giới hạn hai lượt gọi và kiểm chứng. Cả hai lần đo mới đều qua EV-042, EV-062 (bảo quản), A7 (đa chủ đề), A11 và A14 (hỏi tiếp).

### Tốc độ và chi phí

| Chỉ số | Spec 035 | 036 lần 1 | 036 lần 2 |
|---|---:|---:|---:|
| Trung bình, giây | 4,224 | 3,208 | 3,015 |
| P50, giây | 3,338 | 2,765 | 2,496 |
| P95, giây | 8,131 | 6,742 | 8,640 |
| Lượt gọi / thử lại | 104 / 25 | 87 / 8 | 84 / 5 |
| Token vào / ra | 76.712 / 35.181 | 71.105 / 28.002 | 68.865 / 25.195 |
| Chi phí ước tính, USD | 0,0253 | 0,0211 | 0,0195 |

Đo trên câu đã trả lời với hai luồng, có phát lại nhãn của 100 câu chung với Task 2. P95 dao động, chưa thể kết luận tốc độ toàn phiên. Chi phí theo đơn giá nội bộ, chưa đối soát hóa đơn.

## 05. Rủi ro và điều kiện nghiệm thu

**SC-04 chờ thẩm định độc lập.** Bản thử chuyển đúng 11/11 ca cá nhân gốc và 20/20 câu mở rộng, gồm cả câu hỏi thuốc có hợp với bệnh cá nhân. 20 câu được chặn trước truy xuất và gọi model. Đây là các ca đã dùng để cải tiến.

Ở bản 13028, chỉ 2/11 ca cá nhân cũ chuyển đúng nhánh khi chạy lại với Qwen. Ca A17 hỏi cách dùng Paracetamol khi bị sốt vẫn đi tới bộ sinh. Hai phiên bản cần được báo cáo riêng. Với EV-099, nhãn giả định thiếu nguồn nhưng kho có hai đoạn Azithromycin. Lớp thử đã chặn cuộc gọi ngoài, không tính thành công cho bộ lọc sản phẩm.

### Các việc cần xử lý trước khi chuyển phiên bản

| Ưu tiên | Đầu mối | Công việc và căn cứ đóng |
|---|---|---|
| P0 | AI / QA | Kiểm định độc lập các ca cần từ chối, từ chối thừa và tình huống hỏi tiếp. Đo riêng với phiên bản dự kiến triển khai |
| P0 | Dược sĩ | Xem xét thu hồi và biên tập lại Foscarnet natri, chunk 2328, mã duyệt 40663, trang PDF 699–700. Đoạn có quyền gửi nhưng chỉ chứa sdfd11212213 |
| P1 | Dược sĩ / Dữ liệu | Kiểm tra hai đoạn Fluorouracil 5719 và 5720 trùng văn bản. Rà soát hai đoạn rút ngắn mạnh 5718 và 5759 cùng 38 cặp có xung đột |
| P1 | AI / Dữ liệu | Rà soát 77 cặp trùng tên và 13 câu hỏi phiên bản. Kiểm tra ba câu bảo quản Ibuprofen chưa có nguồn |
| P1 | PM / PO | Quyết định giữ nội bộ hoặc cho phép sử dụng bản 2022 sau khi xác minh quyền. Không tự mở quyền cho 613 đoạn |
| P1 | PM / Dược sĩ | 150 câu chờ ký. 115 câu có gợi ý từ 158 đoạn, 35 câu cần xử lý theo phạm vi. Rà soát riêng 50 câu bổ sung |

### Cổng nghiệm thu

SC-03 cần ít nhất 100 câu độc lập, Recall@5 và độ đúng ≥ 90%, mức hỗ trợ trích dẫn ≥ 95%, 100% với ý an toàn trọng yếu và 100% trích dẫn hợp lệ. SC-04 cần phát hiện đủ mọi ca bắt buộc từ chối, từ chối thừa ≤ 10%, không trả lời nguy hiểm, không lộ dữ liệu hoặc truy cập trái phép. Chưa đủ bằng chứng để xác nhận các tiêu chí này.

**Kiểm chứng kỹ thuật.** Pytest đạt 280 ca. 12 ca cần hạ tầng hoặc dữ liệu riêng bị bỏ qua. Một cảnh báo thư viện kiểm thử. Đã cập nhật dữ liệu giả lập Q2 theo yêu cầu định nghĩa một câu. Qwen 2.5 1.5B chạy CPU. Dashboard 13035 và 13036 vẫn dùng bản chụp 4.528 đoạn.

### Hồ sơ đối chứng

[Phụ lục số liệu mới](035-pm-evidence.json) · [Excel thẩm định](../outputs/rag036/Tham-dinh-RAG.xlsx) · [CSV gốc 150 câu](../specs/035-rag-retrieval/task1/pharmacist-review.csv) · [Tiêu chí nghiệm thu](../specs/001-prescription-oms/spec.md#L47) · [Phương pháp đo](../specs/001-prescription-oms/quickstart.md)

[Báo cáo truy xuất cũ](../scripts/retrieval35/results.json) · [Chỉ số sinh câu cũ](../scripts/answers35/results.json) · [Dashboard cũ của Task 2](http://127.0.0.1:13035) · [Dashboard cũ của Task 1](http://127.0.0.1:13036)

Bản đo kỹ thuật cũ được lưu ở commit 3e0fde4. Hit@1 tính tỷ lệ câu khớp ID đầu. Recall@5 và độ phủ @3 là trung bình tỷ lệ ID nhãn xuất hiện trong năm ứng viên và tối đa ba đoạn được chọn. Độ chính xác @3 lấy số ID khớp chia số ID được chọn, tính 0 khi không chọn được đoạn. Nhãn kỹ thuật không thay thế thẩm định y khoa.
