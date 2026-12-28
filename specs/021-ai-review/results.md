# Bàn giao sơ duyệt 28/12/2026

Mở http://127.0.0.1:13028/consult và chọn Dược sĩ → Duyệt nguồn → Hàng chờ đối chiếu. Bộ lọc Đọc lại, Cần quyết định và Chỉ tham khảo áp dụng cùng các điều kiện tìm kiếm. Số hiển thị là số đoạn, không phải số thuốc. Trạng thái xuất bản tách riêng khỏi nhãn AI.

| Nhóm | Đoạn | Có gợi ý trình bày |
|---|---:|---:|
| Đọc lại | 16 | 16 |
| Cần quyết định | 6.366 | 6.183 |
| Chỉ tham khảo (gồm 10 mục lịch sử) | 8.545 | 0 |

Mốc sau khi chạy có 14.927 kết quả, 0 thay đổi nội dung gốc và 0 nguồn hoạt động. Báo cáo cục bộ .local/review-021.csv chỉ có thông tin phân loại. Bản sao trước khi triển khai ở .local/pre021.dump.

## Dành cho dược sĩ

- Chọn Đọc lại và tìm Amlodipin. Kiểm tra nguồn và gợi ý. Dùng gợi ý chỉ thay ô soạn, chưa lưu và chưa ký.
- Chọn Cần quyết định, xem từng lý do. Khác chữ không khẳng định khác ý. So với hình ảnh từng trang, nhất là số liệu, chỉ định, điều kiện và từ phủ định. Phần khác đầu tiên chỉ là ví dụ. Xác nhận nguồn và ghi cách xử lý trước khi ký. Khi chưa đủ căn cứ chọn Yêu cầu sửa.
- Chọn Lưu nháp nếu cần tiếp tục sau. Chỉ người được phân công thực hiện bước Ký duyệt và kích hoạt. Đây là xác nhận bằng tài khoản dược sĩ trong demo, không phải chữ ký số.
- Có 2.236 mục có gợi ý so khớp cụm OCR với câu chữ 2018, kể cả tài liệu tham khảo. Mở ảnh 2022 để quyết định, không tự thay thuật ngữ theo bản cũ.

## Giới hạn và vận hành

Mô hình Naive Bayes cục bộ dự đoán chủ đề theo từ và cặp từ, học từ đề mục 2018 không có cờ cảnh báo, trừ chính chuyên luận đang xét. Không dùng LLM đám mây. Tám đoạn thiếu đặc trưng để dự đoán, vẫn được kiểm tra theo quy tắc. Không sử dụng nhãn mô hình để tự xác nhận đúng thuốc, ý nghĩa hoặc mức độ an toàn. Gợi ý trình bày chuẩn hóa khoảng trắng, tiêu đề và thêm tên thuốc, giữ câu gốc. Không tự viết lại ý hoặc liều. Không có đánh giá độc lập về độ chính xác phân loại.

So sánh cả đề mục nên nhiều đoạn có thể cùng mang cảnh báo dù chỉ một câu khác. Trong 6.366 mục có 3.860 mục khác chữ, 2.469 mục thiếu đề mục đối ứng. Các lý do có thể chồng lấn. Kết quả dựa trên bản gốc, không chấm lại bản dược sĩ chỉnh sửa.

Sau khi nâng Alembic lên 0012_ai_review trong project demo, có thể chạy lại bằng lệnh dưới đây. Chỉ cập nhật rag.ai_reviews theo khóa review_id và dấu vết nguồn, không xuất bản.

```powershell
docker compose -p vnmed24-review28 -f compose.yaml -f compose.review.yaml run --rm --no-deps -T api python -m app.ai_review
```
