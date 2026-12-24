# VNMED24 · Đối chiếu dữ liệu DB, VLM/OCR và RAG trước phê duyệt

**24/12/2026 · Trình PO/PM · Chưa phê duyệt triển khai.** Ba đề xuất cùng dùng dữ liệu thử nghiệm, tách dữ liệu nháp khỏi dữ liệu đã duyệt và giữ vai trò kiểm tra của dược sĩ. Có thể xem xét độc lập phần chuẩn hóa dữ liệu. Việc tích hợp còn phụ thuộc vào các quyết định dưới đây.

## Đọc theo nhu cầu

| Phần | Đầu vào và kết quả | Giới hạn |
|---|---|---|
| [DB và kho giả lập](mock-pharmacy-db-proposal.md) | 40.389 dòng giá DAV và 5.248 dòng OTC. Mục tiêu 1.000 SKU, 200 đơn bán và 160 vận đơn. | Đề xuất CSDL riêng theo nền v1. Chưa triển khai API, kho hay vận chuyển. |
| [VLM/OCR](vlm-ocr-dataset-proposal.md) | Dự kiến 100 đơn giả lập phát triển và 100 đơn đánh giá độc lập. Nhãn vùng, nhãn thuốc, quyết định gửi và kết quả tách riêng. | Duyệt A nội bộ trước. B cần duyệt cloud và từng ảnh. C dùng đơn thật nằm ngoài phạm vi. |
| [Dữ liệu RAG](rag-dataset-report.md) và [Hybrid RAG](hybrid-rag-proposal.md) | Báo cáo cục bộ ghi nhận 499 hoạt chất khớp hai mục, 50 bản nháp và 30 ca mẫu. | Chưa có bản tiếng Việt đã duyệt. Không dùng bản nháp trả lời người dùng. |

## Những thay đổi trên GitHub từ nền 119524a

- [6655dcc](../backend/migrations/versions/0002_v2_architecture.py) đưa vào 11 bảng, pgvector, phiên người dùng và [hợp đồng AI](../backend/app/services/ai/README.md). Migration xóa bảng v1 khi nâng cấp. Không chạy trên dữ liệu cần giữ.
- [a9c0394](../README.md) mô tả v2, ba vai trò, giao hàng và hoàn hàng. [API đơn hàng](../backend/app/api/v1/orders.py) vẫn có các tuyến trả 501. Tài liệu chức năng chưa chứng minh luồng chạy xuyên suốt.
- [Đặc tả 001 trên main](../specs/001-prescription-oms/spec.md) vẫn giữ M-01–10 và M-11 đề xuất. [Bản rà soát năm tài liệu](vnmed24-review.md) đề nghị mở rộng thành 14 story trong sáu tuần. Các mã M-12–14, BR-05 và D01–06 trong bộ đề xuất thuộc phương án mở rộng.

## Điểm khớp, khác biệt và điều kiện tích hợp

| Luồng | Điểm khớp | Khác biệt cần chốt |
|---|---|---|
| DB | Dùng dữ liệu giả lập, có dược sĩ kiểm tra giá và có lịch sử đơn. | 001 tách đơn thuốc, báo giá, đơn bán và để dược sĩ cập nhật giao hàng. V2 dùng orders, có SHIPPER, đối tác và hoàn hàng. Plan B thêm lô, giữ hàng và FEFO trong DB riêng. V2 lưu tồn tổng và giao dịch xuất/hoàn. Hệ số giá mock 20% khác mục đích với trần 30% cho hàng đối tác. |
| VLM/OCR | Giữ thứ tự dòng, cần kiểm tra khi thiếu thông tin, không suy số lượng từ liều. | Nhãn đánh giá cho phép quantity rỗng. [DTO v2](../backend/app/services/ai/contracts.py) yêu cầu số nguyên dương và confidence. Giữ dòng thiếu để rà soát, không gán số giả. Chốt ánh xạ hàm lượng, liều, cách dùng, trang và cảnh báo trước khi nối API. |
| RAG | Chỉ dùng nguồn được duyệt, còn hiệu lực, có trích dẫn. Từ chối yêu cầu vượt phạm vi. | V2 lấy Dược thư Quốc gia Việt Nam làm nguồn mặc định. DAV/openFDA mới là ứng viên đối chiếu. Cần duyệt quyền sử dụng, bản dịch, ánh xạ đúng thuốc và quyền xem đơn. Không dùng mã hoạt chất thay cho SKU. |
| Kỹ thuật RAG | Có thể tận dụng pgvector và bộ lọc duyệt nguồn v2. | V2 dùng vector(768), phương án BGE-M3 dự tính 1.024 chiều. Chọn mô hình tương thích hoặc duyệt thay đổi schema và lập lại chỉ mục. Migration provenance cục bộ và v2 cùng nối từ 0001, không áp song song. |

## Đối chiếu tiêu chí nghiệm thu

| Nội dung | Đặc tả 001 trên main | Đề xuất mở rộng chờ duyệt |
|---|---|---|
| Đơn bán | SC-02 chống tạo đơn trùng | Giữ kiểm thử xác nhận đồng thời và gửi lặp. |
| OCR | SC-03, ít nhất 100 ảnh giả lập và từng trường đạt 95% trước sửa | SC-02 trong bản mở rộng, thêm giới hạn 30 giây/ảnh. Báo riêng ca chặn và số ảnh đủ điều kiện. Nếu thiếu 100 ảnh độc lập để chấm đọc, bổ sung mẫu mới. |
| RAG | SC-05 cho M-11, đúng ít nhất 18/20 câu có đáp án và 10/10 ngoại lệ | SC-03/04 mở rộng, ít nhất 100 câu độc lập. Dùng 30 ca mẫu để phát triển. Không tính lại vào nghiệm thu nếu đã dùng để chỉnh hệ thống. |

## Quyết định trước khi triển khai

- [ ] PO chốt nền nghiệp vụ đích, vai trò giao hàng và phạm vi tra cứu chung hoặc theo đơn. Giữ DB mock độc lập đến khi có phương án ánh xạ được duyệt.
- [ ] PO và nhóm AI chốt trường OCR, cách chuyển dòng thiếu cho dược sĩ, nguồn RAG và bộ câu hỏi độc lập. Không chuyển sang cloud khi chưa đủ quyền, duyệt ảnh và ngân sách.
- [ ] PM và backend thống nhất chiều vector, phương án migration, nhân sự kiểm duyệt và lịch sáu tuần. Ước tính từng đề xuất chưa phải cam kết tổng tiến độ.

Gói này chỉ gồm tài liệu. Không kèm CSV, ảnh, PDF, tập kiểm định, khóa truy cập, mã ETL, migration hay dữ liệu sinh ra. Các con số kiểm kê cục bộ và mục tiêu nghiệm thu được trình bày riêng.
