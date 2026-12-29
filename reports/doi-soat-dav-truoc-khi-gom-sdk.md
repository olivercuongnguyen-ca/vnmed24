# Vì sao 40.389 dòng kê khai giá DAV cho ra 19.132 bản ghi thuốc?

**VNMed24 · Báo cáo gửi PM và PO · Đối soát ngày 29/12/2026**  
Phạm vi báo cáo là danh mục DAV trên Supabase trước khi xử lý trùng số đăng ký (SĐK).

## Kết luận

**Supabase vẫn lưu đủ 40.389 dòng kê khai giá gốc.** Một thuốc có thể có nhiều lần kê khai và nhiều quy cách đóng gói. Vì vậy, số dòng giá đầu vào và số sản phẩm hiển thị là hai chỉ tiêu khác nhau.

Trong 40.389 dòng gốc, **18.740 dòng** không qua bộ lọc nhập liệu. Từ 21.649 dòng còn lại, hệ thống chọn một lần kê khai cho mỗi quy cách rồi tổng hợp các quy cách theo sản phẩm. Hai bước này làm số dòng giảm thêm **2.517**, còn **19.132 bản ghi thuốc DAV**.

> **40.389 − 18.740 − 2.517 = 19.132.** Kết quả này chưa tính việc gom hiển thị theo SĐK.

## 1. Đối soát từng bước

| Bước xử lý | Số dòng giảm | Số còn lại | Đơn vị sau bước xử lý |
|---|---:|---:|---|
| Nhận dữ liệu giá DAV | — | 40.389 | Dòng kê khai |
| Loại khỏi danh mục các kê khai không còn hiệu lực | 4.328 | 36.061 | Dòng kê khai |
| Lọc SĐK trống hoặc ngoài định dạng hỗ trợ | 2.807 | 33.254 | Dòng kê khai |
| Lọc bản ghi thiếu thông tin bắt buộc | 11.592 | 21.662 | Dòng kê khai |
| Lọc ngày kê khai không đạt yêu cầu | 13 | 21.649 | Dòng kê khai |
| Giữ kê khai mới nhất cho cùng sản phẩm, quy cách và đơn vị tính | 1.169 | 20.480 | Quy cách có giá (SKU) |
| Tổng hợp các SKU thuộc cùng sản phẩm | 1.348 | **19.132** | **Bản ghi thuốc DAV** |

Mỗi dòng bị lọc chỉ được tính một lần, theo điều kiện đầu tiên không đạt. Cột “Số dòng giảm” thể hiện chênh lệch giữa hai bước xử lý. Các dòng nguồn vẫn nằm trong bảng dữ liệu gốc.

Ví dụ, thuốc A có hai lần kê khai cho hộp 10 viên và một lần cho hộp 20 viên. Hệ thống lưu cả ba dòng gốc, chọn giá kê khai mới nhất cho từng loại hộp và hiển thị một sản phẩm với hai quy cách.

## 2. Vì sao 18.740 dòng không vào danh mục?

**Thiếu thông tin bắt buộc là nguyên nhân lớn nhất**, chiếm 11.592 dòng, tương đương 28,70% tổng số dòng giá gốc.

| Thông tin còn thiếu trong nhóm này | Số dòng |
|---|---:|
| Chỉ thiếu dạng bào chế | 5.124 |
| Chỉ thiếu hàm lượng | 714 |
| Thiếu cả dạng bào chế và hàm lượng, đủ các trường sản phẩm khác | 4.713 |
| Các trường hợp khác, kể cả thiếu quy cách, hoạt chất, nhà sản xuất hoặc đơn vị tính | 1.041 |
| **Tổng** | **11.592** |

Ba nhóm đầu gồm **10.551 dòng**. Đây là số dòng kê khai cần rà soát. Nhiều dòng có thể cùng chỉ một sản phẩm.

Ba nguyên nhân còn lại gồm:

- **4.328 dòng không còn hiệu lực kê khai giá.** Trạng thái này không đủ để kết luận SĐK hết hiệu lực hay lô thuốc hết hạn sử dụng.
- **2.807 dòng không đạt điều kiện SĐK.** Trong đó, 470 dòng trống và 2.337 dòng có giá trị ngoài mẫu hiện hỗ trợ, chẳng hạn SĐK mới kèm SĐK cũ hoặc số công văn. Cần xác minh từng loại trước khi đưa vào danh mục.
- **13 dòng có ngày kê khai không đạt yêu cầu.** Hệ thống cần thời điểm kê khai hợp lệ để chọn bản ghi mới nhất.

## 3. Trùng SĐK là vấn đề riêng

Hệ thống hiện phân biệt sản phẩm theo SĐK, tên thuốc, hoạt chất, hàm lượng, dạng bào chế và nhà sản xuất. Khác biệt ở một trong các trường này có thể tạo thêm dòng dù cùng SĐK.

| Chỉ tiêu trước khi sửa trùng | Kết quả |
|---|---:|
| Bản ghi thuốc DAV | 19.132 |
| SĐK duy nhất | 17.859 |
| SĐK xuất hiện trên nhiều dòng | 1.120 |
| Chênh lệch nếu mỗi SĐK chỉ hiển thị một dòng chính | 1.273 |

**1.273 dòng chênh lệch vẫn nằm trong 19.132 bản ghi hiện tại.** Không trừ số này khi giải thích mức giảm từ 40.389 xuống 19.132. Một số bản ghi cùng SĐK có thể khác hàm lượng hoặc dung tích thực tế.

## 4. Kiến nghị cho PM và PO

1. **Rà soát độ bao phủ của danh mục.** Ưu tiên nhóm thiếu thông tin có 7.822 SĐK chưa xuất hiện trong danh mục. Đề nghị nghiệp vụ xác định trường nào bắt buộc để tra cứu và trường nào cần xác minh trước khi sử dụng. Chưa thể coi 7.822 SĐK này là số sản phẩm có thể bổ sung ngay.
2. **Theo dõi việc gom hiển thị theo SĐK thành hạng mục riêng.** Giữ khả năng tra cứu từng biến thể, quy cách, giá và nguồn kê khai. Dùng số SĐK duy nhất để đo mức độ lặp trên giao diện.

## Nguồn và phạm vi số liệu

- **Supabase VNMed24** — Bảng `dav_price_raw` có 40.389 dòng. Hai bảng `medicine_skus` và `medicine_prices` mỗi bảng có 20.480 dòng. Bảng `medicines` có 19.192 bản ghi, gồm 19.132 bản ghi DAV và 60 bản ghi ngoài DAV.
- **Tệp nguồn** — `dav_rag_20261223_225237_841091.csv` ngày 23/12/2026. Tệp OTC ngày 24/12/2026 có 5.248 dòng riêng, dùng để đối chiếu phân loại thuốc và không cộng vào số dòng giá.
- **Cách kiểm tra** — Đếm trực tiếp trên Supabase, chạy lại [quy tắc lọc và tổng hợp DAV](../backend/app/dav.py#L53-L112) trên tệp nguồn và đối chiếu danh sách mã sản phẩm với database. Số liệu khớp với [kết quả nhập danh mục](../specs/005-real-medicine-catalog/results.md).
