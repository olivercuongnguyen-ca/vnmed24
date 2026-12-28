# P4.1 — Duyệt chuyên luận Dược thư 2022 trên localhost

Mở http://127.0.0.1:3010/consult và chọn Dược sĩ → Duyệt nguồn → Theo chuyên luận. Đây là môi trường thử nghiệm nội bộ.

1. Tìm Acetaminophen, mở Paracetamol và chọn Tác dụng không mong muốn.
2. Đối chiếu OCR với ảnh trang PDF 394 và 396. Kiểm tra cả trang 395 trong chế độ Theo trang và openFDA vì bộ tách đánh dấu trang tương tự. Kiểm tra đầu và cuối mục, các cảnh báo và tên hoạt chất.
3. Dược sĩ tự soạn và kiểm tra nội dung, nguồn trích dẫn trước khi duyệt. Giữ bản nháp nếu chưa chắc chắn.

Sau khi nhập đủ dữ liệu P4 và chạy migration 0007_monographs, lập lại chỉ mục trong thư mục ShipPhamacy-v2 bằng lệnh sau.

```powershell
docker compose exec -T api python -m app.monographs
```

## Đối soát ngày 25/12/2026

| Tập | Chuyên luận nhận diện | Mục kể cả phần nhận diện | Chuyên luận có cảnh báo |
| --- | ---: | ---: | ---: |
| 1 | 346 | 4.666 | 52 |
| 2 | 384 | 4.972 | 83 |
| Tổng | 730 | 9.638 | 135 |

Có 1.297 mục liên trang. Đã kiểm tra 10.966 đoạn theo mã nguồn, tập, trang và giới hạn ký tự, không phát hiện sai tham chiếu hoặc chồng lấn. Chạy lại cho cùng dấu kiểm toàn bảng. Bộ kiểm thử qua 43 bài. Đã thử tra cứu và xem nguồn trên Edge. Chưa xuất bản nội dung nào.

Bộ tách bỏ qua 18 trang nghi trùng trong chỉ mục dẫn xuất, vẫn giữ các trang gốc. Các trang PDF 146, 452 và 453 tập 1 chưa gắn với chuyên luận, có thể tìm bằng cụm như “trang PDF 146” trong Theo trang và openFDA. OCR và ranh giới tự động có thể sai kể cả khi không có cảnh báo. Chưa đối chiếu toàn bộ với mục lục chính thức hay thẩm định chuyên môn.
