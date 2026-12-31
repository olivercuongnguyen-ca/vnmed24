# VNMED24: Báo cáo sản phẩm cho PO và PM
Phiên bản 1.0 (bản nháp chờ duyệt) · 23/12/2026 · Người nhận: Product Manager, Product Owner
## 1. Tóm tắt điều hành
VNMED24 quản lý vòng đời đơn hàng dược phẩm từ ảnh đơn thuốc đến giao hàng và đối soát. OMS là nguồn dữ liệu chính thức. AI chỉ đề xuất, người có chuyên môn xác minh, backend thực thi.
**K****ế****t lu****ậ****n đ****ề**** ngh****ị****:**
1. **GO** cho MVP 12 tuần, 4 người, chạy sandbox với dữ liệu giả lập.
2. **NO-GO** cho production ở mô hình hiện tại (bán lẻ thuốc kê đơn qua chat). Cần đổi mô hình và qua các cổng ở mục 12.
**PM và PO c****ầ****n ch****ố****t trong Sprint 1:**
1. Hướng production: chỉ bán thuốc không kê đơn, B2B, hay công cụ nội bộ cho nhà thuốc.
2. Phạm vi P0 và thứ tự cắt giảm khi trễ tiến độ.
3. Người cố vấn dược và đầu mối pháp lý.
Mốc 12 tuần cho ra MVP demo, chưa phải bản phát hành thương mại.
## 2. Bài toán, mục tiêu và phạm vi
Khách hàng mất thời gian tìm nơi có đủ thuốc. Doanh nghiệp đang xử lý thủ công việc đọc đơn, kiểm kho, báo giá, tìm nguồn, giao hàng và đối soát.

| Mục tiêu MVP | Cách đo |
| --- | --- |
| Số hóa tiếp nhận đơn thuốc | Đơn nháp được tạo trong ≤ 60 giây |
| Kiểm soát an toàn | 100% đơn được duyệt chuyên môn trước khi báo giá |
| Điều phối đa nguồn | Phân bổ được từng dòng thuốc theo kho và nhà cung cấp |
| Minh bạch tài chính | 100% đơn hoàn tất có đủ doanh thu và chi phí |

| Trong MVP | Sau MVP |
| --- | --- |
| Web chat, tải ảnh, AI trích xuất | Kênh khác (chỉ khi pháp lý cho phép) |
| Dược sĩ xác minh thủ công | Tích hợp đơn thuốc điện tử |
| OMS, kho nội bộ, nhà cung cấp nhập tay | Supplier API, đa kho nâng cao |
| Thanh toán và giao hàng giả lập | Cổng thanh toán, hãng vận chuyển thật |
| Lợi nhuận theo đơn | Dự báo tài chính, định giá động |

**Không làm ****ở**** m****ọ****i giai đo****ạ****n:** AI chẩn đoán, kê đơn, thay thuốc, đổi phác đồ hoặc tư vấn điều trị độc lập.
## 3. Cổng pháp lý và dữ liệu
Phần này là rà soát sơ bộ qua nguồn công khai, không thay thế ý kiến luật sư.

| Vấn đề | Tác động lên sản phẩm |
| --- | --- |
| Luật 44/2024/QH15, hiệu lực 01/07/2025: cấm bán lẻ qua TMĐT thuốc kê đơn (trừ trường hợp cách ly y tế do bệnh nhóm A), thuốc kiểm soát đặc biệt, thuốc hạn chế bán lẻ | Production phải chặn các nhóm này ở backend |
| Luật 54/2026/QH16, thông qua 21/11/2026, hiệu lực 01/03/2027: sửa quy định TMĐT dược, cấm bán qua livestream | Legal rà lại loại nền tảng được phép trước khi thiết kế kênh bán |
| Kênh bán hàng | Không coi Zalo, Messenger hay mạng xã hội là kênh bán thuốc hợp lệ khi chưa có ý kiến pháp lý |
| Luật BVDLCN 91/2025/QH15 và Nghị định 356/2025/NĐ-CP, hiệu lực 01/01/2026 | Dữ liệu sức khỏe là dữ liệu nhạy cảm: cần đồng ý kiểm chứng được, đánh giá tác động, đánh giá chuyển dữ liệu ra nước ngoài nếu dùng AI hoặc cloud ngoài Việt Nam |
| Nghị định 163/2025/NĐ-CP, điều kiện kinh doanh dược | Legal đối chiếu yêu cầu thông tin trên website, tư vấn và đóng gói vận chuyển |
| Luật Trí tuệ nhân tạo 134/2025/QH15 (chưa tra cứu trong đợt này) | Legal phân loại mức rủi ro của tính năng AI |

