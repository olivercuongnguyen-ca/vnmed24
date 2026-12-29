# Tích hợp demo

Giữ truy xuất PostgreSQL của LocalRag. Trường metadata.external_allowed chỉ nhận true kiểu boolean trên phiên bản chunk đang hoạt động, mặc định false. Không cần sửa lược đồ, không thay đổi bản đã ký. Kiểm tra lại trước và sau khi gọi dịch vụ. API nhận câu đã xử lý ngữ cảnh từ giao diện, trả thêm chủ đề và nguồn sinh. Chuyển CIT sang số tham chiếu trên web.

Dùng OpenAIGroundedGenerator giới hạn gpt-6-luna, không tự chuyển model. Thử ngoại tuyến, thử mẫu tổng hợp và đo 100 ca tách biệt với dữ liệu người dùng. Chỉ cập nhật API và web review28.
