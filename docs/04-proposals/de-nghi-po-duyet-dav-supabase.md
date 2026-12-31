# VNMed24 | Đề nghị PO duyệt thử nghiệm danh mục thuốc DAV trên Supabase

**Ngày báo cáo:** 29/12/2026 · **Phân hệ:** Tra cứu thuốc · **Trạng thái:** Đã kiểm thử trên máy nội bộ (local), chờ PO duyệt

## 1. Quyết định cần PO phê duyệt

Đề nghị PO cho phép nhóm kỹ thuật **nạp hai bảng bổ sung lên môi trường thử nghiệm dùng chung (Supabase staging)** sau khi đáp ứng các điều kiện an toàn ở mục 5. Người dùng sẽ thấy một dòng chính cho mỗi số đăng ký (SĐK), có thể mở để xem từng sản phẩm, hàm lượng, nhà sản xuất, quy cách và giá kê khai.

Trên local, danh sách giảm từ **19.132 xuống 17.859 dòng**. Người dùng vẫn xem được đủ 19.132 sản phẩm và 20.480 quy cách đóng gói (SKU). Ví dụ, Cholator trước đây chiếm 8 dòng. Nay người dùng mở một nhóm SĐK để xem đủ 8 biến thể.

**Supabase hiện chỉ được kiểm tra ở chế độ đọc.** Đề nghị này chưa bao gồm phát hành chính thức, sửa dữ liệu thuốc gốc, thay đổi giá giao dịch hay tự động phê duyệt các trường hợp còn nghi vấn.

## 2. Vì sao 40.389 dòng nguồn còn 17.859 dòng tra cứu?

| Bước | Kết quả | Giải thích |
|---|---:|---|
| Tiếp nhận dữ liệu DAV | 40.389 dòng giá | Một thuốc có thể được kê khai nhiều lần và có nhiều quy cách. Nguồn OTC có 5.248 dòng riêng để đối chiếu thuốc không kê đơn. |
| Lọc theo quy tắc nhập hiện hành | 21.649 dòng giá | 18.740 dòng chưa đạt điều kiện, gồm 4.328 kê khai hết hiệu lực, 2.807 SĐK trống hoặc ngoài mẫu, 11.592 dòng thiếu thông tin và 13 dòng lỗi ngày. |
| Tổng hợp các lần kê khai | 20.480 SKU | Giảm 1.169 dòng khi chọn lần kê khai mới nhất cho từng sản phẩm, quy cách và đơn vị tính. |
| Tổng hợp quy cách theo sản phẩm | 19.132 sản phẩm | Đây là số bản ghi thuốc DAV trước khi gom theo SĐK. |
| Gom danh sách theo SĐK trên local | **17.859 nhóm** | Giảm 1.273 dòng hiển thị cấp đầu. Mọi biến thể và SKU vẫn truy xuất được. |

Trong **1.120 SĐK có nhiều dòng**, 107 nhóm chỉ khác cách ghi khi bỏ ký tự phân cách, 154 nhóm còn khác thông tin nhà sản xuất và 859 nhóm còn khác tên, hoạt chất, hàm lượng hoặc dạng bào chế. Một số khác biệt phản ánh sản phẩm thực tế, chẳng hạn dung tích 250 ml và 500 ml. Vì vậy, hệ thống chỉ gom để tra cứu và giữ riêng từng biến thể.

## 3. Ba giai đoạn đã hoàn thành trên local

| Giai đoạn | Công việc và kết quả kiểm tra |
|---|---|
| 1. Làm sạch và đối soát | Chuẩn hóa khóa so sánh, phân loại dòng thiếu và dòng trùng, lập lịch sử giá và ánh xạ về nguồn. Hai lần chạy cho 12 tệp giống nhau từng byte. Đạt 7/7 bài kiểm thử. |
| 2. Tích hợp tra cứu | Dựng PostgreSQL riêng, bổ sung API và giao diện nhóm. Quét 179 trang, không lặp SĐK. Tìm “paracetamol” trả đủ 268 sản phẩm trong 251 nhóm. Đạt 5/5 bài kiểm thử Edge, gồm màn hình 375 px. |
| 3. Mô phỏng Supabase | Dùng cấu trúc danh mục tương tự Supabase với ID khác và tài khoản API giới hạn quyền. Đạt lại 5/5 bài kiểm thử Edge. Hệ thống từ chối dữ liệu sai SĐK hoặc giá, hoàn tác thành công và vẫn ẩn giá xung đột khi tắt gom nhóm. |

Nhóm kỹ thuật đã sao lưu và khôi phục thành công **dữ liệu mô phỏng** sang một database local khác. Chưa sao lưu hoặc thử phục hồi dữ liệu Supabase thật. Mô phỏng chỉ bao phủ phân hệ danh mục DAV.

## 4. Các trường hợp cần nghiệp vụ xác minh