Việc có dược sĩ duyệt đơn **không** làm cho bán thuốc kê đơn trực tuyến trở nên hợp pháp.
## 4. Quy trình và quy tắc nghiệp vụ

| Bước | Chủ trì | Đầu ra | Điều kiện qua bước |
| --- | --- | --- | --- |
| 1. Gửi ảnh đơn | Khách | Mã đơn thuốc | Ảnh đúng định dạng, đủ rõ, có đồng ý xử lý dữ liệu |
| 2. AI trích xuất, tạo đơn nháp | Hệ thống | Đơn nháp | Trường không đọc được để trống và gắn cờ |
| 3. Xác minh | Dược sĩ | Đơn đã duyệt | Đã xử lý hết cảnh báo, đủ điều kiện kênh bán |
| 4. Tìm nguồn | Hệ thống, điều phối | Phân bổ, giữ hàng | Nhà cung cấp xác nhận số lượng, giá, ETA |
| 5. Báo giá | Hệ thống | Báo giá có phiên bản | Có thời hạn hiệu lực |
| 6. Xác nhận | Khách | Đơn chốt | Đúng phiên bản còn hiệu lực |
| 7. Mua hàng, đóng gói | Điều phối, kho | Kiện hàng | Kiểm lô, hạn dùng, chất lượng |
| 8. Giao hàng | Đơn vị vận chuyển | Trạng thái vận đơn | Cập nhật hợp lệ |
| 9. Đối soát | Tài chính | Đơn hoàn tất | Tiền và chi phí khớp |

**Quy t****ắ****c b****ắ****t bu****ộ****c**

| ID | Quy tắc |
| --- | --- |
| BR-01 | AI chỉ tạo đơn nháp |
| BR-02 | Thuốc không nhận diện được phải kiểm tra thủ công |
| BR-03 | AI không tự đổi thuốc, hàm lượng, liều hoặc hướng dẫn |
| BR-04 | Kiểm tồn kho độc lập cho từng loại thuốc |
| BR-05 | Phần thiếu chuyển sang nguồn ngoài |
| BR-06 | Xác nhận nguồn và giá nhập trước khi chốt báo giá |
| BR-07 | Khách xác nhận đúng phiên bản báo giá cuối |
| BR-08 | Giá hoặc số lượng đổi thì xác nhận lại |
| BR-09 | Chưa đạt điều kiện chuyên môn, pháp lý thì không giao |
| BR-10 | Lưu lịch sử mọi thay đổi giá, số lượng, trạng thái |
| BR-11 | Hủy đơn thì giải phóng hàng đã giữ |
| BR-12 | Tách lợi nhuận dự kiến và thực tế |
| BR-13 | Chặn thuốc hết hạn, bị thu hồi, không đủ điều kiện lưu hành |
| BR-14 | Cảnh báo dị ứng, sai lệch đơn chuyển người có chuyên môn |
| BR-15 | Mọi giao dịch qua kiểm tra điều kiện kinh doanh và kênh bán |

