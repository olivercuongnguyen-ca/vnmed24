# Nghiệm thu dự kiến · chưa chạy
1. Đối soát danh sách và dấu kiểm tệp của hai bản với vùng đích. Kiểm tra không lẫn dữ liệu riêng và bản Lab vẫn chạy được. So sánh trạng thái Git trước và sau.
2. Clone nhánh sản phẩm vào thư mục trống, không có Lab bên cạnh. Dùng DB và storage thử độc lập, nâng migration từ DB trống và từ bản V2 có dữ liệu giả. Cài worker bằng tài liệu và cấu hình tài nguyên riêng. Thử ready, extract, nearby, embed, PDF, tóm tắt, thiếu token và lỗi kết nối.
3. Chạy Pytest cho toàn bộ V2. Lập ma trận kết quả riêng cho từng dòng contracts/oms.md với người đúng quyền, sai quyền, người mua khác, thiếu phiên và lỗi trạng thái. Thử hai khách đồng thời mua số tồn cuối, gửi lặp, sửa báo giá sau xác nhận, hủy khi đang xuất, quyết định hoàn lặp. Đối chiếu tiền, tồn và sự kiện trước sau.
4. Build TypeScript và Vite. Chạy Playwright theo các vai trò từ gửi ảnh và nháp cũ đến hoàn thành, từ chối, hủy và hoàn. Kiểm tra riêng hai màn hình Lab sau gỡ import vòng.
5. Thử worker thật với ảnh giả và văn bản phân biệt ở 1, 2, 4, 8 yêu cầu đồng thời. Ghi cấu hình máy, model, số mẫu, p50, p95, thông lượng, tỷ lệ 429, lỗi và timeout theo tác vụ. Kiểm tra phục hồi sau tải. Tách số liệu giả lập.
6. Thử thêm, sửa, đổi tên và xóa trên bản sao kiểm thử. Xác nhận đồ thị mới đúng vùng, hiển thị offline, không mất bản cũ khi lỗi. Kiểm tra báo cáo năm nhóm và so sánh vòng import.
7. Trước push kiểm tra file cho phép, bí mật, bản quyền tài nguyên và lịch sử commit. Sau push đối chiếu SHA GitHub với bản đã thử, kiểm tra diff PR, trạng thái CI và chạy lại từ clone remote.
