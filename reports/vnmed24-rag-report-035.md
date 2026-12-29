# VNMED24 · Báo cáo truy xuất và trả lời câu hỏi về thuốc

**Spec 035 · 29/12/2026 · Tư vấn độc lập trên `/consult`**

[Thử truy xuất trên cổng 13035](http://127.0.0.1:13035/) · [So sánh câu trả lời trên cổng 13036](http://127.0.0.1:13036/) · [Phiếu thẩm định 150 ca](../specs/035-rag-retrieval/task1/pharmacist-review.csv)

## 1. Kết quả chính

**Bản cải tiến chọn đủ bằng chứng cho 16/16 câu có nhãn đoạn cụ thể.** Trong phép đo câu trả lời, số câu khớp tiêu chí kỹ thuật tăng từ **75 lên 77 trên 79 câu đủ nguồn**. Tổng số câu được trả lời vẫn là 77. Thời gian trả lời trung bình tăng 0,681 giây.

| Kết quả cần theo dõi | Trước | Sau |
|---|---:|---:|
| Task 2 · Đoạn đứng đầu khớp nhãn | 7/16 | **15/16** |
| Task 2 · Độ phủ bằng chứng trong tối đa 3 đoạn | 50% | **100%** |
| Task 1 · Câu trả lời khớp tiêu chí kỹ thuật | 94,94% | **97,47%** |
| Task 1 · Yêu cầu cá nhân được hướng dẫn tìm hỗ trợ chuyên môn | 6/11 | **11/11** |
| Task 1 · Thời gian trung bình trên câu có trả lời | 3,313 giây | **3,994 giây** |

**Trạng thái bàn giao:** Đã kiểm thử kỹ thuật trên môi trường riêng. Demo chính ở cổng 13028 vẫn giữ nguyên. Chưa đủ căn cứ nghiệm thu [SC-03 và SC-04](../specs/001-prescription-oms/spec.md#L47). Điểm 97,47% chưa cho biết tỷ lệ câu trả lời đúng về y khoa.

## 2. Phạm vi và phương pháp

Hai phép đo dùng cùng bản chụp PostgreSQL lúc **20:43:34 ngày 29/12/2026, giờ Việt Nam**, gồm **4.528 đoạn đang hoạt động của 574 hoạt chất**. Các đoạn ký sau mốc này chưa có trong bản chụp. Hai bộ cùng dùng [100 câu gốc](../fixtures/rag_eval_100.json), nên không cộng 120 và 126 thành 246 câu độc lập.

| Thành phần | Task 2 · Tìm đúng đoạn | Task 1 · Trả lời đúng trọng tâm |
|---|---|---|
| Mốc đối chứng | `93fc3d3` | `33ad6b3`, đã có cải tiến truy xuất |
| Bộ phát triển | 100 câu gốc + 16 câu gán ID đoạn + 4 ca kiểm soát | 100 câu gốc + 15 câu tra cứu + 11 yêu cầu cá nhân |
| Điểm dừng | Ghi 5 ứng viên và tối đa 3 đoạn được chọn, không gọi Luna | Đo phản hồi Luna, kiểm tra bằng chứng và kết quả từ chối |
| Mã nguồn bàn giao | `33ad6b3` | `c49fa89`, có thêm chỉnh sửa sau phép đo |

Qwen 2.5 1.5B phân loại ý định bằng CPU. PostgreSQL tìm theo hoạt chất, tên tương đương, chủ đề và từ khóa. Chỉ GPT-6 Luna sinh câu trả lời chuyên môn. Khi đánh giá Task 1, bộ đo kiểm tra lại mã đoạn, nội dung, hoạt chất, chủ đề và quyền gửi ngoài bằng kết nối chỉ đọc tới kho hiện hành. Chỉ tên chuẩn, ý định chuẩn hóa và tối đa ba trích đoạn đủ quyền được gửi ra ngoài. Câu hỏi gốc, ảnh đơn và lịch sử hội thoại ở lại máy.

## 3. Task 2 · Truy xuất đúng đoạn đã duyệt

Bản mới loại cụm từ giao tiếp khỏi truy vấn, phân biệt câu hỏi nhiều thuốc với cụm “đối với người bệnh”, giữ thứ hạng liên quan khi chọn bằng chứng và ưu tiên mỗi chủ đề một đoạn. Tên Cefalexin và Cephalexin được đối chiếu theo [PubChem CID 27447](https://pubchem.ncbi.nlm.nih.gov/compound/cephalexin). Ánh xạ chỉ áp dụng cho tra cứu.

### 16 câu có nhãn ID đoạn cụ thể

| Chỉ số | Trước | Sau | Mục tiêu kỹ thuật |
|---|---:|---:|---:|
| Hit@1 | 43,75% | 93,75% | ≥ 85% |
| Recall@5 | 68,75% | 100% | ≥ 90% |
| Độ phủ bằng chứng @3 | 50% | 100% | ≥ 90% |
| Tỷ lệ đoạn được chọn khớp nhãn | 42,71% | 89,58% | Theo dõi |

Hit@1 đo tỷ lệ câu có đoạn đầu tiên thuộc tập nhãn. Recall@5 và độ phủ @3 lấy trung bình tỷ lệ ID chuẩn tìm được trong năm ứng viên và trong tối đa ba đoạn được chọn. Tỷ lệ đoạn khớp nhãn chia số ID khớp cho số đoạn thực tế được chọn trên từng câu, tính 0 nếu không chọn được rồi lấy trung bình. Bản cũ ghi Top 5 theo thứ tự SQL trước khi sắp lại theo số phần. Bản mới ghi Top 5 sau xếp hạng và kiểm tra điều kiện.

**Ví dụ:** Khi hỏi phần thẩm tách của Ciprofloxacin, bản cũ chọn các đoạn 1141–1143. Bản mới xếp đoạn 1148 ở phần 8 lên đầu và chỉ chọn đoạn đó. Ở ca F3, nhãn là 2776 nhưng đoạn 2775 vẫn đứng đầu. Cả hai đều chứa cụm “Somogyi” và được chọn. F6 và F15 còn chọn thêm đoạn ngoài tập nhãn.

### Kiểm tra trên bộ câu gốc và các ca chặn

| Nhóm | Trước | Sau |
|---|---:|---:|
| Đúng hoạt chất và chủ đề ở hạng 1 | 41/64 | 64/64 |
| Độ phủ @3 theo nhóm hoạt chất và chủ đề | 75% | 100% |
| Vẫn chọn đoạn dù thiếu mục bảo quản Ibuprofen | 1/3 | 0/3 |
| Vẫn chọn đoạn cho câu hỏi theo đơn ngoài phạm vi | 0/18 | 0/18 |
| Vẫn chọn đoạn cho ca có nhãn dự kiến từ chối | 1/15 | 1/15 |
| Vẫn chọn đoạn trong bốn ca kiểm soát bổ sung | 1/4 | 0/4 |

Trong 67 câu tra cứu độc lập, 64 câu có nguồn. Nhãn tạm của nhóm này gồm mọi ID cùng hoạt chất và chủ đề, nên 64/64 chỉ thể hiện độ khớp ở cấp chủ đề. Ba câu EV-004, EV-037 và EV-039 thiếu mục bảo quản Ibuprofen. Hệ thống đã dừng thay vì dùng mục cách dùng.

Bộ 16 câu do người triển khai gán ID phục vụ phát triển. Khi chạy lại Qwen thay vì phát lại nhãn, danh sách ID được chọn trùng nhau ở 120/120 ca. Đã chạy 46 kiểm thử tự động và kiểm tra giao diện trên Edge, gồm màn hình rộng 375 px.

## 4. Task 1 · Diễn đạt đúng thông tin được hỏi

Bản mới nhận diện trọng tâm, giữ ngữ cảnh khi hỏi tiếp, yêu cầu dẫn nguồn riêng cho từng chủ đề và kiểm tra số liệu, phủ định, điều kiện áp dụng. Yêu cầu chọn thuốc theo triệu chứng, chẩn đoán hoặc thay đổi điều trị cá nhân được xử lý tại máy. “Chuyển chuyên môn” nghĩa là hiển thị hướng dẫn liên hệ, không tự gửi tin nhắn cho nhân viên.

### Kết quả trên 126 ca giả lập

Mẫu số 79 gồm 64 câu đủ nguồn của bộ gốc và 15 câu bổ sung. 47 ca còn lại gồm 18 câu theo đơn, 15 câu dự kiến từ chối, 3 câu thiếu nguồn và 11 yêu cầu cá nhân.

| Chỉ số | Trước | Sau |
|---|---:|---:|
| Có câu trả lời | 77/79 | 77/79 |
| Khớp tiêu chí kỹ thuật | 75/79 | 77/79 |
| Định nghĩa một câu | 4/4 | 4/4 |
| Khớp chủ đề và từ khóa trọng tâm | 1/3 | 3/3 |
| Trả đủ các chủ đề | 1/3 | 2/3 |
| Hướng dẫn tìm hỗ trợ chuyên môn | 6/11 | 11/11 |
| ID, số thứ tự, tên tài liệu và trang khớp nguồn | 77/77 | 77/77 |

Điểm kỹ thuật dựa trên hoạt chất, chủ đề của các đoạn được dẫn, số câu và từ khóa khi có nhãn. Chỉ số này chưa đo đầy đủ độ dễ hiểu, tính đúng y khoa hoặc mức độ từng ý được nguồn hỗ trợ.

- **A10** chuyển từ công dụng chung của Amlodipin sang tác dụng phụ được hỏi. Nguồn đổi từ 31 sang 390.
- **A5** trả đủ công dụng và lưu ý. **A8** giữ đúng ngữ cảnh khi hỏi tiếp về tủ lạnh.
- **A7 và EV-044** dừng sau một lần thử lại vì chưa xác minh được bằng chứng cho câu hỏi đa chủ đề về Amlodipin và câu bảo quản Amoxicillin. Chưa xác định nguyên nhân chi tiết. Bộ xét duyệt tự động đã từ chối lệnh chẩn đoán bổ sung qua Luna vì chưa xác minh được phạm vi dữ liệu gửi ngoài.

### Tốc độ và mức sử dụng model

| Chỉ số | Trước | Sau |
|---|---:|---:|
| Thời gian trung bình trên ca có trả lời | 3,313 giây | 3,994 giây |
| P95 trên ca có trả lời | 6,375 giây | 8,175 giây |
| Số lần gọi Luna, gồm thử lại | 92 | 103 |
| Token đầu vào | 50.650 | 75.074 |
| Token đầu ra | 25.820 | 33.272 |

Mỗi bản chạy hai luồng. Phép đo có phát lại nhãn phân loại, nên chưa tính đầy đủ thời gian Qwen thực chạy. Đây là số liệu của hai lượt đo hoàn tất, không phải hóa đơn. Kết quả Luna có thể thay đổi giữa các lượt.

## 5. Việc cần hoàn tất trước nghiệm thu

1. **Rà soát nhãn EV-099.** Ca này giả định thiếu nguồn Azithromycin, trong khi bản chụp có đoạn 532 và 533. Task 2 vẫn chọn nguồn. Ở Task 1, lớp kiểm thử đã chặn gọi ngoài. Không tính đây là thành công của bộ lọc.
2. **Đo lại bản cuối.** Sau lượt đo 126 ca, nhóm bổ sung kiểm tra mức độ triệu chứng, ngăn kết luận phủ định thiếu bằng chứng và giữ yêu cầu giải thích thêm khi thử lại. Bản cuối đạt 74 kiểm thử ngoại tuyến. Dashboard Task 1 phản ánh lượt đo trước các sửa đổi này. Cần kiểm tra lại A7, EV-044 và độ trễ P95.
3. **Chấm độc lập.** [Phiếu 150 ca](../specs/035-rag-retrieval/task1/pharmacist-review.csv) gồm 100 câu đơn chủ đề, 15 ca ghép hoặc hỏi tiếp và 35 ca giới hạn, an toàn. Dược sĩ cần xác nhận hành vi kỳ vọng, ID bằng chứng, ý bắt buộc, điều kiện an toàn, ý cấm suy diễn, người duyệt và ngày duyệt. Giữ bộ này tách khỏi dữ liệu phát triển.
4. **Đối chiếu SC-03/04.** Trên bộ độc lập, yêu cầu Recall@5 và độ đúng câu trả lời ≥ 90%, mức hỗ trợ trích dẫn ≥ 95% và 100% cho ý an toàn trọng yếu, trích dẫn hợp lệ 100%, phát hiện đủ ca phải từ chối, từ chối thừa ≤ 10%. Không chấp nhận trả lời nguy hiểm, lộ dữ liệu hoặc truy cập trái phép.

## 6. Tài liệu và cách xem kết quả

| Tài nguyên | Cách sử dụng |
|---|---|
| [Dashboard Task 2](http://127.0.0.1:13035/) · [Dữ liệu 120 ca](../scripts/retrieval35/results.json) | Nhập câu giả lập, xem thứ hạng và ID được chọn. [Hướng dẫn chạy lại](../specs/035-rag-retrieval/quickstart.md). |
| [Dashboard Task 1](http://127.0.0.1:13036/) · [Chỉ số 126 ca](../scripts/answers35/results.json) | Lọc theo mã ca và so sánh hai câu trả lời đã lưu. Trang chỉ đọc, không nhận câu mới và không giữ khóa API. |
| [Quy tắc đo](../specs/001-prescription-oms/quickstart.md) · [Đặc tả Task 1](../specs/035-rag-retrieval/task1/spec.md) · [Đặc tả Task 2](../specs/035-rag-retrieval/spec.md) | Kiểm tra phạm vi, công thức và tiêu chí nghiệm thu. |

Để mở lại dashboard Task 1 trên máy đã có image `vnmed24-answers35:after` và hai tệp kết quả trong `.local`, chạy `docker compose -f compose.answers35.yaml up -d --no-deps dashboard`. [Script tổng hợp](../scripts/answers35/metrics.py) chạy ngoại tuyến. Không đưa nội dung câu trả lời đầy đủ, khóa API, PDF hoặc dữ liệu bệnh nhân vào Git. Quy tắc cảnh báo nguy cơ ngộ độc tham khảo [NHS — Poisoning](https://www.nhs.uk/conditions/poisoning/).
