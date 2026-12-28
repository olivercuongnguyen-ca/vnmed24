# Mô hình CSDL mock

```mermaid
erDiagram
    import_runs ||--o{ medicine_sources : records
    medicines ||--|{ medicine_skus : packages
    medicine_skus ||--|{ medicine_sources : traces
    medicine_sources ||--|{ medicine_prices : prices
    warehouses ||--|{ inventory_batches : stores
    medicine_skus ||--o{ inventory_batches : stocked
    inventory_batches ||--o{ stock_movements : ledger
    inventory_batches ||--o{ inventory_reservations : holds
    users ||--o{ prescriptions : owns
    prescriptions ||--|{ prescription_images : revisions
    prescription_images ||--|{ prescription_items : lines
    prescription_images ||--o{ prescription_reviews : reviewed
    prescriptions ||--o{ quotes : quoted
    quotes ||--|{ quote_items : includes
    prescription_items ||--o{ quote_items : priced
    medicine_skus ||--o{ quote_items : selected
    quotes ||--o| orders : accepted
    orders ||--|{ order_items : sold
    order_items ||--|{ inventory_reservations : allocated
    orders ||--|{ order_events : history
    orders ||--o| shipments : delivery
```

## Từ điển và quy ước

- `import_runs.report` lưu thống kê và SHA-256. `medicine_sources.external_id` là dav_id của dòng giá được chọn. `otc_external_id` ghi nhận dòng OTC khớp duy nhất. Đối chiếu lại CSV gốc bằng mã nguồn để xem lịch sử bị gộp.
- `medicines.code` định danh sản phẩm theo sáu trường của đề xuất. `medicine_skus.sku_code` thêm quy cách và đơn vị bán. Dùng `sale_unit` khi truy vấn SKU. Không cộng các đơn vị khác nhau thành số lượng một loại thuốc.
- `medicine_prices.reference_price` và `cost_price` giữ độ chính xác của giá tham khảo. Giá bán nguyên VND bằng 120% làm tròn lên bội 100. Giá hiện hành có `effective_to IS NULL`. Trạng thái OTC theo dữ liệu nguồn, không phải chứng nhận được bán.
- `warehouses.as_of` là ngày mô phỏng cố định. `mock_stock` tính lượng khả dụng theo ngày đó, bỏ lô hết hạn hoặc BLOCKED. Lô có hạn đúng ngày tham chiếu đã được coi là hết hạn. Lô sắp hết hạn còn tối đa 30 ngày, tồn thấp từ 1 đến 10 đơn vị.
- `stock_movements` ghi số lượng dương. OPENING và RESTOCK tăng tồn vật lý, RESERVE tăng giữ, RELEASE giảm giữ, ISSUE giảm cả hai. Lô mở với số lượng 0 không có bút toán mở. Phân bổ theo hạn gần nhất rồi mã lô nội bộ. Không cấp phát một phần.
- `prescription_images.object_key` là tham chiếu giả lập, không có ảnh người bệnh. `prescription_items.extraction` là JSON tạo sẵn. `approved` chỉ có sau duyệt. Người nhận và tài khoản đều giả lập.
- `quote_items` chốt đơn giá và SKU. `order_items` sao chép chi tiết khi xác nhận, `line_total` tính từ số lượng và giá chốt. `inventory_reservations` giữ theo dòng và lô. `order_events` là nguồn lịch sử chuyển trạng thái.
- View `mock_orders` đổi DELIVERING thành SHIPPING và DELIVERED thành COMPLETED, giữ tổng lịch sử kể cả đơn hủy. `shipments` gắn tối đa một vận đơn với đơn bán. Không phát sinh phí.

Xem [DDL bổ sung](../../backend/mock_migrations/versions/mock.sql) và [nền v1](../../backend/migrations/versions/0001_foundation.py) để tra kiểu dữ liệu và khóa.
