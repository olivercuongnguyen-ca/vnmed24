# Luồng xử lý
Web gửi câu nguyên văn và tên thuốc, chủ đề từ câu trả lời gần nhất đến API local. Qwen trên Ollama chỉ trả nhãn ràng buộc, không tạo tên thuốc, không cấp quyền. Đối chiếu tên với rag.active và áp dụng giới hạn an toàn độc lập. Dự phòng theo quy tắc khi mất kết nối. Chỉ chuyển nhãn quy chuẩn tới bộ sinh hiện có. Không lưu hội thoại vào DB.
Kiểm tra API cũ, đa ý định, bỏ nguồn, mất kết nối, đổi chủ đề và xóa ngữ cảnh trong trình duyệt.
