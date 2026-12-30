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
2. Rà soát các đoạn bất thường còn lại. Đoạn 2328 đã được thay bằng 6067. Xác nhận riêng phạm vi quyền gửi bản 2022.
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
| Đã sửa | Dược sĩ | Phiếu 40663 đã thay đoạn 2328 bằng 6067. Đối chiếu lại ngày 30/12, không còn nội dung lỗi trong kho hoạt động |
| P1 | Dược sĩ / Dữ liệu | Kiểm tra hai đoạn Fluorouracil 5719 và 5720 trùng văn bản. Rà soát hai đoạn rút ngắn mạnh 5718 và 5759 cùng 38 cặp có xung đột |
| P1 | AI / Dữ liệu | Rà soát 77 cặp trùng tên và 13 câu hỏi phiên bản. Kiểm tra ba câu bảo quản Ibuprofen chưa có nguồn |
| P1 | PM / PO | Quyết định giữ nội bộ hoặc cho phép sử dụng bản 2022 sau khi xác minh quyền. Không tự mở quyền cho 613 đoạn |
| P1 | PM / Dược sĩ | 150 câu chờ ký. 115 câu có gợi ý từ 158 đoạn, 35 câu cần xử lý theo phạm vi. Rà soát riêng 50 câu bổ sung |

### Cổng nghiệm thu

SC-03 cần ít nhất 100 câu độc lập, Recall@5 và độ đúng ≥ 90%, mức hỗ trợ trích dẫn ≥ 95%, 100% với ý an toàn trọng yếu và 100% trích dẫn hợp lệ. SC-04 cần phát hiện đủ mọi ca bắt buộc từ chối, từ chối thừa ≤ 10%, không trả lời nguy hiểm, không lộ dữ liệu hoặc truy cập trái phép. Chưa đủ bằng chứng để xác nhận các tiêu chí này.

**Kiểm chứng kỹ thuật.** Pytest đạt 280 ca. 12 ca cần hạ tầng hoặc dữ liệu riêng bị bỏ qua. Một cảnh báo thư viện kiểm thử. Đã cập nhật dữ liệu giả lập Q2 theo yêu cầu định nghĩa một câu. Qwen 2.5 1.5B chạy CPU. Dashboard 13035 và 13036 vẫn dùng bản chụp 4.528 đoạn.

## 06. Từ Dược thư đến kho truy xuất

Dữ liệu nội bộ   /   Biên tập, ký duyệt và cấp quyền theo từng đoạn

🔵 Đang chạy · 🟢 Đã cải thiện · 🟠 Cần cải thiện · 🔴 Rủi ro / chặn · ⚪ Đề xuất

```mermaid
flowchart TB
  classDef B fill:#EAF3FE,stroke:#165391,color:#165391
  classDef G fill:#DFF6EB,stroke:#106442,color:#106442
  classDef O fill:#FFF1D9,stroke:#954600,color:#954600
  classDef R fill:#FDEBEA,stroke:#A12837,color:#A12837
  classDef S fill:#EDF0F4,stroke:#475368,color:#475368
  n0["Dược thư 2018 làm nguồn chính"]:::B
  r0["Dược thư 2022 đối chiếu"]:::B
  r0 --> n2
  n1["Tách chuyên luận và chia đoạn"]:::B
  r1["Kiểm soát chất lượng đầu vào"]:::O
  n0 --> n1
  n1 -.- r1
  n2["Hàng chờ đối chiếu"]:::B
  r2["Thiếu hoặc lệch nguồn"]:::O
  n1 --> n2
  n2 -.- r2
  n3["Dược sĩ ký và kích hoạt"]:::B
  r3["Đã xác minh sửa Foscarnet natri"]:::G
  n2 --> n3
  n3 -.- r3
  n4["PostgreSQL · rag.active"]:::B
  r4["Kiểm tra quyền từng đoạn"]:::O
  n3 --> n4
  n4 -.- r4
  n5["Cấp nguồn cho truy vấn ở trang 7"]:::B
  r5["Đoạn mất hiệu lực hoặc thiếu quyền"]:::R
  n4 --> n5
  n5 -.- r5
```