**Đ****ề**** xu****ấ****t b****ổ**** sung c****ầ****n PO duy****ệ****t:** báo giá và giữ hàng hết hạn sau 30 phút; hết hạn thì tự giải phóng tồn kho.
## 5. Kiến trúc và dữ liệu
Dùng **modular monolith** (NestJS, PostgreSQL) và một AI service riêng (Python/FastAPI). Frontend React/Next.js, lưu ảnh trên object storage tương thích S3, hàng đợi BullMQ nếu cần. Tech Lead xác nhận theo năng lực nhóm.

| Lớp | Thành phần |
| --- | --- |
| Giao diện | Customer Portal, Admin Portal |
| Lõi | OMS, báo giá, kho, nhà cung cấp, giao hàng, tài chính |
| AI | Kiểm tra ảnh, OCR/Vision, trích xuất, đối chiếu danh mục, điểm tin cậy |
| Dùng chung | RBAC, audit log, thông báo, giám sát |

**Nguyên t****ắ****c d****ữ**** li****ệ****u**
1. Tách đơn thuốc khỏi đơn hàng; tách danh mục, SKU, lô, tồn kho và bảng giá.
2. Phân bổ nguồn qua **Fulfillment Allocation** theo từng dòng và từng phần số lượng. Đơn mua hàng sinh ra từ phân bổ; khách chỉ thấy một mã đơn.
3. Lưu giá bán, giá vốn, chi phí tại thời điểm giao dịch.
4. Chống đơn trùng bằng idempotency key và unique constraint; giữ hàng trong database transaction.
5. Lưu ảnh gốc, kết quả AI, phiên bản model và mọi chỉnh sửa của người duyệt.
**Phân quy****ề****n:** dược sĩ duyệt đơn thuốc; điều phối báo giá và quản lý đơn; kho quản lý tồn; tài chính xem và đối soát; quản trị viên chỉ quản lý tài khoản, không mặc định được duyệt chuyên môn hay sửa số liệu tài chính.
## 6. Vòng đời trạng thái
Mỗi nhóm trạng thái là một state machine riêng. Đã giao không đồng nghĩa đã thu tiền hay đã hoàn tất.

| Nhóm | Trạng thái |
| --- | --- |
| Đơn hàng | DRAFT, PENDING_VALIDATION, NEEDS_CLARIFICATION, VALIDATED, SOURCING, AWAITING_CONFIRMATION, CONFIRMED, FULFILLING, COMPLETED, ON_HOLD, REJECTED, CANCELLED |
| Xác minh | PENDING, APPROVED, REJECTED |
| Cung ứng | PENDING, SOURCING, PARTIAL, FULFILLED |
| Thanh toán | UNPAID, PAID, REFUND_PENDING, REFUNDED |
| Giao hàng | PENDING, READY_TO_SHIP, SHIPPING, DELIVERED, FAILED, RETURNED |

| Chuyển trạng thái đơn | Điều kiện |
| --- | --- |
| PENDING_VALIDATION → VALIDATED | Dược sĩ duyệt, không còn cảnh báo mở |
| SOURCING → AWAITING_CONFIRMATION | Đủ nguồn, đã có báo giá |
| AWAITING_CONFIRMATION → CONFIRMED | Báo giá còn hiệu lực, kiểm lại nguồn đạt |
| CONFIRMED → FULFILLING | Đã tạo yêu cầu cung ứng |
| FULFILLING → COMPLETED | Giao thành công và đối soát xong |

## 7. Epic, backlog và tiêu chí nghiệm thu

| Epic | Nội dung | User story | Ưu tiên |
| --- | --- | --- | --- |
| EP-01 | Đăng nhập, RBAC, audit | US-01, 21 | P0 |
| EP-02 | Chat, tải ảnh, thông báo | US-02, 17 | P0 |
| EP-03 | AI đọc đơn thuốc | US-03, 04 | P0 |
| EP-04 | Dược sĩ xác minh | US-05 | P0 |
| EP-05 | Danh mục thuốc | US-06 | P0 |
| EP-06 | Đơn hàng, báo giá, hủy | US-07, 11, 12, 13, 18 | P0 |
| EP-07 | Kho, giữ hàng | US-08, 10, 15 | P0 |
| EP-08 | Nhà cung cấp, đơn nhập | US-09, 14 | P0 |
| EP-09 | Vận đơn, giao hàng | US-16 | P0 |
| EP-10 | Lợi nhuận, dashboard | US-19, 20 | P1 |
| Mở rộng | Đánh giá NCC, thanh toán và vận chuyển thật | US-22, 23, 24 | P2 |

