# 011 · Chat nhận ảnh đơn thuốc và tư vấn bằng văn bản

**Hà Minh Thắng · 25/12/2026 · Đề xuất riêng để review**

[Báo cáo PO](../../docs/VNMED24-PO-Review-2026-12-25.md) · [Kế hoạch tích hợp](plan.md) · [Công việc](tasks.md) · [Ca nghiệm thu](quickstart.md)

## Quy tắc phân luồng

Một khung chat nhận hai loại đầu vào. Người dùng luôn thấy mình đang ở bước nào. Máy chủ phân luồng theo thao tác gửi, không để mô hình tự quyết định có được tạo giao dịch hay không.

| Thao tác | Luồng | Dữ liệu được sử dụng |
|---|---|---|
| Gửi ảnh đơn thuốc | Xử lý đơn | Ảnh, bản nháp, danh mục thuốc, quy cách, giá bán, tồn kho và hồ sơ đơn được phép xem |
| Sửa một dòng trên biểu mẫu đã trích xuất | Xử lý đơn | Đúng bản nháp đang sửa, có kiểm tra quyền và phiên bản |
| Gõ tên thuốc, hoạt chất hoặc câu hỏi trong ô chat | Tư vấn | Câu hỏi, ngữ cảnh tư vấn riêng và kho tri thức RAG |
| Nhấn xác nhận trên báo giá | Xử lý đơn | Báo giá hiện hành của khách đã đăng nhập và kết quả kiểm tra lại kho |

Đề xuất khi gửi ảnh kèm chữ là xử lý ảnh và hiển thị phần chữ như ghi chú để dược sĩ xem. Ghi chú không tự sửa số lượng, chọn thuốc, xác nhận mua hay khởi chạy tư vấn.

## US1 · Khách gửi ảnh để mua thuốc

1. **A1 — Đọc ảnh.** VLM trích tên, hàm lượng, dạng bào chế, đường dùng, số lượng và đơn vị theo từng dòng. OCR hỗ trợ kiểm tra vị trí. Giữ ảnh gốc, đánh dấu chỗ chưa chắc, để trống trường thiếu. Không lấy lịch uống làm số lượng bán.
2. **A2 — Đối chiếu.** Dược sĩ so bản nháp với ảnh, sửa hoặc yêu cầu gửi lại. Cho phép tìm sản phẩm khi thiếu số lượng. Chỉ kiểm tra khả năng cấp đủ khi đã xác nhận đúng sản phẩm, quy cách bán, đơn vị và số lượng. Tên gần giống chỉ là gợi ý đối chiếu.
3. **A3 — Kiểm tra kho.** Phân biệt đủ, còn nhưng thiếu, hết và chưa xác định. Thiếu ánh xạ mã hàng, mất kết nối hoặc chưa có nguồn kho đều là chưa xác định. Giá kê khai DAV không phải giá bán cho khách.
4. **A4 — Xử lý thiếu hàng.** Khi kho xác nhận thiếu hoặc hết, chỉ xem xét sản phẩm còn đủ và được phép thay theo quy tắc đã duyệt. Đối chiếu đầy đủ hoạt chất, hàm lượng, dạng và đường dùng. LLM tùy chọn có thể giải thích khác biệt giữa các ứng viên đã lọc cho dược sĩ. Không tự chọn hoặc tự sửa dòng gốc. Nếu chưa có quy tắc hoặc chưa đủ căn cứ, chuyển dược sĩ xử lý và dừng chốt đơn.
5. **A5 — Xác nhận bán.** Dược sĩ duyệt đúng phiên bản, ghi nhận thuốc gốc và mọi thay đổi. Khách xem rõ sản phẩm, số lượng, giá và phương án đổi trước khi xác nhận. Kiểm tra lại kho và hiệu lực báo giá khi chốt. Mỗi lần xác nhận hợp lệ chỉ tạo một đơn bán, kể cả khi gửi lại yêu cầu. Thay đổi ảnh, thuốc, lượng hoặc giá làm mất hiệu lực xác nhận cũ.

