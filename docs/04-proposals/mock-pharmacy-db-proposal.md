# Đề xuất Plan B · Cơ sở dữ liệu giả lập cho kho thuốc, bán hàng và vận chuyển

| Thông tin | Nội dung |
|---|---|
| Dự án | ShipPhamacy / VNMED24 |
| Người xem xét | Product Owner (PO) và Project Manager (PM) |
| Ngày đề xuất | 24/12/2026 |
| Phiên bản | 1.0 · Chờ phê duyệt trước khi triển khai |
| Nền tảng | Đặc tả 001-prescription-oms và mã nguồn local tại `119524a` |
| Công sức dự kiến | 5–7,5 ngày công của một lập trình viên backend, gồm kiểm thử và tài liệu |

## 1. Quyết định đề nghị phê duyệt

Đề nghị PO và PM duyệt việc xây dựng **một cơ sở dữ liệu (CSDL) PostgreSQL riêng cho phát triển và demo**, sử dụng danh mục thuốc từ Cục Quản lý Dược (DAV) kết hợp với giá bán, tồn kho và giao dịch giả lập. Nhóm có thể kiểm tra một đơn bán từ dòng thuốc đã duyệt đến báo giá, lô xuất và lịch sử giao hàng ngay cả khi chưa có dịch vụ đọc ảnh.

[MVP 001](../specs/001-prescription-oms/spec.md) hiện để dược sĩ nhập tình trạng còn hàng và giá, đồng thời loại quản lý tồn kho và giữ hàng khỏi phạm vi. Plan B đề nghị mở rộng **ở tầng dữ liệu** để chuẩn bị cho tích hợp sau này. Việc duyệt đề xuất này chưa thay đổi phạm vi chức năng người dùng hay tiêu chí nghiệm thu 14 story của MVP.

| Người duyệt | Quyết định cần chốt |
|---|---|
| PO | Duyệt phạm vi dữ liệu, quy tắc giá và kho, các trạng thái giao dịch mẫu và tiêu chí nghiệm thu tại mục 6. |
| PM | Duyệt nguồn lực, vị trí công việc trong lịch dự án, môi trường riêng và phương án xử lý khác biệt với backend v2. |

## 2. Cơ sở đề xuất

Đã kiểm tra hai tệp CSV trong `dataset/data_bo_yte/data/`. Bản giá trùng ở thư mục cha và các tệp mẫu được loại khỏi phép đếm.

| Nguồn | Kết quả kiểm tra | Cách sử dụng |
|---|---|---|
| `dav_rag_20261223_225237_841091.csv` | 40.389 dòng kê khai giá. Có 21.660 dòng qua bộ lọc sơ bộ chặt, trước khi loại trùng. | Lấy tên, hoạt chất, hàm lượng, dạng bào chế, quy cách, nhà sản xuất và giá tham khảo. |
| `dav_otc_rag_20261224_113730_767796.csv` | 5.248 dòng thuốc không kê đơn (OTC). Chỉ 401 dòng khớp với bảng giá theo số đăng ký hiện tại hoặc cũ. | Đối chiếu phân loại. Trường hợp chưa đủ căn cứ giữ trạng thái chưa xác định. |

**Giới hạn của dữ liệu**. Cột giá bán lẻ trống toàn bộ, chỉ 7 dòng có giá bán lẻ dự kiến dương và không có số lượng tồn kho. Một số thuốc xuất hiện nhiều lần do khác quy cách hoặc lần kê khai. Vì vậy, số dòng nguồn không đại diện cho số sản phẩm riêng biệt. Giá, lô, hạn dùng từng lô, tồn kho và vận đơn trong bản demo đều do hệ thống tạo giả lập.

## 3. Phạm vi bàn giao

| Hạng mục | Kết quả dự kiến |
|---|---|
| Danh mục | Chuẩn hóa và loại trùng dữ liệu DAV, tạo mã mặt hàng theo quy cách và đơn vị bán (SKU), lưu nguồn và báo cáo các dòng bị loại. |
| Giá và kho | Một kho, giá bán mẫu, tồn theo lô, hạn dùng, lượng giữ, lịch sử nhập và xuất. Có lệnh bổ sung hàng. |
| Đơn thuốc và bán hàng | Tạo trực tiếp dữ liệu mẫu cho đơn thuốc, phiên bản ảnh giả lập, kết quả duyệt, báo giá, đơn bán và chi tiết từng dòng. |
| Vận chuyển | Mã vận đơn, người nhận và địa chỉ giả lập, thời gian dự kiến, lịch sử do tài khoản dược sĩ mẫu cập nhật. Phí bằng 0 đồng. |
| Công cụ và tài liệu | Migration Alembic, cấu hình Docker riêng, lệnh tạo và kiểm tra dữ liệu, sơ đồ quan hệ, từ điển dữ liệu, hướng dẫn chạy và báo cáo kiểm thử. |