Việc lưu snapshot giá và chi phí là P0 dù báo cáo tài chính là P1.

| Story | Given | When | Then |
| --- | --- | --- | --- |
| US-03 | Ảnh hợp lệ | Khách gửi ảnh | Tạo đơn nháp; trường không chắc được gắn cờ; không tự suy đoán |
| US-05 | Đơn chờ duyệt | Dược sĩ mở đơn | Xem ảnh gốc cạnh dữ liệu; sửa, duyệt, từ chối; lưu người và thời điểm |
| US-10 | Còn 1 đơn vị | Hai đơn giữ cùng lúc | Chỉ một đơn thành công, tồn kho không âm |
| US-13 | Báo giá còn hạn | Khách bấm xác nhận nhiều lần | Chốt một lần, lưu phiên bản giá; giá đổi thì báo giá lại |
| US-18 | Đơn đang xử lý | Hủy đơn | Giải phóng tồn kho, xử lý đơn nhập, ghi nhận hoàn tiền nếu có |

**Definition of Ready:** có quy tắc nghiệp vụ, thiết kế, tiêu chí nghiệm thu, API contract và dữ liệu thử.
**Def****inition of Done:** đạt tiêu chí nghiệm thu; code review; unit và integration test đạt; kiểm phân quyền; cập nhật API docs; không còn lỗi Critical/High; đã lên staging; PO nghiệm thu.
## 8. Yêu cầu phi chức năng
Các ngưỡng dưới đây là đề xuất, chưa được kiểm chứng.

| Hạng mục | MVP sandbox | Trước production |
| --- | --- | --- |
| Hiệu năng | AI ≤ 15 giây/ảnh; API p95 ≤ 1 giây | API p95 ≤ 500 ms, có load test |
| Sẵn sàng | Chạy ổn định khi demo | ≥ 99,5%/tháng |
| Khôi phục | Backup hằng ngày | RPO ≤ 15 phút, RTO ≤ 4 giờ, đã diễn tập |
| Bảo mật | HTTPS, RBAC, không dùng dữ liệu thật | Mã hóa lưu trữ, MFA nội bộ, kiểm thử xâm nhập |
| Dữ liệu | Dữ liệu giả lập | Chính sách lưu và xóa, quy trình xử lý sự cố lộ dữ liệu |
| Vận hành | Log lỗi | Giám sát, cảnh báo, on-call, rollback |
| AI lỗi | Chuyển nhập tay | Thêm theo dõi độ lệch và kiểm soát phiên bản model |

## 9. KPI nghiệm thu

| KPI | Mục tiêu |
| --- | --- |
| Độ chính xác trích xuất trường dữ liệu | ≥ 95%, báo cáo riêng từng trường |
| Thời gian AI xử lý một ảnh | ≤ 15 giây |
| Đơn được duyệt trước khi chốt | 100% |
| Đơn trùng; tồn kho âm khi kiểm đồng thời | 0 |
| Tính toán tài chính đúng trong bộ test | 100% |
| Functional test pass; critical test pass | ≥ 95%; 100% |
| Lỗi Critical khi release; hoàn thành P0 | 0; 100% |

**Cách đo đ****ề**** xu****ấ****t:** ít nhất 200 ảnh đơn giả lập gồm ảnh mờ, nghiêng và chữ viết tay; đáp án do người có chuyên môn gán; bộ kiểm thử tách khỏi bộ dùng để chỉnh prompt. Theo dõi riêng lỗi tên thuốc và hàm lượng. Đạt 95% không cho phép bỏ bước duyệt.
## 10. Kế hoạch 12 tuần và tổ chức