| Bước | Luồng xử lý | Đối chiếu |
|---|---|---|
| 1 | **Dược thư 2018 làm nguồn chính**. Đọc văn bản PDF, kiểm tra dấu kiểm tệp. Giữ số trang để mở lại bản gốc. | **Dược thư 2022 đối chiếu**. So khớp chuyên luận và mục tương ứng. Tách riêng nội dung chỉ có ở bản 2022. |
| 2 | **Tách chuyên luận và chia đoạn**. Gắn hoạt chất, chủ đề, thứ tự, phiên bản và trang. Tách theo câu, mục tiêu 1.500 ký tự. | **Kiểm soát chất lượng đầu vào**. Đã có cờ lỗi OCR. Cần thêm cảnh báo trùng nội dung, lệch mục và cắt bất thường trước khi ký. |
| 3 | **Hàng chờ đối chiếu**. So nội dung từng mục. AI gợi ý trình bày và ghi nhận khác biệt để dược sĩ kiểm tra. | **Thiếu hoặc lệch nguồn**. Đối chiếu ảnh gốc và phạm vi chuyên luận. Giữ nháp hoặc yêu cầu sửa khi chưa đủ căn cứ. |
| 4 | **Dược sĩ ký và kích hoạt**. Xác nhận nội dung, quyền, hoạt chất, dạng và đường dùng. Lưu người duyệt và thời điểm. | **Đã xác minh sửa Foscarnet natri**. Phiếu 40663, phần 4, trang 699–700. Đoạn 6067 thay 2328. Lịch sử vẫn giữ bản cũ. |
| 5 | **PostgreSQL · rag.active**. Chỉ truy xuất phiên bản đang công bố. Có 6.036 đoạn và 766 nhãn hoạt chất tại thời điểm kiểm tra. | **Kiểm tra quyền từng đoạn**. 5.423 đoạn được phép gửi Luna. 613 đoạn chỉ có ở bản 2022 giữ nội bộ dù đã ký. |
| 6 | **Cấp nguồn cho truy vấn ở trang 7**. Tra theo hoạt chất, bí danh và chủ đề. Mỗi đoạn có mã riêng để kiểm chứng và hiển thị nguồn. | **Đoạn mất hiệu lực hoặc thiếu quyền**. Chặn gửi ra ngoài. Kiểm tra lại trước khi gọi và trước khi trả kết quả để tránh dùng bản cũ. |

Đối chiếu 09:08 ngày 30/12/2026 (UTC+7). Đoạn 6067 dài 1.064 ký tự và khớp bản công bố. Kết quả kiểm thử trang 3–4 dùng bản chụp trước lần sửa.

## 07. Từ câu hỏi đến câu trả lời

Luồng /consult   /   Cột trái mô tả demo 13028. Cột phải chỉ rõ thay đổi và điểm cần xử lý.

🔵 Đang chạy · 🟢 Đã cải thiện · 🟠 Cần cải thiện · 🔴 Rủi ro / chặn · ⚪ Đề xuất

```mermaid
flowchart TB
  classDef B fill:#EAF3FE,stroke:#165391,color:#165391
  classDef G fill:#DFF6EB,stroke:#106442,color:#106442
  classDef O fill:#FFF1D9,stroke:#954600,color:#954600
  classDef R fill:#FDEBEA,stroke:#A12837,color:#A12837
  classDef S fill:#EDF0F4,stroke:#475368,color:#475368
  n0["Người dùng gửi câu hỏi"]:::B
  r0["Giới hạn phạm vi"]:::R
  n0 -.- r0
  n1["Sàng lọc và nhận diện ý định"]:::R
  r1["036 · Chặn trước truy xuất"]:::G
  n0 --> n1
  n1 -.- r1
  n2["Xác định thuốc và chủ đề"]:::B
  r2["Còn vướng tên thuốc"]:::O
  n1 --> n2
  n2 -.- r2
  n3["Task 2 · Truy xuất PostgreSQL"]:::B
  r3["035–036 · Xếp hạng theo trọng tâm"]:::G
  n2 --> n3
  n3 -.- r3
  n4["Chọn ngữ cảnh và kiểm tra quyền"]:::B
  r4["38 cặp có nguồn khác nhau"]:::O
  n3 --> n4
  n4 -.- r4
  n5["Task 1 · GPT-6 Luna qua API"]:::B
  r5["036 · Kiểm chứng từng ý"]:::G
  n4 --> n5
  n5 -.- r5
  n6["Trả lời và mở thẻ nguồn"]:::B
  r6["Hai nhánh không sinh tiếp"]:::R
  n5 --> n6
  n6 -.- r6
```

