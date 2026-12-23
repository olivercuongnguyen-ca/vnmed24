# VNMED24 · Đối chiếu yêu cầu PO và quyết định cần duyệt

Nguồn chính là **VNMED24 Kế hoạch PO bản tối giản.docx**, bản nháp 1.0 ngày 23/12/2026, mục 1–6. File gốc ở thư mục cha của ShipPhamacy, được đọc tại chỗ. Yêu cầu bổ sung từ người dùng cùng ngày gồm RAG trong MVP và giới hạn sáu tuần.

## Điều chỉnh so với thiết kế trước

| Nội dung | Căn cứ | Áp dụng |
|---|---|---|
| Tài khoản | PO §1 | Hai vai trò có tài khoản sẵn. Dược sĩ kiêm báo giá và cập nhật giao. AI là công cụ. |
| Hàng và giá | PO §2, §3, §5 | Bỏ quản lý lô, giữ và xuất kho tự động. Dược sĩ nhập giá và xác nhận còn hàng. Danh mục mẫu chỉ định danh thuốc. |
| Giao | PO §2–5 | Dược sĩ cập nhật thủ công. Khách theo dõi web. Bỏ tích hợp hãng, tài khoản giao, cảnh báo, xử lý hoàn và dashboard. |
| Chất lượng | PO §6 | Thay mục tiêu 90% dòng trên 30 ảnh bằng tối thiểu 95% cho từng trường trên ít nhất 100 ảnh. |
| Thời gian | PO §4 và yêu cầu người dùng | Sáu tuần cố định kể cả RAG. Ước lượng 28–38 ngày công trước đây thuộc thiết kế rộng hơn. |
| Tra cứu | Đề xuất của người dùng | M-11 cần PO duyệt thêm, kể cả lịch thử sớm tuần 2 và tích hợp tuần 5. |

## Truy vết từ backlog đến nghiệm thu

| PO | Đặc tả | Nhiệm vụ | Ca UAT | Tuần |
|---|---|---|---|---|
| M-01 | FR-01 | T004–T005 | U01 | 1 |
| M-02 | FR-02 | T006–T007 | U02 | 2 |
| M-03 | FR-03 | T008–T010 | U03 | 2 |
| M-04 | FR-04 | T011–T012 | U04 | 3 |
| M-05 | FR-04 | T013–T014 | U05 | 3 |
| M-06 | FR-05 | T015–T016 | U06 | 4 |
| M-07 | FR-06 | T017–T018 | U07 | 4 |
| M-08 | FR-06/07 | T019–T020 | U08 | 5 |
| M-09 | FR-07 | T021–T022 | U09 | 5 |
| M-10 | FR-08 | T023–T024 | U10 | 5 |
| M-11 đề xuất | FR-09/10 | T025–T028 | U11 | 2–5 |

## Quyết định xin PO trong tuần 1

1. Duyệt thêm M-11 với 10 sản phẩm mẫu, hai chủ đề, 30 câu thử, giữ mốc đóng băng cuối tuần 5 và UAT tuần 6. Nếu chưa duyệt, báo cáo riêng kết quả thử M-11 và không coi là tiêu chí PO đã ký.
2. Chốt năm trường trích xuất và quy tắc chấm ở [quickstart.md](quickstart.md). Đồng ý bộ ảnh kiểm định tách khỏi ảnh dùng để điều chỉnh mô hình.
3. Đề xuất thiếu bất kỳ dòng nào thì báo lý do, cho dược sĩ cập nhật lại, chưa gửi báo giá. Không tự thay thuốc. Đề xuất không thu phí giao mặc định và chưa đặt hạn báo giá vì PO chưa quy định.
4. Xác nhận khách hủy được đến trước Đang giao, dược sĩ phải đi qua Đang chuẩn bị. Chốt mức lỗi Critical theo các ví dụ UAT.

[Bản trước PO](archive/pre-po/spec.md) giữ nguyên tám tệp để tra cứu thiết kế cũ. Không dùng các số liệu hoặc nhiệm vụ trong bản lưu để nghiệm thu MVP hiện tại.