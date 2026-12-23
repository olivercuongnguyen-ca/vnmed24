# VNMED24 · Các quyết định thiết kế cần thử nghiệm

Căn cứ [PO §1–6 và yêu cầu bổ sung](po-mapping.md). Chưa có kết quả thực nghiệm. Mọi ảnh, danh tính và giao dịch đều giả lập.

| Vấn đề | Quyết định đề xuất và lý do | Phương án khác và cách đánh giá |
|---|---|---|
| Đọc đơn | Thử VLM trả từng trường kèm cờ thiếu. Dùng ảnh phát triển để so kết quả và chi phí trước tuần 3. | So với OCR và quy tắc tách dòng nếu trường yếu. Đo từng trường trên bộ kiểm định độc lập theo [U03](quickstart.md). Nhập tay giúp hoàn thành nghiệp vụ nhưng không nâng điểm AI. |
| Quyền và tải công việc | Một hàng đợi cho dược sĩ với bộ lọc chờ duyệt, chờ giá, chờ giao. Hiển thị lại dữ liệu đã duyệt. | PO chấp nhận dược sĩ kiêm nhiệm. Vai trò điều phối để sau MVP. |
| Giá | Dược sĩ xác nhận còn hàng và nhập giá mỗi dòng. Máy chủ tính tổng. | Không cần giữ kho, quản lý lô hoặc đồng bộ nhà cung cấp. Chưa thể cam kết tồn thực tế. |
| Đồng thời | Khóa yêu cầu khi xác nhận, ràng buộc một đơn mỗi yêu cầu. Khóa đơn khi hủy hoặc bắt đầu giao. | Vô hiệu nút chỉ hỗ trợ giao diện, không xử lý được hai phiên đồng thời. Kiểm thử U07–09. |
| RAG trong 4 ngày | Đề xuất 10 sản phẩm × 2 mục, một bộ tài liệu tĩnh có phiên bản. Dược sĩ duyệt trước khi nạp. Truy xuất theo mã sản phẩm đã duyệt và chủ đề, đưa đoạn tìm được cho mô hình diễn giải, dẫn tới đoạn gốc. | Hybrid search, pgvector và bộ 30–50 sản phẩm thuộc thiết kế rộng hơn. Với 20 mục mẫu, thử truy xuất chính xác trước. Mở rộng khi kiểm thử cho thấy thiếu độ phủ. |
| Hạn chế sai nguồn | Không dùng tên gần giống làm căn cứ chọn thuốc. Kiểm tra nguồn còn hiệu lực khi hiển thị. Dược sĩ chấm từng nhận định trong U11. | Có trích dẫn không đảm bảo diễn giải đúng. Không suy đoán liều, tương tác hoặc quyết định điều trị cá nhân. |
| Phạm vi | Không thu hồ sơ thật, không giao thật, không cấp cho mô hình quyền giao dịch. | Mọi phương án vận hành thật cần thẩm định riêng. Đồ án không đánh giá tính phù hợp lâm sàng. |

Chưa chốt nhà cung cấp mô hình. Cần quyền sử dụng ảnh và tài liệu mẫu, thời gian duyệt của dược sĩ và ngân sách thử mô hình trước khi xác nhận tính khả thi.