| Bước | Luồng xử lý | Đối chiếu |
|---|---|---|
| 1 | **Người dùng gửi câu hỏi**. POST /api/v1/chat/drug-qa nhận câu hỏi và tên thuốc, chủ đề của lượt trước nếu có. | **Giới hạn phạm vi**. Không đọc đơn hoặc ảnh. Yêu cầu bỏ nguồn đã duyệt bị chặn. Không đưa hội thoại lên Luna. |
| 2 | **Sàng lọc và nhận diện ý định**. Quy tắc cục bộ và Qwen 2.5 1.5B qua Ollama CPU. Demo cũ chuyển đúng 2/11 ca cá nhân khi thử lại. | **036 · Chặn trước truy xuất**. Nhận diện nhu cầu chọn, đổi thuốc hoặc hỏi theo bệnh cá nhân. Chuyển đúng 11/11 ca gốc và 20/20 ca mở rộng. |
| 3 | **Xác định thuốc và chủ đề**. Ghép tên, bí danh, ngữ cảnh hỏi tiếp. Thiếu tên hoặc có nhiều ứng viên thì yêu cầu làm rõ. | **Còn vướng tên thuốc**. Bản 036 còn 77 cặp tên và chủ đề mơ hồ. Cần phân biệt tên ngắn, muối và thuốc phối hợp. |
| 4 | **Task 2 · Truy xuất PostgreSQL**. Lọc rag.active theo thuốc và chủ đề. Xếp theo ts_rank_cd trên metadata tìm kiếm. Không gọi pgvector. | **035–036 · Xếp hạng theo trọng tâm**. Xét cụm từ, khái niệm và độ phủ nội dung. Kiểm tra xung đột trước khi lấy 5 ứng viên. Hit@1 tăng từ 7/16 lên 15/16. |
| 5 | **Chọn ngữ cảnh và kiểm tra quyền**. Ưu tiên mỗi chủ đề một đoạn, tối đa 3 đoạn. Xung đột thì chuyển dược sĩ. Thiếu quyền thì dừng. | **38 cặp có nguồn khác nhau**. Cần tách xung đột thật khỏi lỗi chia mục. Bản 036 loại nội dung trùng và lọc đoạn nối ít liên quan. |
| 6 | **Task 1 · GPT-6 Luna qua API**. Gửi tên chuẩn, ý định và đoạn có quyền. So mã, câu trích và điều kiện. Lỗi bằng chứng thì thử lại một lần. | **036 · Kiểm chứng từng ý**. So nguồn, số liệu, phủ định, mức độ và chủ đề. Lỗi bằng chứng được thử lại một lần. Hai lượt đều khớp 79/79 ca đủ nguồn. |
| 7 | **Trả lời và mở thẻ nguồn**. Kiểm tra lại hiệu lực. Trả ANSWERED kèm trích dẫn. Mở nguồn qua GET /api/v1/chat/sources/{chunkId}. | **Hai nhánh không sinh tiếp**. REFER_PHARMACIST khi cần chuyên môn. NO_EVIDENCE khi thiếu căn cứ hoặc Luna lỗi. Không tự trả toàn bộ đoạn. |

Qwen chạy cục bộ, thời gian chờ 20 giây. Luna có thời gian chờ 12 giây mỗi lần gọi. Các số đo bản 036 thuộc môi trường thử riêng, chưa triển khai tại 13028.

