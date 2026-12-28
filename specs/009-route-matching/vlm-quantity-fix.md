# Sửa lỗi đọc số lượng từ ảnh đơn

Đã duyệt. Phạm vi là bản nháp sau VLM và dữ liệu chuyển sang tra cứu DAV.

Người kiểm tra đơn cần phân biệt hàm lượng, đường dùng và số lượng cấp. Không sinh liều dùng. Không lấy số từ ghi chú, lịch uống hoặc dòng lân cận. Chỉ hiển thị số lượng ở mục SL riêng khi có bằng chứng trên cùng dòng thuốc. Nếu thiếu hoặc không rõ, để trống và cho phép tra cứu theo tên, hàm lượng.

## Kế hoạch
- [x] T004 Tách trường và xác minh SL bằng OCR cục bộ theo tọa độ.
- [x] T005 Tách theo hàng STT trong bảng, giữ tên xuống dòng và hàm lượng phối hợp. Đơn có ghi chú chỉ lấy đường dùng.
- [x] T006 Kiểm tra 3 bố cục giả lập, DAV, hồi quy trình duyệt.

## Nghiệm thu

- PANACTOL 500mg có SL 10 Viên và ghi chú sáng, chiều. Chỉ hiện SL 10 viên, không ghép lịch uống vào dạng thuốc.
- PARACETAMOL 250mg có ghi chú Uống và SL trống. Giữ Uống là đường dùng, không thêm 1 viên, không gửi số lượng sang DAV.
- NƯỚC MUỐI SINH LÝ 0,9% có SL 1 Lọ. Giữ đúng SL của riêng dòng này.
- Kiểm tra cả trường hợp mô hình trả số lượng thiếu căn cứ hoặc chép lịch uống vào dạng thuốc. Đối chiếu phản hồi API, văn bản và yêu cầu tra cứu.


## Kết quả ngày 25/12/2026

Build giao diện đạt, 76 bài Python và 11 bài Edge đạt. Đã chạy VLM và API 8044 với ba ảnh giả lập dựng theo bố cục trong hội thoại. Không dùng trực tiếp ảnh gốc. PARACETAMOL 250mg có đường dùng Uống, quantity null. Hai dòng bên cạnh có 10 viên và 1 lọ. Mẫu ghi chú tách 2 thuốc. Mẫu bảng tách 4 thuốc, kể cả khi ép kết quả đầu gộp hàng. Trên bảng giả lập thu nhỏ, Telmida 40 và Domecor Plus khớp, Kacetam có nhiều lựa chọn, Ciprofibrate-Sa Farma chỉ có gợi ý. Một số SL để trống trên ảnh nhỏ.
