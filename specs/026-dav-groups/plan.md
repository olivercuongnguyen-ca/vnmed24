# Phương án thử nghiệm cục bộ

1. Tạo PostgreSQL thử nghiệm riêng bằng cấu trúc DAV v2. Nạp bản nguồn đã kiểm checksum bằng bộ nhập hiện hành. Đối chiếu toàn bộ mã sản phẩm và SKU với CSV đợt 1. Lưu dữ liệu nhóm, nhãn đối soát và trạng thái giá bổ sung trong bảng riêng liên kết bằng mã ổn định. Hủy giao dịch nếu sai mã, số lượng, liên kết hoặc giá. Không ghi vào Supabase hay DB review28.
2. Xác minh thứ tự router. Hiện app.main đăng ký API v1 trước router medicines cũ cùng đường dẫn. Thêm GET /api/v1/medicines/groups và /groups/{registration} trước tuyến ID động, dùng đúng nguồn DAV v2. Lọc trước khi gom và phân trang, sắp xếp ổn định theo tên rồi SĐK. Trả 404 khi thiếu nhóm, 503 khi lỗi nguồn. Giữ hợp đồng API cũ, bổ sung trạng thái giá cho trang chi tiết khi bật dữ liệu mới.
3. Bật tra cứu nhóm trên môi trường thử nghiệm. Trang chi tiết phải kiểm tra trạng thái trước khi định dạng giá. Không thay đổi luồng khớp đơn, AI hoặc kho.
4. Nghiệm thu số liệu, UI và hồi quy API. Quay lui bằng cách trả giao diện về nguồn cũ và dừng môi trường thử nghiệm. Trước khi công bố cần xác minh sự khác biệt giữa schema Supabase hiện tại và v2, duyệt chuyển đổi và phương án sao lưu riêng.
