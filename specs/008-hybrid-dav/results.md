# Đối soát ngày 25/12/2026
Chat và ảnh sau xác nhận ở 8044 dùng PostgreSQL DAV local cổng 5438. BGE-M3 đã lập chỉ mục 15.373 tên khác nhau. Đối chiếu trực tiếp và kiểm thử trình duyệt trên hai dòng văn bản từ ảnh giao diện. VLM được chạy riêng với ảnh đơn giả lập SYN-000-p1.
- Sodium Chloride 0,9% 2 chai trả 34 nhóm trong bộ DAV hiện có. VN-22341-19 có sáu kê khai, bốn nhóm. Chọn bản 16.500 đồng/chai trả đúng giá.
- Nước muối sinh lý 0,9%, NaCl 0,9% và Natri clorid 900mg/100ml khi chỉ định 1 lọ trả 4 kết quả, không có chai truyền tĩnh mạch.
- Betmga 50mg gợi ý Betmiga 50 mg để đối chiếu, không tự xác nhận.
- Build giao diện thành công. 71 kiểm thử Python đạt với DAV_CHECK và DEMO_INTEGRATION, 9 kiểm thử trình duyệt Edge đạt.
Chưa đánh giá độ chính xác lâm sàng hoặc độ phủ mọi tên thuốc. Không đổi dữ liệu DAV và không dùng LLM để quyết định thay thuốc.


## Kiểm tra 25/12/2026
81 bài Python và 12 bài Edge đạt. Tải ảnh giả lập layout0.png trực tiếp trên 8044, không sửa văn bản. /extract và /check trả 200. Paracetamol 250 mg có quantity null, chỉ đối chiếu Hapacol 250, Nilcox Baby 250 mg và Paracetamol STADA 250 mg. Panactol 500 mg không khớp, không gợi ý Codein. NaCl dùng ngoài 1 lọ hiện 4 quy cách để đối chiếu.