**Để giai đoạn sau** — API nghiệp vụ, giao diện web, VLM/OCR, RAG và chatbot. Không tích hợp đơn vị vận chuyển thật, thanh toán, nhà cung cấp hoặc dữ liệu bệnh nhân thật. Bản bàn giao được nghiệm thu bằng lệnh, truy vấn và kiểm thử CSDL.

### Quy mô bản demo mặc định

| Nhóm | Số lượng mục tiêu |
|---|---|
| Danh mục và kho | Toàn bộ sản phẩm đạt điều kiện, chọn 1.000 SKU kinh doanh, 1 kho và 2.000–3.000 lô |
| Tài khoản mẫu | 100 khách hàng và 3 dược sĩ |
| Giao dịch | 300 đơn thuốc, 250 báo giá, 200 đơn bán và 160 vận đơn |
| Tồn cuối sau khi tạo giao dịch | 650 SKU đủ hàng, 150 sắp hết, 100 hết hàng, 50 có lô sắp hết hạn, 50 chỉ còn lô hết hạn |

Các nhóm tồn cuối được tính riêng, mỗi SKU thuộc một nhóm. Ngoài bản `demo`, có bản `small` gồm 50 SKU và 10 đơn bán để kiểm thử nhanh, cùng bản `full` dùng toàn bộ SKU đủ điều kiện và 1.000 đơn bán để kiểm thử quy mô lớn.

## 4. Quy tắc nghiệp vụ đề nghị PO duyệt

| Nội dung | Quy tắc áp dụng cho dữ liệu mẫu |
|---|---|
| Nhận diện thuốc | Đối chiếu số đăng ký, tên, hoạt chất, hàm lượng, dạng bào chế và nhà sản xuất. Tách SKU theo quy cách và đơn vị bán. Không tự quy đổi hộp, vỉ, viên. |
| Phân loại | Chỉ ghi OTC khi thông tin khớp và không có dấu hiệu hết hạn hoặc rút đăng ký. Chỉ ghi RX khi có nguồn xác minh thuốc kê đơn. Các trường hợp khác giữ UNKNOWN. |
| Giá | Chọn giá buôn dự kiến dương của lần kê khai hợp lệ mới nhất theo SKU. Giá nhập mẫu bằng giá tham khảo. Giá bán mẫu bằng 120% giá nhập, làm tròn lên 100 đồng. Hệ số chỉ dùng cho demo. |
| Tồn khả dụng | Cộng tồn vật lý trừ lượng đang giữ của các lô còn hạn và không bị khóa. Ưu tiên lô hết hạn sớm, có thể lấy nhiều lô cùng SKU. |
| Báo giá | Chỉ gửi khi đơn thuốc đã duyệt và đủ toàn bộ hàng các dòng được chọn bán. Dòng thiếu hàng (`INSUFFICIENT_STOCK`/`OUT_OF_STOCK`) thì dược sĩ chọn không bán thuốc đó cho đơn này (hoặc giữ bản nháp đến khi bổ sung kho). Không tự giảm số lượng để bán một phần hoặc tự đổi thuốc. |
| Xác nhận | Kiểm tra lại tồn khi khách xác nhận. Nếu thiếu, không tạo đơn hoặc giữ một phần. Nếu đủ, tạo một đơn bán và giữ hàng trong cùng giao dịch. Lưu cố định giá và thông tin từng dòng. |
| Hủy và giao hàng | Hủy trước khi giao thì giải phóng lượng giữ. Khi bắt đầu giao, xuất kho và xóa lượng giữ tương ứng. Hoàn tất giao không trừ kho lần nữa. |
| Vai trò | Giữ BUYER và PHARMACIST. Dữ liệu mẫu ghi nhận khách sở hữu đơn và dược sĩ thực hiện các bước duyệt, chuẩn bị và cập nhật giao hàng. |

### Phân bổ 200 đơn bán mẫu

| Trạng thái | Số đơn | Tác động lên kho | Vận đơn |
|---|---:|---|---:|
| Đã xác nhận | 25 | Đang giữ | 0 |
| Đang chuẩn bị | 35 | Đang giữ | 35 |
| Đang giao | 40 | Đã xuất | 40 |
| Hoàn tất | 85 | Đã xuất | 85 |
| Đã hủy trước khi giao | 15 | Đã giải phóng lượng giữ | 0 |
| **Tổng** | **200** | | **160** |

Ví dụ nghiệm thu với một lô còn hạn có 100 viên. Khi xác nhận mua 20 viên, tồn vật lý vẫn là 100 và còn 80 viên khả dụng. Nếu khách hủy, tồn khả dụng trở lại 100. Nếu bắt đầu giao, tồn vật lý giảm còn 80, lượng giữ về 0 và việc hoàn tất giao vẫn giữ nguyên 80 viên.

## 5. Kế hoạch triển khai và rủi ro