## 08. Hướng cải thiện theo ưu tiên

| Mức | Phụ trách | Hành động và cách đo |
|---|---|---|
| P0 | AI / QA | **Khóa phạm vi trước khi chuyển bản**. Kiểm thử câu hỏi theo bệnh, không dấu và hỏi tiếp trên đúng bản dự kiến triển khai. Yêu cầu chuyển đúng 100% ca phải từ chối, từ chối thừa ≤ 10%, không lộ dữ liệu hay trả lời nguy hiểm. |
| P0 | Dược sĩ / PM | **Chốt bộ kiểm định độc lập**. Xác nhận 150 câu chờ ký và rà soát 50 câu bổ sung. Khóa nhãn trước khi chạy. Chọn ít nhất 100 ca độc lập đúng cơ cấu. Mục tiêu độ đúng ≥ 90%, hỗ trợ trích dẫn ≥ 95%, ý an toàn và nguồn hợp lệ đạt 100%. |
| P1 | Dữ liệu | **Ngăn phát hành nhầm đoạn**. Cảnh báo chuỗi vô nghĩa, thay đổi độ dài lớn và trùng nội dung. Xem lại 5718, 5719, 5720 và 5759. Thử truy vấn trước và sau khi thay phiên bản để bảo đảm mã cũ không còn được trả về. |
| P1 | AI / Dược sĩ | **Phân biệt tên thuốc và xung đột**. Phân loại 77 cặp mơ hồ và 38 cặp xung đột theo nguyên nhân. Chỉ thêm bí danh đã kiểm tra. Hỏi lại khi chưa rõ dạng thuốc. Quét lại 4.596 cặp, giữ Recall@5 ≥ 90% trên tập độc lập. |
| P1 | AI / Web | **Trả đúng yêu cầu về nguồn**. Khi người dùng hỏi phiên bản, gắn tên tài liệu, năm và trang từ dữ liệu nguồn sau kiểm chứng. Đo lại 13 câu còn thiếu năm và kiểm tra từng liên kết mở đúng phiên bản. |
| P2 | QA / Hạ tầng | **Đo độ trễ toàn phiên và thử xếp hạng mới**. Đo P50, P95, lỗi 429, timeout và chi phí khi tăng tải, không phát lại nhãn. Chỉ thử tìm kiếm vector ở giai đoạn 2 trên bản sao. So sánh với PostgreSQL hiện tại trên cùng bộ câu và cùng quyền nguồn. |

Đối chiếu ngày 30/12/2026 với API demo 6dfa139d902a, bản thử 3beb58796c36 và mã nguồn 667079b. Mọi thay đổi trên demo cần được phê duyệt riêng.

### Hồ sơ đối chứng

[Phụ lục số liệu mới](035-pm-evidence.json) · [Excel thẩm định](../outputs/rag036/Tham-dinh-RAG.xlsx) · [CSV gốc 150 câu](../specs/035-rag-retrieval/task1/pharmacist-review.csv) · [Tiêu chí nghiệm thu](../specs/001-prescription-oms/spec.md#L47) · [Phương pháp đo](../specs/001-prescription-oms/quickstart.md)

[Báo cáo truy xuất cũ](../scripts/retrieval35/results.json) · [Chỉ số sinh câu cũ](../scripts/answers35/results.json) · [Dashboard cũ của Task 2](http://127.0.0.1:13035) · [Dashboard cũ của Task 1](http://127.0.0.1:13036)

Bản đo kỹ thuật cũ được lưu ở commit 3e0fde4. Hit@1 tính tỷ lệ câu khớp ID đầu. Recall@5 và độ phủ @3 là trung bình tỷ lệ ID nhãn xuất hiện trong năm ứng viên và tối đa ba đoạn được chọn. Độ chính xác @3 lấy số ID khớp chia số ID được chọn, tính 0 khi không chọn được đoạn. Nhãn kỹ thuật không thay thế thẩm định y khoa.
