# 003 · Đọc đơn thuốc giả lập trong môi trường nội bộ

Người dùng yêu cầu triển khai P0 theo [đề xuất VLM/OCR](../../docs/vlm-ocr-dataset-proposal.md), phần A. Đã xác nhận quyền nghiên cứu VAIPE nội bộ để chuẩn hóa và kiểm tra, không chia sẻ dữ liệu. Không dùng hardwrite.zip. Không mở giai đoạn B hoặc C.

- US1 · Người gán nhãn có 100 đơn phát triển và 100 đơn đánh giá từ bố cục khác. Không chung đơn gốc, người bệnh hay biến thể. Chỉ dùng người bệnh hư cấu và thông tin sản phẩm từ danh mục mock.
- US2 · Người kiểm duyệt thấy vùng nhạy cảm và vùng thuốc từng trang, kiểm tra PNG đã che bằng OCR độc lập, QR và mã vạch. Mọi lỗi hoặc thiếu duyệt đều chặn. Phê duyệt gắn SHA-256 và chỉ áp dụng cho thử nội bộ.
- US3 · Dược sĩ nhận JSON nháp, giữ thứ tự dòng và các trường không đọc được. Không tính số lượng từ liều, không chuyển nháp sang đơn bán. Dòng thiếu tên hoặc số lượng chuyển rà soát. Không bịa confidence để ép vào hợp đồng v2.

Theo dõi tên, hàm lượng, số lượng kê, hướng dẫn, đơn vị và dạng bào chế riêng. Đích đề xuất ≥95% mỗi trường trước sửa trên ≥100 ảnh độc lập, ≤30 giây/ảnh, không suy diễn. Báo riêng kết quả local và API mô phỏng. Không dùng mock làm bằng chứng đạt OCR. Không gửi ảnh ra ngoài, không dùng đơn thật hay nạp kho nguồn RAG.