| Sprint | Tuần | Trọng tâm | Mốc nghiệm thu |
| --- | --- | --- | --- |
| S1 | 1–2 | PRD, flow, ERD, API contract, đăng nhập, prototype | M1: chốt phạm vi và kiến trúc |
| S2 | 3–4 | Chat, tải ảnh, danh mục thuốc, AI trích xuất | M2: tạo được dữ liệu nháp |
| S3 | 5–6 | Dược sĩ duyệt, OMS, kiểm kho, giữ hàng | M3: đơn đã duyệt giữ được hàng |
| S4 | 7–8 | Nhà cung cấp, phân bổ, đơn nhập, báo giá, xác nhận | M4: xử lý đơn đa nguồn |
| S5 | 9–10 | Giao hàng, thông báo, hủy và hoàn, tài chính | M5: chạy end-to-end |
| S6 | 11–12 | Đóng băng tính năng, regression, bảo mật, UAT | M6: bàn giao MVP |

Báo giá đặt ở S4, sau khi có nguồn cung, để đúng BR-06. Từ S2 nên nối một luồng mỏng xuyên suốt để phát hiện lỗi tích hợp sớm.
**Th****ứ**** t****ự**** c****ắ****t khi tr****ễ****:** US-22 đến 24, rồi dashboard US-20, rồi làm mịn giao diện. Không cắt duyệt chuyên môn, audit, chống trùng và giữ hàng.

| Vai trò | Số người | Thành viên | Trách nhiệm |
| --- | --- | --- | --- |
| Product Manager | 1 | Nguyễn Hoàng Cương (Cương) | Tầm nhìn, roadmap, tiến độ, rủi ro, quyết định release |
| Product Owner / BA | 1 | Nguyễn Hải Anh (PO) | PRD, backlog, tiêu chí nghiệm thu, UAT |
| UI/UX | 1 | Nguyễn Đức Minh (Minh) | Flow, wireframe, prototype |
| Frontend | 1 | Nguyễn Đức Minh (Minh) | Một người Customer Portal, một người Admin Portal |
| Backend | 1 | Nguyễn Đức Minh (Minh) | OMS, kho, nhà cung cấp, database |
| Backend / AI | 1 | Hà Thắng (Thắng) | AI pipeline, tích hợp, tài chính |
| QA | 1 | Hà Thắng (Thắng) | Test plan, regression, UAT |

Tổng cộng 4 người. Ngoài 4 người cần Technical Mentor và dược sĩ cố vấn. Tải của hai backend là điểm nghẽn cần theo dõi.

| Hoạt động | Tần suất |
| --- | --- |
| Daily standup | Hằng ngày, 15 phút |
| Refinement, technical review, risk review | Hằng tuần |
| Planning, review, retrospective | Mỗi sprint |

## 11. Mô hình tài chính và rủi ro
**L****ợ****i nhu****ậ****n đóng góp** = doanh thu thuần − giá vốn − chi phí trực tiếp (giao hàng, đóng gói, giao dịch).
Ví dụ giả lập, chưa xét VAT: doanh thu thuần 830.000đ; giá vốn nội bộ 180.000đ, nhập ngoài 350.000đ, vận chuyển 45.000đ, chi phí khác 15.000đ. Lợi nhuận đóng góp là **240.000đ (28,92%)**. Đây chưa phải lợi nhuận ròng.

