# Phương án

Tạo chỉ mục dẫn xuất trong schema rag của V2 local, sau 0006. Chỉ xét trang PDF 118–870 quyển 1
và 6–847 quyển 2 theo bản quét hiện có. Dựa vào dòng tên, tên quốc tế và các trường nhận dạng.
Tách theo đề mục. Tham chiếu phần văn bản nguyên gốc bằng trang và vị trí ký tự.
Không lấy nội dung của nguồn kế tiếp. Trường hợp thiếu mốc, OCR lỗi hoặc nghi trùng cần được rà soát.
Giữ nguyên luồng duyệt thủ công, kiểm tra truy cập và trích dẫn liên trang. Không thay đổi openFDA.
Kiểm thử trên DB tạm rồi áp dụng và đối soát localhost, bao gồm chạy lại.
