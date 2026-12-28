# Kế hoạch P3

Dùng dịch vụ phiên và lưu ảnh của Minh. Migration 0005 tách bản nháp có phiên bản khỏi đơn bán.
Kết nối PrescriptionDocumentReader với worker Windows 8045 qua secret của Compose.
Hiển thị rõ lỗi mô hình và cho gửi lại. Chỉ lưu khi đọc thành công. Dùng bộ đối chiếu
đã có với dav.catalog và dav.packages. Không nhầm giá kê khai với giá bán.
Kiểm thử pytest với dữ liệu giả lập, chạy ảnh phát triển qua GPU và hai vai trò trên trình duyệt.
