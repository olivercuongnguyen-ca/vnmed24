# VNMED24 · Kế hoạch MVP sáu tuần gồm đề xuất RAG

23/12/2026 · 001-prescription-oms · Git main · Chờ duyệt

[Đặc tả](spec.md) · [Đối chiếu PO](po-mapping.md) · [Nghiên cứu](research.md) · [Dữ liệu](data-model.md) · [API](contracts/oms.md) · [Nhiệm vụ](tasks.md) · [UAT](quickstart.md)

## Summary

Mốc bàn giao cố định cuối tuần 6. Giữ 10 story gốc, đề xuất thêm M-11 và xin PO duyệt lịch tích hợp trong cùng sáu tuần. Đóng băng tính năng cuối tuần 5. Tuần 6 chỉ xử lý lỗi, kiểm thử lại, nghiệm thu và demo.

```mermaid
flowchart TD
 A[Khách gửi ảnh] --> B[AI tạo nháp và gắn cờ]
 B --> C[Dược sĩ đối chiếu và sửa]
 C -->|Bổ sung có lý do| A
 C -->|Từ chối có lý do| D[Kết thúc]
 C -->|Duyệt| E[Dược sĩ xác nhận còn hàng và nhập giá]
 E -->|Thiếu| F[Báo khách và chờ cập nhật]
 F --> E
 E -->|Đủ| G[Hệ thống tính tổng và dược sĩ gửi giá]
 G -->|Xác nhận| H[Đã xác nhận]
 H --> I[Đang chuẩn bị]
 I --> J[Đang giao]
 J --> K[Đã giao]
 G -->|Hủy| L[Đã hủy]
 H -->|Hủy| L
 I -->|Hủy| L
 C -->|Đã duyệt| M[M-11 hỏi về dòng thuốc]
 M --> N[Trả lời có nguồn hoặc hỏi lại]
```

## Kế hoạch và demo cuối tuần

Giả định lập lịch cho một người phát triển với 5 ngày/tuần, dược sĩ và PO có thể duyệt tài liệu đúng hẹn. Đây là ngân sách thời gian dự kiến. Chưa có xác nhận về nhân lực hoặc độ chính xác VLM.

| Tuần | Mục tiêu theo PO | Phần RAG cần duyệt | Demo và điều kiện kết thúc |
|---|---|---|---|
| 1 | Chốt quy tắc, wireframe và M-01 | Chốt 10 mã, 2 chủ đề và người duyệt nguồn | Đăng nhập hai vai trò, thử sai quyền, trình wireframe. |
| 2 | M-02/03, chuẩn bị bộ ảnh chuẩn | Chuẩn bị nguồn và câu hỏi, 1 ngày | Gửi ảnh, thấy nháp và cờ. Đo thử từng trường trên tập phát triển. |
| 3 | M-04/05 và sửa lỗi đọc | Ghép dòng với tài liệu, 1 ngày | Ảnh cạnh nháp, sửa, duyệt, từ chối và bổ sung có lý do. |
| 4 | M-06/07 | Gắn trả lời có nguồn vào chat, 1 ngày | Dược sĩ nhập giá, khách xác nhận lặp không trùng. Trình diễn câu hỏi mẫu. |
| 5 | M-08/09/10 | Hoàn thiện và chạy U11, 1 ngày | Hủy, theo dõi và giao xong. Đo trước UAT, đóng băng tính năng. |
| 6 | Sửa lỗi, chạy UAT, demo cuối | Chỉ kiểm thử lại và sửa lỗi | Nộp số liệu SC-01–04 và kết quả riêng SC-05. Ghi rõ đạt hoặc trượt. |

Phân bổ dự kiến 21 ngày cho nền tảng và M-01–10, 4 ngày cho RAG thu gọn, 5 ngày nghiệm thu. Nếu thiếu nguồn cuối tuần 2 hoặc chưa trả lời có dẫn chứng cuối tuần 4, báo PO để quyết định giảm số sản phẩm hoặc tách M-11. Không tự dời lịch, hạ chuẩn AI hoặc lấy tuần 6 để phát triển thêm.

## Technical Context

Đề xuất React và TypeScript cho web, FastAPI trên Python 3.11, SQLAlchemy, Alembic và PostgreSQL 16 cho dữ liệu. Docker Compose chạy cục bộ. Dùng pytest và Playwright để kiểm thử. Một ứng dụng với hai giao diện theo vai trò và tiến trình đọc ảnh nền. Không cần dịch vụ quản lý kho.

- Khách dùng chat trên web để tải ảnh, nhận phản hồi, xem thẻ giá, xác nhận hoặc hủy và theo dõi. Dược sĩ có hàng đợi đơn, màn hình so ảnh, biểu mẫu giá và nút cập nhật giao.
- VLM chỉ đọc ảnh mẫu và trả trường có cấu trúc. Dược sĩ duyệt toàn ảnh. Máy chủ tính tiền, kiểm tra chuyển trạng thái và chống tạo trùng.
- M-11 dùng dòng đã duyệt, mã thuốc và chủ đề để lấy đoạn từ bộ nguồn đã rà soát. Mô hình ngôn ngữ diễn giải ngắn và dẫn nguồn. Tìm theo khóa chính xác trước, chưa lập chỉ mục vector. Lỗi RAG không ảnh hưởng đặt hàng.
- Đơn mẫu A gồm 10 viên × 2.000 đồng và B gồm 2 hộp × 35.000 đồng. Tổng đề xuất 90.000 đồng. Dược sĩ xác nhận còn hàng trước khi gửi giá.

## Constitution Check

Constitution vẫn là mẫu. Áp dụng AGENTS.md, tách đề xuất khỏi tiêu chí PO, chờ duyệt trước khi viết mã. Sau thiết kế, chỉ hai vai trò có quyền nghiệp vụ. Không có luồng đặt đơn trực tiếp từ đầu ra AI.

## Project Structure

Tài liệu hiện hành trong specs/001-prescription-oms/. Mã dự kiến trong backend/app/, frontend/src/, fixtures/ và tests/. Kết quả nghiệm thu dự kiến trong reports/. Thư mục archive/pre-po/ chỉ lưu thiết kế cũ.

## Complexity Tracking

Rủi ro chính là độ chính xác từng trường và khối lượng công việc dược sĩ. Đo sớm bằng ảnh phát triển, cho nhập tay và đo riêng kết quả AI trước sửa. Giữ một hàng đợi theo trạng thái để tránh nhập lại dữ liệu. Không bổ sung vai trò điều phối trong sáu tuần.