| Rủi ro | Mức | Kiểm soát | Chủ trì |
| --- | --- | --- | --- |
| Mô hình không hợp pháp | Critical | Cổng pháp lý, chỉ chạy sandbox | PM |
| AI đọc sai thuốc, hàm lượng | Critical | Dược sĩ duyệt, không tự suy đoán | PO, Backend/AI |
| Bỏ sót dị ứng | Critical | Cảnh báo chặn, người có chuyên môn xử lý | PO |
| Lộ dữ liệu sức khỏe | Critical | Dữ liệu giả lập, phân quyền, mã hóa | Tech Lead |
| Tồn kho sai, đơn trùng | High | Transaction, idempotency, test đồng thời | Backend |
| Giá nhà cung cấp đổi | High | Phiên bản báo giá, xác nhận lại | PO |
| Sai báo cáo lợi nhuận | High | Snapshot giá, đối soát, audit | Backend |
| Vượt phạm vi, thiếu năng lực | High | Đóng phạm vi, mentor, review hằng tuần | PM |

## 12. Cổng phát hành production
Chỉ phát hành khi **t****ấ****t c****ả** cổng đạt.

| Cổng | Bằng chứng yêu cầu | Người ký |
| --- | --- | --- |
| Pháp lý | Ý kiến pháp lý cho mô hình và kênh bán; giấy phép, đăng ký cần thiết | Legal, Business |
| Chuyên môn dược | Dược sĩ chịu trách nhiệm, quy trình tư vấn, thu hồi thuốc | Dược sĩ phụ trách |
| Dữ liệu | Đồng ý, hồ sơ đánh giá tác động, hợp đồng với bên xử lý dữ liệu | Legal, Security |
| Chất lượng AI | Báo cáo đánh giá trên dữ liệu thu thập hợp pháp | PO, dược sĩ |
| Kỹ thuật | Load test, pentest, diễn tập khôi phục và rollback | Tech Lead, QA |
| Vận hành | SOP, hỗ trợ, on-call, đào tạo | Operations |
| Kinh doanh | Unit economics, nhà cung cấp và vận chuyển đủ điều kiện | PM, Business |

Sau khi đạt, nên pilot giới hạn một cơ sở trước khi mở rộng.
## 13. Việc cần làm ngay

| Việc | Chủ trì | Hạn |
| --- | --- | --- |
| Chọn hướng mô hình production | PM, Business | Tuần 2 |
| Lấy ý kiến pháp lý, gồm Luật 54/2026/QH16 | PM, Legal | Tuần 2 |
| Chỉ định dược sĩ cố vấn và Technical Mentor | PM | Tuần 1 |
| Duyệt PRD, BR-01 đến 15, thời hạn giữ hàng | PO | Tuần 2 |
| Chốt phương thức thanh toán giả lập, chính sách hủy và hoàn | PO | Tuần 2 |
| Lập bộ ảnh và danh mục thuốc giả lập | PO, QA, dược sĩ | Tuần 3 |
| Xác nhận năng lực nhóm, ước lượng lại backlog | PM, Tech Lead | Tuần 2 |

**H****ồ**** sơ bàn giao:** PRD và business rules, roadmap và backlog, thiết kế UX, kiến trúc, ERD, API docs, mã nguồn, báo cáo đánh giá AI, test và UAT, hướng dẫn triển khai và sử dụng, demo và báo cáo cuối.
## Phụ lục: điểm đã thống nhất từ tài liệu nguồn
Tài liệu nguồn có hai phần phân tích lệch nhau. Báo cáo này chọn như sau, PM và PO cần xác nhận.

| Điểm lệch | Cách chọn |
| --- | --- |
| 16 module và 10 epic | Dùng 10 epic |
| US01–14 và US-01–24 | Dùng US-01–24 |
| 4 và 6 milestone | Dùng 6 |
| Hai lịch sprint | Gộp, báo giá sau tìm nguồn |
| Hai bộ tên trạng thái | Một bộ, tách 5 nhóm |
| Sub-order và Fulfillment Allocation | Dùng Allocation |
| 15 giây và 60 giây | Trích xuất một ảnh và toàn bộ việc tạo đơn nháp |
| Điểm ý tưởng 7,4 và 7,8 | Bỏ, vì là đánh giá định tính chưa kiểm chứng |
