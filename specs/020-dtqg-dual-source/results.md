# Kết quả local 28/12/2026

Bản 2018 có 1668 trang. Bảy trang không còn chữ sau chuẩn hóa gồm 4, 6, 38, 98, 100, 1498, 1667. Chỉ tách chuyên luận trong vùng 101–1496. Văn bản thô và văn bản chuẩn hóa lưu tại .local/2018.jsonl. Dùng thứ tự văn bản PDF và các mốc đề mục. Chưa xác minh thủ công toàn bộ thứ tự cột và độ bao phủ chuyên luận.

| Chỉ số | Kết quả |
|---|---:|
| Chuyên luận 2018 nhận diện tự động | 684 |
| Trong đó cần xem lại tên hoặc ranh giới | 124 |
| Trang và chuyên luận 2022 giữ lại | 1838 / 730 |
| Đoạn từ 2018 | 12521 |
| Đoạn bổ sung từ 2022 | 2396 |
| Đoạn cũ ngừng truy xuất, giữ lịch sử | 10 |
| Hàng chờ kể cả đề mục tham khảo | 14927 |
| Nguồn chatbot đang hoạt động sau chuyển | 0 |

So sánh theo đề mục rồi gán kết quả cho từng đoạn. 246 trùng chữ sau chuẩn hóa khoảng trắng, 7480 khác, 2676 chưa ghép được bản 2022, 2396 chưa ghép được bản 2018, 1666 có cảnh báo OCR hoặc ranh giới, 453 chưa rõ liên kết. Các con số phản ánh so khớp tự động, không chứng minh tương đương chuyên môn.

Bốn đoạn vượt giới hạn giữ nguyên nguồn nhưng để trống ô biên tập gồm Voriconazol, Arsenic trioxyd, Foscarnet natri, Delamanid. Hai bản lịch sử #11 và #15 đánh dấu sai chủ đề.

## Lô đầu theo tên và đề mục

| Tên tìm kiếm | Số đoạn 2018 có ứng viên / tổng | Ghi chú |
|---|---:|---|
| Ibuprofen | 20/20 | PDF 786–788 đối chiếu quyển 2 trang 6–8 |
| Paracetamol | 23/24 | Xem ảnh gốc 2022 do có cảnh báo |
| Amoxicilin | 21/22 | Kiểm tra mục chưa ghép |
| Cetirizin hydroclorid | 13/14 | Tên OCR 2022 có sai khác |
| Loratadin | 13/15 | Kiểm tra hai mục chưa ghép |
| Omeprazol | 17/18 | Kiểm tra mục chưa ghép |
| Metformin | 18/19 | Tên dạng muối khác, cần xác minh liên kết ATC |
| Amlodipin | 14/15 | Kiểm tra mục chưa ghép |
| Atorvastatin | Không có chuyên luận riêng 2018 được nhận diện | Tham chiếu nhóm ức chế HMG-CoA trang 285–289 và 23 đoạn 2022 |
| Salbutamol | 21/22 và 15/17 | Tách hô hấp và sản khoa |

## Kiểm tra

- Backend 170 đạt, 9 bỏ qua. Có cảnh báo thư viện FastAPI TestClient.
- Build TypeScript và Vite đạt. Edge mở hai nguồn Ibuprofen và tải ảnh gốc thành công.
- DB thử kiểm tra quyền, lưu nháp, sửa đồng thời, nhãn sai, xác minh, xuất bản, trích dẫn và thu hồi bằng nội dung giả lập.
- Hạ và nâng migration trên DB test. Phục hồi bản sao 0010 ở database riêng cho 10 nguồn và 730 chuyên luận.
- Chạy lại chuyển nguồn giữ đúng 14927 khóa riêng biệt. Chưa nghiệm thu chuyên môn hoặc SC-02/03/04.