| Phát hiện | Cách xử lý đề xuất khi chạy thử |
|---|---|
| 11.592 dòng thiếu thông tin | 781 dòng có một phương án bổ sung, 53 dòng có nhiều phương án, 9.717 dòng chưa tìm được đối chiếu và 1.041 dòng thiếu trường khác. Giữ trong danh sách chờ, chưa tự điền hay nhập thêm sản phẩm. |
| 501 SĐK có khác biệt về nhà sản xuất | Hiển thị cảnh báo và giữ nguyên tên từng cơ sở. Dược sĩ xác nhận trước khi hợp nhất thông tin. |
| 469 SĐK trong nhóm nhiều sản phẩm có giá khác nhau | Ưu tiên 260 SĐK có chênh lệch cùng quy cách và đơn vị. Hiển thị giá theo từng SKU kèm ngày kê khai và nguồn. |
| Cophadroxil 500, SĐK `VD-31429-19` | Cùng SKU có hai giá 2.850 và 3.000 đồng/viên ngày 20/05/2019. Hiển thị “Chờ xác minh” thay cho giá, kể cả khi mở liên kết cũ. Đây là trường hợp riêng ngoài 260 SĐK trên. |
| Hạn đăng ký | Chỉ 141 SĐK khớp mã hiện tại hoặc mã cũ trong nguồn OTC. Bốn trường hợp cần xác minh là Vilanta, Vadol 325-L, Sedno và Tatanol A.F. Chưa kết luận tình trạng lưu hành hoặc hạn sử dụng từng lô. |

Các cảnh báo có thể cùng xuất hiện trên một SĐK. Con số 501 bao gồm cả những nhóm có thêm khác biệt khác ngoài nhà sản xuất.

## 5. Phương án nạp lên Supabase staging

Đối chiếu chỉ đọc cho thấy mã SKU, mã thuốc, SĐK và giá gốc trên Supabase khớp với mốc local. **Không cần nhập lại 40.389 dòng giá.** Đề xuất dùng lại ID thuốc hiện có và chỉ tạo hai bảng sau.

| Bảng mới | Dự kiến | Mục đích |
|---|---:|---|
| `vnmed24.registration_groups_v1` | 17.859 dòng | Tổng hợp số sản phẩm, số quy cách và cảnh báo theo SĐK. |
| `vnmed24.price_status_v1` | 20.480 dòng | Cho phép hiển thị 20.479 giá và giữ 1 SKU chờ xác minh. Giá gốc được giữ nguyên. |

### Điều kiện và trình tự triển khai

1. **Trước khi ghi:** Có phê duyệt của PO và xác nhận lịch triển khai với PM. Hoàn tất chứng chỉ kết nối và quyền tài khoản ứng dụng, quản trị. Hiện máy triển khai còn thiếu các tệp kết nối này.
2. **Sao lưu và diễn tập:** Sao lưu vùng dữ liệu `vnmed24` trên Supabase thật, thử khôi phục ở PostgreSQL 17 biệt lập và kiểm tra số liệu, ID, quyền truy cập. Chạy thử bộ nạp trên bản phục hồi. Dừng nếu không khôi phục được hoặc dữ liệu nguồn thay đổi so với mốc đã duyệt.
3. **Nạp thử:** Tạo và nạp hai bảng trong cùng một giao dịch. Chỉ cấp quyền đọc hai bảng mới cho tài khoản API. Nếu phát hiện bảng đã tồn tại, sai mã, sai giá hoặc sai số lượng, dừng và hoàn tác giao dịch.
4. **Nghiệm thu staging:** Kiểm tra đủ 17.859 nhóm, 19.132 sản phẩm, 20.480 SKU, liên kết ID cũ, bộ lọc, cảnh báo và giá chờ xác minh. Đối chiếu lại quyền thực tế và xác nhận dữ liệu gốc không thay đổi.
5. **Nếu có lỗi sau khi bật:** Tắt gom nhóm và tiếp tục ẩn giá tranh chấp. Nếu chưa bảo đảm được điều này, tạm ẩn giá. Báo PM/PO trước khi thực hiện bất kỳ thao tác khôi phục đè nào.

## 6. Phiếu quyết định của PO

Phạm vi duyệt là **thử nghiệm trên Supabase staging theo mục 5**. Nhóm kỹ thuật sẽ báo cáo kết quả và xin quyết định phát hành chính thức riêng.

- [ ] **Đồng ý có điều kiện** — cho phép nạp hai bảng sau khi đủ điều kiện kết nối, sao lưu và thử phục hồi.
- [ ] **Yêu cầu điều chỉnh** — ghi rõ nội dung cần sửa trước khi triển khai.
- [ ] **Tạm hoãn** — giữ nguyên Supabase và tiếp tục đối soát ở local.

**Ý kiến của PO:** ............................................................................

**Người duyệt:** ........................................ **Ngày duyệt:** ............................

---

*Mốc kỹ thuật để truy xuất trong kho VNMed24: `9b2e6b6` (làm sạch), `9efdb69` (tra cứu local), `4ea4998` (mô phỏng Supabase). Số liệu dựa trên hai tệp DAV ngày 23–24/12/2026.*
