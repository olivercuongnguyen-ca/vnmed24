# Triển khai
Ép num_gpu bằng 0 khi gọi Ollama. Tách trường hợp thiếu quyền, thiếu cấu hình và lỗi nhà cung cấp ở lớp trả lời. Giữ hợp đồng kết quả hiện có với NO_EVIDENCE khi không thể trả lời. Không sửa quyền duyệt chuyên môn. Kiểm tra bằng mock ngoại tuyến, ollama ps, Edge và bộ 100 câu trên review28.
