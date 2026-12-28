# VNMED24 · Tiến độ local ngày 24/12/2026

**Báo cáo họp 25/12** — DB mock sẵn sàng demo bằng SQL. VLM đã đo được độ chính xác nhưng chưa đạt để tự tạo đơn. Hybrid RAG đã qua kiểm thử dữ liệu và API mô phỏng, chưa chạy đủ hai nhánh tìm kiếm trên dữ liệu đã duyệt. Chưa kiểm thử liên thông cả ba luồng.

## 1. DB mock — có thể demo

- **Đã chạy** — Nạp dữ liệu Bộ Y tế vào PostgreSQL riêng. Đếm lại được 19.132 thuốc, 20.480 SKU, 2.500 lô cho 1.000 SKU kinh doanh. Dữ liệu giả lập gồm 300 đơn thuốc, 250 báo giá, 200 đơn bán và 160 vận đơn. Theo [biên bản DB](../specs/002-mock-pharmacy-db/results.md), 6/6 kiểm thử mock đạt, gồm chặn thiếu hàng và ưu tiên lô hết hạn trước.
- **Cần làm** — Nhờ một đồng đội [kiểm tra kho và đơn mẫu](mock-db-quickstart.md). Thống nhất cách ánh xạ dữ liệu v1 sang v2 trước khi nối API. Giữ DB demo riêng, tránh chạy migration v2 làm mất bảng v1.

## 2. VLM/OCR — chưa cho phép tự tạo đơn hoặc gửi ảnh lên cloud

- **Đã chạy** — Tạo 200 đơn giả lập. Qwen3-VL-2B đọc đúng toàn bộ **16/100 đơn phát triển**, đúng đủ 6 trường ở 101/265 dòng. Kiểm thử phần mềm đạt 19/19. Đã chuẩn hóa 1.173 đơn VAIPE thành nhãn nháp, chỉ lưu nội bộ và chưa dùng để chấm model.
- **Cần sửa trước** — Tách số lượng khỏi đơn vị (31/110 trang sai kiểu dữ liệu), giữ trống trường thiếu và cải thiện che QR, tên bác sĩ (8 trang còn giao vùng nhạy cảm mà bộ quét bỏ sót). Cần người thứ hai rà soát 100 đơn đánh giá độc lập trước khi chạy [đợt đo tiếp theo](../specs/003-vlm-ocr-local/results.md).

## 3. Hybrid RAG — cần hoàn thiện xác thực và tìm kiếm vector

- **Đã chạy** — Ghép DAV với 14 phần openFDA, xuất [50 hoạt chất dạng nháp](rag-dataset-report.md). Đã viết API chat, kiểm tra nguồn duyệt, trích dẫn và từ chối câu hỏi ngoài phạm vi. Chạy lại đạt 14/14 kiểm thử dữ liệu và hợp đồng API.
- **Cần làm** — Nối xác thực thật vì API chat hiện trả 401. Phân công dược sĩ duyệt nội dung tiếng Việt. Tạo chỉ mục và nối BGE-M3 vào API vì mặc định đang dùng `NullEmbedder`. Từ 30 ca mẫu, hoàn thiện bộ độc lập ít nhất 100 câu để đo [SC-03 và SC-04](../specs/001-prescription-oms/spec.md), gồm độ đúng, trích dẫn và khả năng từ chối.

**Cần chốt trong buổi họp** — Ai phụ trách đối chiếu DB v1/v2, ai duyệt độc lập tập VLM và dược sĩ nào duyệt nội dung RAG?