| Giai đoạn | Đầu ra để kiểm tra | Ngày công |
|---|---|---:|
| 0. Chốt thiết kế | Đặc tả 002, sơ đồ quan hệ, đối chiếu v2, CSDL demo biệt lập | 0,5–1 |
| 1. Nhập DAV | Danh mục, liên kết nguồn và báo cáo chất lượng | 1–1,5 |
| 2. Tạo giá và kho | SKU, giá, lô, số dư, lịch sử kho và lệnh bổ sung | 1–1,5 |
| 3. Tạo giao dịch | Đơn thuốc, báo giá, đơn bán và phân bổ theo lô khớp nhau | 1–1,5 |
| 4. Tạo vận đơn | Thông tin giao nhận và lịch sử theo đúng trình tự | 0,5 |
| 5. Nghiệm thu | Kiểm thử, đối soát, tài liệu khởi tạo và báo cáo bàn giao | 1–1,5 |
| **Tổng** | **Một lập trình viên backend** | **5–7,5** |

PM cần bố trí phần công sức này trong [lịch MVP hiện tại](../specs/001-prescription-oms/plan.md) trước khi cam kết ngày hoàn thành. Ước tính chưa bao gồm hợp nhất backend v2, phát triển API hay giao diện.

| Rủi ro | Biện pháp kiểm soát |
|---|---|
| Migration 0002 của v2 trên origin/main tại `a9c0394` có lệnh xóa bảng v1 | Dùng nền local `0001_foundation` và CSDL `vnmed24_mock` có vùng lưu trữ riêng. Không chạy migration v2 trên dữ liệu hiện có. Nếu đổi nền, đánh giá lại thiết kế và công sức trước khi tiếp tục. |
| Nhầm dữ liệu mô phỏng với thông tin kinh doanh hoặc chuyên môn | Gắn nguồn và nhãn giả lập. Tách giá tham khảo, giá bán và hạn dùng từng lô. Không dùng phân loại mẫu để quyết định bán thuốc thực tế. |
| Chạy lặp làm tăng tồn hoặc thay đổi lịch sử | Dùng mã ổn định, mã yêu cầu bổ sung kho và giao dịch có thể hoàn tác khi lỗi. Đối soát sau mỗi lần tạo dữ liệu. |
| Tệp DAV không đi kèm Git | Ghi rõ tên tệp và mã kiểm tra. Chỉ đọc CSV gốc. Nếu thiếu hoặc sai tệp, dừng trước khi ghi và báo nguyên nhân. |
| Ảnh hưởng môi trường hiện tại | Giữ nguyên bộ dữ liệu khởi tạo mặc định. Chỉ cho công cụ ghi vào CSDL mock hoặc test được chỉ định, từ chối Supabase. |

## 6. Tiêu chí nghiệm thu

- [ ] **Nguồn dữ liệu** — Đọc đủ 45.637 dòng từ hai tệp đã khảo sát. Báo cáo tách rõ số dòng nhận, loại và gộp trùng. Mọi SKU kinh doanh đều có nguồn truy xuất và giá bán dương.
- [ ] **Quy mô** — Bản demo đạt số lượng và phân bổ tại mục 3 và 4. Không chứa dữ liệu cá nhân thật.
- [ ] **Kho** — Không có tồn âm, giữ vượt tồn, cấp phát mới từ lô hết hạn hoặc chênh lệch giữa số dư và lịch sử. Hai giao dịch tranh lượng hàng cuối chỉ có một giao dịch thành công.
- [ ] **Đơn bán** — Mỗi đơn có đúng một báo giá nguồn đã chấp thuận và đủ chi tiết. Không tạo đơn trùng. Thay đổi giá danh mục không làm đổi giá đã chốt.
- [ ] **Giao hàng** — Mọi vận đơn liên kết đúng đơn bán, có lịch sử theo thứ tự thời gian và phí bằng 0. Hủy giải phóng đúng lượng giữ, hoàn tất không xuất kho lần hai.
- [ ] **Tái lập** — Cùng nguồn, tham số sinh dữ liệu và ngày tham chiếu cho cùng kết quả nghiệp vụ trên CSDL mới. Chạy lại không nhân bản dữ liệu hoặc ghi đè tồn đã bổ sung.
- [ ] **Bàn giao** — Thành viên khác tự khởi tạo, bổ sung kho và đối soát theo hướng dẫn. Toàn bộ ca kiểm thử bắt buộc và kiểm thử hồi quy nền hiện tại đều đạt.

## 7. Ý kiến phê duyệt

| Người duyệt | Quyết định | Họ tên và ngày | Điều kiện hoặc yêu cầu điều chỉnh |
|---|---|---|---|
| PO · Phạm vi và nghiệp vụ | ☐ Duyệt ☐ Cần chỉnh ☐ Chưa duyệt | | |
| PM · Nguồn lực và tiến độ | ☐ Duyệt ☐ Cần chỉnh ☐ Chưa duyệt | | |

**Mốc bắt đầu dự kiến** ____________________  **Mốc nghiệm thu dự kiến** ____________________

Sau khi PO và PM thống nhất phạm vi và lịch, nhóm sẽ lập đặc tả chi tiết và triển khai theo các giai đoạn trên. Mọi đề xuất mở rộng sang API, giao diện hoặc xử lý ảnh sẽ được xem xét riêng.
