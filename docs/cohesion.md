# Rà soát liên kết module · 28/12/2026

Đối chiếu mã với năm nhóm Graphify của hai bản trước tích hợp. Điểm là mật độ liên kết được công cụ ghi nhận, phụ thuộc cách chia nhóm và số lượng test. Không dùng điểm này làm thước đo độ đúng nghiệp vụ.

| Nhóm | Điểm gốc | Bằng chứng và quyết định |
|---|---:|---|
| Lab · test_pipeline và gate | 0,0514332514 | Kiểm thử phủ nhiều bước, gate giới hạn đầu vào. Giữ kiểm thử xuyên suốt tại Lab, chỉ lấy phần suy luận cần thiết vào worker. |
| V2 · rx_match và dav_terms | 0,0579673136 | Bộ so khớp dùng từ điển, quy đổi và xếp hạng. Giữ quy tắc độc lập với DB. So sánh khi thay đổi quy tắc tương ứng trong worker để tránh lệch chuẩn. |
| Lab · service và test_extraction_contract | 0,0645302897 | Test hợp đồng nối lớp lưu ảnh, adapter và dữ liệu lỗi. Không nhập toàn bộ service thử nghiệm. V2 xử lý chứng từ trong order_documents riêng. |
| V2 · prescriptions và exceptions | 0,0614574188 | API nháp cần quyền, storage và AI. Tách chuyển trạng thái vào services/orders, khóa bản nháp khi gửi. Kiểm tra 403, 404, 409, 415 và 422. |
| Lab · test_chat_photo và test_dav_search | 0,0544464610 | Giữ riêng test đọc ảnh và tra cứu. Tách Product, Candidate và Item khỏi DemoChat để Photo và DemoChat cùng dùng Products. Đã kiểm tra 12 kịch bản Edge ở vùng Lab. |

## Đồ thị
Chạy `python scripts/graph.py --watch` bằng Python có graphifyy 0.9.130. Chế độ theo dõi kiểm tra mỗi ba giây. Tạo lại từ mã hiện có khi đổi tệp, giữ cache phân tích và thay đầu ra sau khi sinh thành công. Xem `graphify-out/graph.html` ngoại tuyến. Lần đầu tải vis-network có kiểm tra SHA-384. CI tạo lại đồ thị mỗi lần push và PR. `python scripts/check_graph.py` thử thêm, sửa, đổi tên và xóa trong thư mục tạm sau lần tạo đầu.

Đây là đồ thị cấu trúc mã V2. Các quan hệ HTTP, tài liệu và liên kết ngữ nghĩa trong bản phân tích thủ công không tự suy ra từ import. Lab có trình theo dõi và kho đầu ra riêng. Không công khai dữ liệu Lab.