## US2 · Người dùng hỏi về thuốc hoặc hoạt chất

1. **T1 — Nhận diện.** Chỉ nhập tên cũng đủ để hỏi. RAG tìm theo tên thuốc, hoạt chất và tên đồng nghĩa trong chỉ mục tri thức. Nếu nhiều cách hiểu có thể làm thay đổi hướng dẫn, hỏi lại hàm lượng hoặc dạng thuốc. Không tự chọn sản phẩm từ danh mục bán hàng.
2. **T2 — Trả lời.** Với câu hỏi chỉ có tên, tóm tắt công dụng, cách dùng chung và lưu ý có nguồn. Với câu hỏi cụ thể, ưu tiên đúng chủ đề như bảo quản, khuyến nghị hoặc chống chỉ định. Mỗi nội dung chuyên môn phải truy được về tài liệu đã duyệt, còn hiệu lực, đúng phạm vi. Không suy hướng dẫn riêng của một biệt dược cho mọi sản phẩm cùng hoạt chất.
3. **T3 — Thiếu căn cứ.** Nêu rõ phần thiếu hoặc mâu thuẫn và hướng người dùng tới dược sĩ. Không chẩn đoán, kê đơn, chỉnh liều cá nhân hoặc tư vấn đổi thuốc. LLM nhỏ chỉ được tóm tắt bằng chứng truy xuất được. Khi mô hình lỗi hoặc không xác minh được câu trả lời, dùng trích đoạn hợp lệ hoặc báo thiếu nguồn.
4. **T4 — Cách ly giao dịch.** Không đọc DAV, SKU, giá, tồn kho, hồ sơ đơn hay ảnh, kể cả khi trước đó khách gửi ảnh. Không tạo báo giá, giữ hàng hoặc tạo đơn. Với câu hỏi lẫn giá và cách dùng, chỉ trả lời phần tư vấn có căn cứ và hướng dẫn sang thao tác gửi ảnh. Với “thuốc thứ hai trong đơn”, yêu cầu nhập tên thuốc.

## Đối chiếu phạm vi

| Tài liệu | Điểm cần lưu ý khi áp dụng 011 |
|---|---|
| Spec 001 trên GitHub tại `4ac88ab` | M-11 đề xuất hỏi theo dòng đã duyệt. Bản 001 local mở rộng thành M-11–14. Tài liệu này không thay đổi tiêu chí chung của nhóm. |
| DOC-MVP-01, DOC-16, DOC-DEMO-01 và đặc tả 14 use case | US2 tương ứng hỏi chung M-11–13 của bộ mở rộng. M-14 và DEMO-09 cần ngữ cảnh đơn đã xác minh nên không thuộc ô chat chữ mới. Nếu vẫn cần M-14, PO cần quyết định riêng về điểm truy cập và phân quyền. |
| Spec 002–005 local | Tận dụng thử nghiệm kho giả lập, đọc ảnh và danh mục. Việc có dữ liệu DAV chưa chứng minh nhà thuốc có hàng. Kho thật ngoài phạm vi MVP đã mô tả. |
| Spec 006–009 local | Giữ đối chiếu DAV, kiểm tra đường dùng và quy cách cho ảnh. Dừng dùng tìm kiếm DAV cho tin nhắn. Văn bản sửa bản nháp ở 007 vẫn thuộc luồng ảnh. |
| Spec 010 local | Kế thừa duyệt theo phiên bản. Tạo đơn bán là phần mở rộng sau duyệt. Không dùng kết quả thử demo cũ để nghiệm thu tính năng mới. |

## Điều kiện nghiệm thu

Chạy đủ [các ca kiểm tra](quickstart.md) với dữ liệu giả lập. Mọi ca chữ phải có **0 truy vấn nghiệp vụ bán hàng và 0 giao dịch**. Mọi câu trả lời chuyên môn phải có nguồn kiểm tra được. Không có ca tự đổi thuốc, bán khi chưa đủ căn cứ hoặc tạo đơn trùng. Mô hình tùy chọn phải có thể tắt mà hai luồng vẫn hoạt động.
