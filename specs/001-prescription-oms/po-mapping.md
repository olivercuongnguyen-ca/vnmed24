# VNMED24 · Đối chiếu nguồn và quyết định

Ngày 23/12/2026, người dùng yêu cầu đồng bộ tài liệu theo 14 story đề xuất trong 6 tuần. Đây là quyết định về kế hoạch tài liệu. Bản PO tối giản là bản nháp, cả bốn tài liệu v1.0 đều ghi Draft – Pending Approval.

## Nguồn ưu tiên trong D:\ThuctapV

| Nguồn | Phần áp dụng |
|---|---|
| VNMED24 Kế hoạch PO bản tối giản.docx §1–6 | Hai vai trò, M-01–10, giao mô phỏng, giá và tình trạng hàng nhập tay |
| MVP Scope Definition Report · DOC-MVP-01 III, VII, X, XIII | 6 epic, 14 story, quyền RAG, dữ liệu và mục tiêu nghiệm thu |
| API Contract Specification · DOC-16 | 20 API Core, 5 API tích hợp, CT-01–20, quyền và lỗi |
| Project Timeline & Execution Roadmap · DOC-TIMELINE-01 | Sáu sprint, phân công, năm mốc kiểm soát |
| MVP Demonstration Script · DOC-DEMO-01 | Trạng thái giao hàng, 12 kịch bản và thang điểm |

Ưu tiên các nguồn trên theo lĩnh vực khi khác thiết kế cũ. [Bản rà soát](../../docs/vnmed24-review.md) mô tả chênh lệch trước đồng bộ. Bản lưu trong archive/pre-po không áp dụng cho MVP hiện tại.

## Ma trận truy vết

EP-01 đăng nhập, EP-02 tiếp nhận và đọc ảnh, EP-03 kiểm duyệt, EP-04 báo giá, EP-05 quản lý đơn hàng, EP-06 trợ lý tra cứu. US trong [tasks](tasks.md) dùng cùng số thứ tự với M. Cột demo ghi số DEMO trong DOC-DEMO-01.

| Story | Epic | Sprint | Yêu cầu | API | Kiểm thử | Demo |
|---|---|---|---|---|---|---|
| M-01 · Đăng nhập và phân quyền | EP-01 | 1 | FR-01 | API-01–03 | U01 | 01, 12 |
| M-02 · Gửi ảnh đơn thuốc | EP-02 | 2 | FR-02 | API-04–06 | U02 | 02, 07 |
| M-03 · Đọc đơn bằng AI | EP-02 | 2 | FR-03 | AI-01 | U03 | 03, 07 |
| M-04 · Kiểm tra và duyệt | EP-03 | 3 | FR-04 | API-07–08 | U04 | 04 |
| M-05 · Từ chối và bổ sung | EP-03 | 3 | FR-05 | API-09–11 | U05 | 07 |
| M-06 · Lập báo giá | EP-04 | 4 | FR-06 | API-12–13 | U06 | 05 |
| M-07 · Xác nhận báo giá | EP-04 | 4 | FR-07 | API-14 | U07 | 05 |
| M-08 · Hủy báo giá hoặc đơn | EP-05 | 5 | FR-08 | API-15,18 | U08 | 06 |
| M-09 · Cập nhật giao hàng | EP-05 | 5 | FR-09 | API-19 | U09 | 06 |
| M-10 · Theo dõi đơn hàng | EP-05 | 5 | FR-10 | API-16,17,20 | U10 | 06 |
| M-11 · Tra cứu thuốc tiếng Việt | EP-06 | 2–3 | FR-11 | AI-02–03 | U11 | 08 |
| M-12 · Trả lời có trích dẫn | EP-06 | 2–3 | FR-12 | AI-02–03 | U12 | 08, 12 |
| M-13 · Hỏi lại và từ chối an toàn | EP-06 | 2–4 | FR-13 | AI-02–03 | U13 | 10, 11, 12 |
| M-14 · Hỏi theo đơn đã duyệt | EP-06 | 3–5 | FR-14 | AI-02–05 | U14 | 09, 12 |

## Chênh lệch với nhánh GitHub

Đối chiếu ngày 23/12/2026 giữa nền tảng cục bộ 119524a và hai commit 6655dcc, a9c0394 trên origin/main. Hai commit không sửa bộ Spec Kit này. README v2 mô tả thêm SHIPPER, hoàn hàng, PDF, nguồn cung và quy tắc giá, đồng thời cho khách xem nháp. Những nội dung này chưa thuộc phạm vi 14 story từ năm nguồn. Giữ quyền xem nháp cho dược sĩ và giao hàng mô phỏng do dược sĩ cập nhật. Khi tích hợp, đối chiếu lại schema, router, quyền và trạng thái v2 trước khi thiết kế migration. Không coi mô tả README là bằng chứng đã đạt UAT.

## Quyết định chờ xác nhận

| Mã | Ai và khi nào | Đề xuất để lập kế hoạch |
|---|---|---|
| D01 | PO · S01 | Duyệt thêm EP-06 cho cả hai vai trò, tiêu chí và năng lực trong 6 tuần. Không mặc định đã duyệt. |
| D02 | Minh, Thắng và PO · cuối S02 | Scope đặt P95 RAG ≤10 giây, API đề xuất ≤15 giây. Đo cả hai trên cùng mẫu rồi chốt một ngưỡng trước nghiệm thu. |
| D03 | Minh, Thắng và PO · S01 | Đo tên, hàm lượng, số lượng, hướng dẫn sử dụng theo Demo. Xác nhận thêm dạng bào chế và đơn vị, chuẩn hóa, ghép dòng, cách tính điểm. |
| D04 | PO · S01 | Tạm chặn gửi báo giá thiếu hàng, không bán một phần, không cộng phí. Hủy trước SHIPPING theo DEMO-06. Xác nhận phạm vi đơn dược sĩ được xem. |
| D05 | Minh và Thắng · S01 | Chốt xác thực nội bộ, cách tải ảnh, giới hạn tệp, quyền đọc ảnh, trích dẫn, lỗi và từ điển trạng thái trong [hợp đồng](contracts/oms.md). |
| D06 | Cương và PO · S01 | Chỉ định người duyệt dược, duyệt quyền dùng nguồn, xác nhận lịch nghỉ và giờ cam kết. Xin bổ sung phần bị thiếu ở Scope XV và Demo DD-06. |

Cương ghi người quyết định, ngày, bằng chứng và phiên bản tại đây khi có xác nhận. Thay đổi sau duyệt cần đánh giá tác động, PM rà soát, PO duyệt nếu đổi phạm vi hoặc tiêu chí, cập nhật tài liệu và kiểm thử lại.
