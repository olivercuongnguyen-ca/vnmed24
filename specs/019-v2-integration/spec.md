# 019 · Tích hợp VNMED24 V2 và tách Lab Antigravity

Ngày 28/12/2026 · Đã duyệt ngày 28/12/2026. Mục tiêu gồm tám ưu tiên P0–P2 và cách ly vùng nghiên cứu.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cài V2 độc lập và cách ly Lab (Priority: P0)
Thành viên cài từ nhánh mới trên máy không có thư mục nghiên cứu. Khi cung cấp tài nguyên được phép dùng, có thể đọc ảnh, tra tên gần đúng, tạo vector, xem nguồn và bật tóm tắt tùy chọn. Người nghiên cứu vẫn chạy được demo trong vùng riêng, không ghi vào dữ liệu V2. Khi thiếu tài nguyên, báo đúng thành phần thiếu.

### User Story 2 - Giao dịch và phân quyền (Priority: P0)
Khách gửi đơn, xem và xác nhận đúng báo giá. Dược sĩ kiểm tra chứng từ gốc, chỉnh dòng và giá, từ chối hoặc cho xuất hàng. Bên giao nhận cập nhật đúng thứ tự. Khách có thể hủy trước ngưỡng cho phép hoặc yêu cầu hoàn sau khi nhận. Dược sĩ quyết định hoàn. Kiểm tra cả chủ sở hữu và người khác trên cùng một đơn.

### User Story 3 - Duyệt nháp và báo giá trên web (Priority: P1)
Từ nháp đã có, khách gửi duyệt không tải ảnh lần hai. Dược sĩ xem đúng ảnh và phiên bản. Sửa báo giá phải được khách xác nhận lại. Giá vốn, đường dẫn lưu trữ và khóa nội bộ không hiển thị cho khách hay giao nhận.

### User Story 4 - Độ ổn định và khả năng bảo trì (Priority: P1)
Nhóm thử ảnh và tư vấn cùng lúc, ghi thời gian chờ và lỗi. Hai màn hình demo vẫn hoạt động sau khi gỡ vòng import.

### User Story 5 - Theo dõi thay đổi (Priority: P2)
Nhóm xem đồ thị cập nhật khi thay đổi mã, nhận báo cáo các nhóm liên kết yếu và phân biệt liên kết thực với suy luận. Người đánh giá đối chiếu commit đã kiểm thử với nhánh GitHub.

### Edge Cases
Nháp của người khác, sửa đồng thời, giá vượt trần, thiếu số lượng, thiếu tồn, gửi lại yêu cầu, xác nhận sau sửa, xuất và hủy cùng lúc, hoàn hai lần, nguồn bị thu hồi, worker bận hoặc mất kết nối, thiếu mô hình, đổi tên hoặc xóa tệp, nhánh remote thay đổi.

## Requirements *(mandatory)*
### Functional Requirements
- FR01. Tách vùng nghiên cứu, bảo toàn thay đổi chưa commit và dữ liệu riêng. Mã V2 chạy không cần thư mục Lab.
- FR02. Thực hiện đủ bảy thao tác khách và giao nhận, bảy thao tác dược sĩ trong [hợp đồng](contracts/oms.md). Kiểm tra quyền ở máy chủ, không tiết lộ chứng từ ngoài quyền.
- FR03. Một nháp không sinh nhiều giao dịch do gửi lặp. Báo giá gắn với phiên bản nháp, người duyệt, dòng hàng và tổng. Không tự đặt số lượng bị thiếu. Tính giá bằng số nguyên, giữ trần giá đối tác 130% giá vốn.
- FR04. Thay đổi trạng thái hợp lệ có lịch sử. Ghi đơn, sự kiện và biến động tồn nguyên tử. Ngăn tồn âm, xác nhận sai phiên bản và tác động kép.
- FR05. Màn hình theo vai trò thể hiện trạng thái, lỗi và hành động kế tiếp. Hỏi đáp tiếp tục tách khỏi giao dịch.
- FR06. Gỡ phụ thuộc vòng giao diện Lab, thử tải hỗn hợp và đo độ trễ. Rà soát năm nhóm trong báo cáo Graphify, ghi bằng chứng và đề xuất từng nhóm.
- FR07. Tự động làm mới đồ thị V2 sau thay đổi mã. Tách đồ thị Lab và tài liệu riêng. Không xuất khóa, ảnh đơn, tài nguyên mô hình, PDF, bản sao DB hoặc cache lên repo công khai.
- FR08. Đưa mã sản phẩm đã kiểm tra lên GitHub bằng nhánh riêng và PR, xác minh SHA và kết quả CI. Không ghi đè main hoặc thay đổi staging.

### Key Entities
Người dùng, nháp có phiên bản, đơn và dòng báo giá, chứng từ, xác nhận, sự kiện, biến động tồn, yêu cầu hoàn, tài nguyên worker, bản đồ phụ thuộc.

## Success Criteria *(mandatory)*
### Measurable Outcomes
- SC01. Bản clone độc lập vượt kiểm thử cài đặt và ba tác vụ AI với tài nguyên cấu hình riêng. Lab còn nguyên dữ liệu và không cần dịch vụ V2.
- SC02. 14/14 thao tác có kiểm thử thành công, sai quyền và lỗi phù hợp. Không trả 501. Không tạo thêm đơn hoặc biến động tồn khi gửi lặp.
- SC03. Trình duyệt chạy xuyên suốt từ ảnh tới giao và hoàn, cùng nhánh hủy, từ chối và báo giá sửa. Không thể xem chéo đơn.
- SC04. Có số liệu theo tác vụ ở mức đồng thời 1, 2, 4 và 8. Không lẫn phản hồi, treo vô hạn hoặc lỗi chưa xử lý. Vòng import đã xác minh biến mất.
- SC05. Năm nhóm có kết luận. Thêm, sửa, đổi tên và xóa mã đều phản ánh trên đồ thị tự động. Đối chiếu nhánh GitHub, CI và clone sạch.

## Assumptions
Phạm vi là hệ thống thử nghiệm. Không kết nối thanh toán hoặc vận chuyển thật. Dữ liệu thử tách biệt. Không mở rộng sang tư vấn theo đơn hoặc tự động xuất bản nội dung chuyên môn.

## Clarifications
- 28/12 · Chọn V2 đủ 14 endpoint. Chỉ SHIPPER cập nhật giao hàng, PHARMACIST duyệt hoàn.
- 28/12 · Dược sĩ duyệt giá, khách xác nhận lại sau khi sửa. Trừ tồn nội bộ khi xuất. Hủy trước SHIPPING được bù tồn đúng một lần nếu đã xuất. Hoàn cả đơn sau giao, bù tồn một lần khi dược sĩ duyệt.
- 28/12 · ShipPhamacy-v2 là sản phẩm. Tách nghiên cứu từ ShipPhamacy sang VNMED24-Antigravity-Lab, giữ bản gốc tới khi đối soát, không push Lab.
