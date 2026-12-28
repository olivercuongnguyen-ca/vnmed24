# Đối soát ngày 25/12/2026

Supabase vnmed24 đã nâng từ 0001_foundation lên 0004_dav_catalog. Bản sao trước khi nâng nằm tại .local/vnmed24-before-005.dump trên máy nhập. Đã kiểm tra mục lục bằng pg_restore. Chưa thử khôi phục toàn bộ.

| Giai đoạn | Đợt | Dòng |
|---|---:|---:|
| Giá DAV gốc | 41 | 40.389 |
| OTC gốc | 6 | 5.248 |
| Thuốc | 20 | 19.132 |
| Quy cách kèm giá và nguồn | 21 | 20.480 |

88 đợt thành công. Dung lượng database ngay sau nhập là 111.933.107 byte. Giữ 10 thuốc mẫu ngoài danh mục. Vai trò vnmed24_api không đọc được dav_price_raw.

Trong 40.389 dòng giá, 4.328 dòng không còn hoạt động, 2.807 dòng có số đăng ký ngoài định dạng hỗ trợ, 11.592 dòng thiếu thông tin sản phẩm hoặc quy cách và 13 dòng lỗi ngày. Từ 21.649 dòng đạt bộ lọc, gộp 1.169 dòng theo thời điểm kê khai mới nhất. Có 11 thuốc khớp OTC duy nhất theo quy tắc hiện tại, 19.121 thuốc chưa xác định. Giá hiển thị là giá bán buôn dự kiến theo kê khai. Danh mục phản ánh tệp đã nhập, chưa có đồng bộ định kỳ.

Đã thử ngắt sau khi ghi dữ liệu đợt 2 trước commit trên PostgreSQL 16 riêng. Đợt 1 còn nguyên, đợt 2 rollback, danh mục chưa hiển thị. Chạy tiếp rồi chạy lại vẫn đủ 88 đợt. SQL, API và web trả cùng 268 kết quả khi tìm paracetamol.

## Kiểm thử và trạng thái kết nối

58 ca Python đạt, 4 bỏ qua do cần môi trường riêng cho kho và chat. Bộ kho riêng đạt 6/6. Hai ca Playwright đạt trên Edge với dữ liệu Supabase và tình huống API lỗi. Sau khi dựng lại container, máy local gặp sự cố DNS khi phân giải hostname pooler. Trang web trả HTTP 200, truy vấn danh mục trả 503 trong thời gian gián đoạn. Kiểm tra lại kết nối bằng GET /api/v1/medicines/stats qua cổng 3001. Không cần nhập lại dữ liệu khi mạng phục hồi.