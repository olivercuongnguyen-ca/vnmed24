# Phương án P5

Dùng pytest, LocalRag và worker hiện hữu. Chặn ghi nếu kết nối không trỏ đúng vnmed24_test. Dùng bộ văn bản hư cấu có nhãn kỳ vọng cố định, không chứa hướng dẫn điều trị. Tách chạy ngoại tuyến khỏi lần tích hợp BGE thật. Kiểm tra kích thước vector và đường truy xuất thực tế để tránh nhầm kết quả dự phòng với kết quả vector.

Ghi nhận từng ca theo mã, trạng thái, đoạn kỳ vọng và đoạn thực tế. Đo riêng mức đúng của nguồn, không chấm chuyên môn. Kiểm tra SQL trong luồng hỏi đáp để phát hiện truy cập ngoài phạm vi. Trên localhost chỉ đọc số liệu và thử từ chối khi thiếu căn cứ. Nếu phát hiện lỗi nghiệp vụ, ghi ca tái hiện và đề xuất riêng.

Rủi ro chính là kết quả giả lập tốt nhưng dữ liệu OCR thực có lỗi. Chỉ đánh giá nguồn thật khi có nội dung và đáp án tham chiếu do dược sĩ duyệt.
