# P6 — Trợ lý soạn nháp Dược thư trên V2

## User Scenarios & Testing

- US1 (P1) Dược sĩ chọn hoạt chất và mục của chuyên luận, xem đề xuất tiếng Việt cùng đoạn OCR, số trang và ảnh gốc. Phân biệt rõ nháp với nội dung đã duyệt.
- US2 (P1) Dược sĩ sửa nội dung và đối chiếu nguồn trước khi xác nhận. Kiểm tra BGE-M3 tạo vector sau xác nhận trên dữ liệu giả lập. Chưa xác nhận hoặc lỗi embedding thì không có nguồn mới trong chat.
- US3 (P1) Khi mô hình tắt, đầu ra không hợp lệ hoặc nguồn không khớp, giao diện báo nguyên nhân và vẫn cho phép soạn tay. Không thay nội dung đang sửa.

## Requirements

Chỉ vai trò PHARMACIST được yêu cầu tạo gợi ý. Server tra lại nguồn theo chuyên luận và mục. Giữ giới hạn sáu chủ đề P4. Chỉ xử lý OCR nội bộ của hai tập Dược thư. Không gửi OCR tới dịch vụ ngoài. Không thay đổi tra cứu của khách, openFDA, kho, DAV hoặc đơn hàng.

## Success Criteria

Kiểm tra khách bị từ chối, nguồn sai, mất kết nối, mục quá dài, kết quả không hợp lệ, thay đổi mục, sửa nháp và duyệt trên dữ liệu thử. Không tăng số nguồn hoạt động trên localhost khi tạo gợi ý. Đo chất lượng kỹ thuật riêng với đánh giá của dược sĩ.

## Assumptions

Qwen3VL 2B chạy trên máy, giới hạn ngữ cảnh 4096 token. Không tự cắt phần cuối nguồn dài. Quyền xử lý PDF chỉ dành cho bản nháp nội bộ.
