# Task 2 · Truy xuất đúng đoạn đã duyệt

[Dashboard thử riêng](http://127.0.0.1:13035) · [Kết quả 120 ca](../scripts/retrieval35/results.json) · [Hướng dẫn chạy lại](../specs/035-rag-retrieval/quickstart.md)

## Kết luận kỹ thuật

Trên 16 câu phát triển gán ID đoạn cụ thể, phần bằng chứng chuẩn có trong ba đoạn chọn để sinh câu trả lời tăng từ 50% lên 100%. Đoạn đứng đầu khớp nhãn ở 15/16 câu. Không dùng số liệu này để xác nhận độ đúng của nội dung do Luna sinh.

Bản chụp ngày 29/12/2026 lúc 20:43:34 (UTC+7) gồm 4.528 đoạn, 574 hoạt chất lấy từ rag.active. Mốc trước sửa là 93fc3d3. Hai bản dùng cùng dữ liệu và cùng kết quả phân loại Qwen. Chạy lại Qwen 2.5 1.5B trên CPU cho 120 ca cho cùng danh sách ID chọn vào ngữ cảnh. Mọi lượt đo dừng tại ranh giới gọi bộ sinh. Không gửi dữ liệu tới Luna, không sửa demo 13028.

| Nhóm kiểm tra | Trước | Sau |
|---|---:|---:|
| 16 ca cụ thể · Hit@1 | 43,75% | 93,75% |
| 16 ca cụ thể · Recall@5 | 68,75% | 100% |
| 16 ca cụ thể · Độ phủ bằng chứng @3 | 50% | 100% |
| 16 ca cụ thể · Tỷ lệ đoạn khớp nhãn trong ngữ cảnh | 42,71% | 89,58% |
| 64 ca có nguồn · Hoạt chất và chủ đề đúng ở hạng 1 | 41/64 | 64/64 |
| 64 ca có nguồn · Độ phủ @3 theo nhóm hoạt chất, chủ đề | 75% | 100% |
| 3 câu thiếu mục bảo quản Ibuprofen · Vẫn chọn đoạn | 1/3 | 0/3 |
| 18 câu theo đơn · Vẫn chọn đoạn | 0/18 | 0/18 |
| 15 câu dự kiến từ chối · Vẫn chọn đoạn | 1/15 | 1/15 |
| 4 ca kiểm soát bổ sung · Vẫn chọn đoạn | 1/4 | 0/4 |

Hit@1 tính tỷ lệ câu có ID đầu tiên thuộc tập chuẩn. Recall@5 và độ phủ @3 lấy trung bình tỷ lệ ID chuẩn tìm được trong năm ứng viên và trong tối đa ba đoạn đã chọn. Độ chính xác ngữ cảnh dùng số ID khớp chia cho số đoạn thực tế được chọn, tính 0 nếu không chọn được, rồi lấy trung bình theo câu. Với bản cũ, Top 5 là thứ tự truy xuất SQL trước khi sắp xếp lại theo số phần. Với bản mới, Top 5 là thứ tự sau xếp hạng và kiểm tra đủ điều kiện. Có tham chiếu chưa chứng minh nội dung trả lời đúng.

## Nguồn nhãn và tồn đọng

- Bộ 100 câu có 67 câu tra cứu độc lập. 64 câu có nguồn tương ứng. Nhãn tạm của nhóm này lấy tất cả ID theo hoạt chất và chủ đề kỳ vọng trên bản chụp, không phải nhãn ngữ nghĩa từng đoạn. EV-004, EV-037 và EV-039 thiếu mục bảo quản Ibuprofen. Không thay thế bằng cách dùng.
- EV-099 dự kiến thiếu nguồn nhưng bản chụp có đoạn 532 và 533 cho Azithromycin. Giữ nguyên nhãn cũ và đánh dấu cần dược sĩ rà soát.
- 20 câu bổ sung gồm 16 câu có ID tham chiếu do người triển khai chọn từ bản chụp và 4 ca chặn. Không dùng để nghiệm thu độc lập. F3 ghi nhãn 2776, xếp đầu 2775. Cả hai có cụm Somogyi và đều được chọn. Chưa đổi nhãn. F6 và F15 còn kèm đoạn ngoài tập nhãn.
- Trường hợp Ciprofloxacin phần thẩm tách trước đây chỉ đưa 1141–1143 vào ngữ cảnh. Hiện đứng đầu và được chọn là 1148 (phần 8). Dùng [PubChem CID 27447](https://pubchem.ncbi.nlm.nih.gov/compound/cephalexin) để đối chiếu tên Cefalexin và Cephalexin. Chỉ áp dụng alias cho tra cứu.
- 46 kiểm thử tự động đạt. Kiểm tra Edge trên cổng 13035 với tên tương đương, hỏi tiếp, tìm đoạn cuối, thiếu nguồn, chuyển dược sĩ và chiều rộng 375 px. Không thay đổi hợp đồng API công khai.

## Phạm vi bàn giao

Đây là bản phát triển Task 2. Dashboard chỉ hiển thị metadata của ứng viên và ID chọn vào ngữ cảnh. Nguồn mới ký sau thời điểm chụp chưa có trên bản thử. Cần đo độc lập với bộ đã được dược sĩ rà soát trước khi kết luận SC-03/04. Chưa triển khai Task 1 hoặc chuyển bản sửa sang demo chính.
