# Kiểm tra demo · 25/12/2026

## P1.1 · Chat và ảnh đơn giả lập

- Đã nối webcam, tệp JPEG/PNG → Qwen3-VL local → bản nháp chỉnh sửa → xác nhận → tra cứu một lần cho cả danh sách → hỏi tiếp từng thuốc. Cả hai vai trò chỉ thấy trạng thái, giá theo đơn vị và thông tin sản phẩm. Mã SKU dùng nội bộ. Nếu không khớp, cần kiểm tra lại dòng, không tự thay bằng thuốc khác.
- Kiểm thử 1.000 SKU theo giá và trạng thái kho. 5/5 kịch bản Playwright trên Edge, gồm camera mô phỏng và từ chối quyền. Chưa xác minh webcam vật lý. Đã thử API thật với SYN-000-p1, lần đầu PNG 2,59 giây, lần kế tiếp JPEG 0,91 giây khi model đã mở. Đây là hai quan sát riêng, không phải cam kết độ trễ.
- 19/19 kiểm thử VLM P0 đạt. Dùng ba trường tên, hàm lượng và dạng bào chế trên cùng 110 trang phát triển, 265 dòng, chấm theo thứ tự với chuẩn hóa Unicode, khoảng trắng và chữ hoa thường. Tính lại từ đầu ra thô P0 để so sánh cùng ba trường. Phép đo này không dùng tiêu chí sáu trường hay loại toàn trang khi sai kiểu số lượng như báo cáo 003.

| Kết quả phát triển | P0 | Bản rút gọn thử nghiệm | P1.1 đang chạy |
|---|---:|---:|---:|
| Tên thuốc | 219 | 213 | 227 |
| Hàm lượng | 255 | 259 | 261 |
| Dạng bào chế | 247 | 234 | 253 |
| Dòng đúng cả ba trường | 201 | 186 | 216 |
| Trang đúng tất cả các dòng | 68 | 61 | 75 |
| Trung bình trích xuất, giây | 1,771 | 1,036 | 1,062 |
| P95 trích xuất, giây | 3,516 | 1,906 | 1,953 |

Chỉ tính thời gian model trích xuất, không gồm nạp model, định vị vùng hay xác nhận. Bản được chọn 12a13060938c dùng JSON Schema, bảo toàn hậu tố tên, phân biệt cột hàm lượng và dạng thuốc với số lượng. Bản 71f3417ae258 bị loại do giảm độ đúng. Kết quả local ở `.local/vlm/chat-bench`. Tên thuốc đúng 85,66%, chưa đạt 95%. Chưa chạy tập đánh giá độc lập, chưa xử lý ảnh thật. Giữ bước xác nhận bắt buộc.

## Kết quả lịch sử trước P1.1

[Hướng dẫn chạy và duyệt](../../docs/demo-chat-local.md)

- 33/33 kiểm thử Python đạt khi bật MOCK_CHECK và DEMO_INTEGRATION. Build React đạt. Playwright trên Edge đạt 1/1 kịch bản gồm lựa chọn SKU, hỏi tiếp, từ chối giao dịch, đổi vai trò và màn hình nhỏ.
- Đối soát giá và tồn khả dụng trên 1.000 SKU kinh doanh khớp DB. Với mẫu câu hỏi chứa đúng tên thương mại, 914 trường hợp khớp duy nhất và 86 trường hợp trả danh sách có SKU cần tìm. Kết quả này chưa đo khả năng hiểu mọi cách diễn đạt.
- BGE-M3 ONNX trên CPU đã kiểm tra SHA-256 và chạy thật. Vector chuẩn hóa 1.024 chiều tham gia RRF với tên và từ khóa. Phép thử sử dụng chỉ mục tạm, không cấp duyệt cho dữ liệu nghiệp vụ.
- 50 phiếu nguồn khớp phiên bản nhãn, mỗi phiếu có ba mục gốc. Trong 15 cặp ứng viên từ số đăng ký mẫu, hai cặp vượt bộ lọc kỹ thuật ban đầu, MED-011 và MED-039. Có sáu đoạn dịch nháp cho hai phiếu. Chưa có phê duyệt chuyên môn. Bản demo chỉ xuất nội dung đã được duyệt đúng SKU. Công cụ duyệt hiện giới hạn ở một số dạng viên uống.
- Chưa đạt nghiệm thu chuyên môn SC-03/04. Cần dược sĩ đối chiếu và duyệt nguồn phù hợp, sau đó đánh giá độc lập ít nhất 100 câu, đo Recall@5, độ đúng, trích dẫn và từ chối an toàn. Không sử dụng cho đơn thật.

## Giao diện tải đơn giả lập
Build TypeScript và Vite đạt. Playwright trên Edge đạt 7/7, gồm chọn tệp qua nút tải ảnh, đọc bằng VLM thật, xác nhận, chọn từ kết quả, chat, webcam giả lập, từ chối quyền camera, kéo thả và dán ảnh bằng sự kiện trình duyệt. Kiểm tra hiển thị ở chiều rộng 828 và 375 px. Chưa thử webcam vật lý.
