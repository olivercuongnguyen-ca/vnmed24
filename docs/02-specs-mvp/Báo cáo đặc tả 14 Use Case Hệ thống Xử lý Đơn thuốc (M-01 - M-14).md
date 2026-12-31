# **BÁO CÁO ĐẶC TẢ USER STORY HỆ THỐNG XỬ LÝ ĐƠN THUỐC (M-01 – M-16)**

| Thông tin | Nội dung |
| :--- | :--- |
| **Dự án** | VNMED24 |
| **Mã tài liệu** | DOC-US-01 |
| **Phiên bản** | 1.3 |
| **Ngày cập nhật** | 25/12/2026 |
| **Trạng thái** | Approved (Cập nhật đồng bộ v1.3) |
| **Phạm vi** | 16 User Story (9 P0, 5 P1, 2 P2) |
| **Đối tượng sử dụng** | Khách hàng (`Customer`), Dược sĩ (`Pharmacist`), Nhân viên giao hàng (`Shipper` – P1) |
| **Phụ trách** | Hải Anh (Product Owner) |

### Changelog

* **v1.3 (25/12/2026):**
  * **Loại bỏ hoàn toàn đại lý đối tác (`partners`):** Bỏ luồng nhập/lấy hàng từ bên đối tác, xóa thực thể `partners`, `partner_inventory`, các trường `supply_source`, `partner_cost_price` và bỏ quy tắc trần giá `+30%`. Toàn hệ thống chỉ vận hành trên 01 kho nội bộ duy nhất (`medicines`).
  * **AI đọc toàn bộ tồn kho nội bộ & Cảnh báo sắp hết hàng (`M-16`):** AI được cấp quyền đọc (read-only) toàn bộ `stock_quantity` và `low_stock_threshold` trong `medicines`. Khi phát hiện thuốc sắp hết hoặc hết hàng (lúc AI kiểm tra đơn hoặc sau khi trừ kho chốt bán), hệ thống tự động gửi cảnh báo (`inventory_alerts`) tới Dược sĩ.
  * **Luồng mới khi đơn có thuốc hết hàng (`M-15`):** Ví dụ đơn có 3 loại thuốc mà 1 loại hết sạch trong kho → vẫn hiển thị đơn giá 2 loại còn hàng và ước lượng tổng đơn (phần còn hàng + phí ship `20.000 VNĐ`), thuốc thứ 3 báo *Hết hàng*, khóa nút xác nhận đặt đơn và hiển thị nút **"Chuyển qua Dược sĩ"**. Khi khách bấm chuyển, hệ thống mở màn chat trực tiếp với Dược sĩ đính kèm thẻ đơn hàng và tình trạng hết hàng; Dược sĩ nhận thông báo, vào tư vấn, tự đổi sang thuốc tương tự còn trong kho và gửi xác nhận đơn mới (`REVISED`) ngay trong đoạn chat để khách bấm chốt đặt đơn mới.
  * **Đơn giản hóa luồng Shipper (`M-09`):** Lộ trình lấy hàng chỉ còn 01 điểm duy nhất (Kho nhà thuốc) → giao khách hàng.
* **v1.2 (24/12/2026):**
  * **Đảo thứ tự xác nhận báo giá (`M-03`, `M-04`, `M-06`, `M-07`):** Khách gửi ảnh/PDF → AI đọc + tự tra kho nội bộ & tạo báo giá dự kiến → Khách xác nhận dự kiến trong chat → Chuyển Dược sĩ kiểm duyệt & xác nhận bán. Nếu Dược sĩ chỉnh sửa làm thay đổi giá, hệ thống gửi lại báo giá mới trong chat để khách xác nhận lại. Giữ nguyên nguyên tắc `M-14` chỉ dùng đơn đã được Dược sĩ duyệt (`APPROVED`).
  * **Đầu vào (`M-02`):** Mở rộng hỗ trợ 4 định dạng `JPG/JPEG`, `PNG`, `WEBP` và `PDF` (tối đa 10 MB, kiểm tra MIME + magic bytes ở Backend).
  * **Tồn kho & Đại lý đối tác (`M-06`):** Bỏ quy định "Hết hàng ngoài phạm vi MVP"; bổ sung tự tra kho nội bộ (`medicines`, `inventory_transactions`) và gợi ý danh sách đại lý đối tác (`partners`) khi thiếu/hết hàng (Dược sĩ tự chọn và liên hệ lấy hàng thủ công).
  * **Chỉnh sửa đơn khi AI đọc sai (`M-04`):** Bổ sung ô tìm kiếm gợi ý thuốc trong kho (`medicines`); cho phép nhập thủ công nếu thuốc chưa có trong danh mục.
  * **Bổ sung vai trò `Shipper` (P1) (`M-01`, `M-09`):** Phân quyền và luồng/màn hình nhận chuyến lấy thuốc (từ kho nhà/đại lý) và cập nhật tiến độ giao hàng.
  * **Chốt cấu hình & Phạm vi MVP:** Phí ship cố định **`20.000 VNĐ`**; chuẩn Auth duy nhất `POST /api/v1/sessions` (`HttpOnly cookie`); luồng hoàn trả (`return_requests`) đẩy sang **Phase 2 (Out of Scope MVP)** (giữ bảng DB v2 để sẵn sàng mở rộng).
* **v1.1:** Thêm ưu tiên P0/P1/P2; gom gửi đơn/báo giá/xác nhận trong chat (`M-02`, `M-06`, `M-07`); thêm phí ship, tồn kho, chất gây dị ứng (`M-06`); thêm tin nhắn giao thành công (`M-09`); bổ sung vai trò cho `M-12`–`M-14`; thêm danh sách trạng thái đầy đủ; bỏ yêu cầu theo dõi thời gian thực.

---

# **1. Overview**

| Mã | User Story | Tác nhân chính | Mục tiêu cốt lõi | Ưu tiên |
| :--- | :--- | :--- | :--- | :---: |
| M-01 | Authentication & Authorization | Người dùng (`Customer`, `Pharmacist`, `Shipper` – P1) | Đăng nhập, đăng xuất (`HttpOnly cookie`) và phân quyền truy cập chặt chẽ theo 3 vai trò. | P0 |
| M-02 | Prescription Submission | Khách hàng | Gửi ảnh (`JPEG/PNG/WEBP`) hoặc tệp `PDF` đơn thuốc trong khung chat và tạo mã tham chiếu theo dõi. | P0 |
| M-03 | AI Prescription Extraction | Hệ thống AI / Dược sĩ | Trích xuất dữ liệu từ ảnh/PDF, gọi API chỉ đọc đối chiếu toàn bộ kho nội bộ (`medicines`) và trả 4 trạng thái kho. | P0 |
| M-04 | Pharmacist Verification | Dược sĩ | Đối chiếu dữ liệu AI với ảnh/PDF gốc, xem cờ tồn kho, chỉnh sửa (tìm kho hoặc nhập mới) và duyệt bán. | P0 |
| M-05 | Rejection & Additional Information | Dược sĩ | Từ chối đơn hoặc yêu cầu khách hàng bổ sung ảnh/thông tin kèm lý do. | P2 |
| M-06 | Quotation Management | Hệ thống / Dược sĩ | Tự tra kho nội bộ (`medicines`), tính báo giá gồm phí ship `20.000 VNĐ`, chặn đặt tự động nếu có thuốc hết hàng. | P0 |
| M-07 | Quotation Confirmation | Khách hàng | Xác nhận báo giá `PROVISIONAL` hoặc `REVISED` (trừ kho trong transaction với `SELECT ... FOR UPDATE`). | P0 |
| M-08 | Order Cancellation | Khách hàng | Hủy báo giá chưa chốt bán hoặc đơn hàng chưa chuyển giao vận (`SHIPPING`). | P2 |
| M-09 | Delivery & Shipper (Fulfillment) | Dược sĩ, Shipper (P1) | Dược sĩ chuẩn bị hàng; Shipper lấy hàng tại Kho nhà thuốc, cập nhật `SHIPPING` → `COMPLETED`. | P0 |
| M-10 | Order Tracking | Khách hàng | Theo dõi danh sách đơn hàng, trạng thái mới nhất và lịch sử cập nhật. | P1 |
| M-11 | Vietnamese Drug Information Search | Khách hàng, Dược sĩ | Tra cứu thông tin chung về thuốc bằng tiếng Việt từ kho dữ liệu đã phê duyệt (`pgvector`). | P1 |
| M-12 | Grounded Answers & Citations | Khách hàng, Dược sĩ | Cung cấp căn cứ và trích dẫn nguồn tài liệu có thể kiểm chứng cho mọi nhận định về thuốc. | P1 |
| M-13 | Safe Refusal & Clarification | Hệ thống AI / Chatbot | Từ chối an toàn các yêu cầu ngoài phạm vi/rủi ro y tế và hỏi lại khi thông tin mơ hồ. | P1 |
| M-14 | Prescription Context & RAG Integration | Khách hàng, Dược sĩ | Tra cứu thông tin thuốc trong ngữ cảnh đơn **đã được Dược sĩ xác minh** mà không ảnh hưởng nghiệp vụ xử lý đơn. | P1 |
| M-15 | Out-of-Stock Pharmacist Chat Handoff & Drug Substitution | Khách hàng, Dược sĩ | Chuyển đơn có thuốc hết hàng sang chat Dược sĩ để tư vấn đổi thuốc tương tự và chốt đặt đơn mới trong chat. | P0 |
| M-16 | Internal Inventory Monitoring & Low-Stock Alerts | Hệ thống / Dược sĩ | Cảnh báo tự động khi thuốc sắp hết hoặc hết sạch trong kho và hỗ trợ Dược sĩ nhập bổ sung tồn kho. | P0 |

---

# **2. Detailed User Stories**

## **M-01: Authentication & Authorization (P0)**

* **User Story:** Là người dùng, tôi muốn đăng nhập vào hệ thống để sử dụng các chức năng phù hợp với vai trò của mình.
* **Acceptance Criteria:**
  1. Đăng nhập thành công bằng tài khoản hợp lệ qua chuẩn xác thực thống nhất `POST /api/v1/sessions` sử dụng `HttpOnly cookie`.
  2. Thông báo lỗi rõ ràng khi thông tin đăng nhập không chính xác.
  3. Phân quyền chính xác theo 3 vai trò: `Customer` (P0), `Pharmacist` (P0) và `Shipper` (P1).
  4. Khách hàng không thể truy cập đơn của khách hàng khác; Shipper chỉ xem và cập nhật được các chuyến giao hàng được phân công/nhận chuyến.
  5. Không thể vượt quyền bằng cách truy cập trực tiếp API hoặc URL.
  6. Người dùng có thể đăng xuất và hủy phiên làm việc (`session`).

## **M-02: Prescription Submission (P0)**

* **User Story:** Là khách hàng, tôi muốn gửi ảnh hoặc tệp PDF đơn thuốc ngay trong khung chat để đặt thuốc.
* **Acceptance Criteria:**
  1. Gửi được tệp định dạng `JPG/JPEG`, `PNG`, `WEBP` hoặc `PDF`, dung lượng tối đa **10 MB**, ngay trong khung chat.
  2. Backend kiểm tra cả MIME type và magic bytes cho cả 4 định dạng; báo lỗi rõ ràng khi sai định dạng, tệp hỏng hoặc vượt dung lượng.
  3. Với tệp `PDF`, giới hạn số trang xử lý phù hợp năng lực AI/VLM trong MVP (khuyến nghị tối đa 3–5 trang hoặc thông báo rõ nếu vượt ngưỡng).
  4. Hiển thị trạng thái đang đọc đơn (`SUBMITTED`) sau khi gửi.
  5. Nếu AI không đọc được tệp, chatbot yêu cầu khách gửi lại ảnh/PDF rõ hơn.
  6. Lưu giữ tệp gốc phục vụ Dược sĩ đối chiếu và tạo mã tham chiếu riêng cho mỗi lần gửi đơn.

## **M-03: AI Prescription Extraction (P0)**

* **User Story:** Là dược sĩ, tôi muốn hệ thống AI trích xuất dữ liệu đơn thuốc và đối chiếu sẵn tồn kho nội bộ để giảm thao tác nhập liệu và phát hiện sớm tình trạng thiếu/hết hàng.
* **Acceptance Criteria:**
  1. AI trả về tên thuốc, hàm lượng, dạng bào chế, số lượng và hướng dẫn sử dụng theo schema đã thống nhất.
  2. Các trường không đọc được phải để trống (`null`) và gắn cờ cảnh báo.
  3. Tuyệt đối không tự suy đoán để bổ sung dữ liệu còn thiếu.
  4. Khi bóc tách đơn thuốc (Ảnh/PDF), AI gọi Internal API (chỉ đọc) để truy vấn toàn bộ danh mục và số lượng tồn kho thực tế (`stock_quantity`, `low_stock_threshold`) trong bảng `medicines`.
  5. Đối chiếu số lượng trên đơn (`requested_qty`) với tồn kho để trả về 1 trong 4 trạng thái cho từng dòng thuốc: `IN_STOCK` (đủ hàng), `LOW_STOCK` (đủ bán nhưng chạm ngưỡng sắp hết), `INSUFFICIENT_STOCK` (tồn kho nhỏ hơn số lượng cần mua), `OUT_OF_STOCK` (tồn kho = 0).
  6. Giữ nguyên nguyên tắc: AI chỉ đọc kho và kích hoạt cờ cảnh báo, tuyệt đối không tự đổi thuốc, không tự duyệt đơn (`APPROVED`), không tự trừ kho.
  7. Dược sĩ có thể nhập thủ công toàn bộ khi AI gặp lỗi.

## **M-04: Pharmacist Verification (P0)**

* **User Story:** Là dược sĩ, tôi muốn đối chiếu dữ liệu AI và đơn khách đã xác nhận dự kiến với ảnh/PDF gốc, chỉnh sửa nếu AI đọc sai và phê duyệt bán.
* **Acceptance Criteria:**
  1. Hiển thị ảnh/PDF đơn gốc song song với dữ liệu AI trích xuất và thông tin khách đã xác nhận dự kiến trên cùng một màn hình (Split-screen).
  2. Hiển thị rõ cờ tồn kho (*Sắp hết hàng* / *Không đủ SL* / *Hết hàng*) ngay trên màn hình duyệt đơn Split-screen; giữ nguyên ô tìm kiếm gợi ý thuốc trong kho (`medicines`) hoặc nhập thủ công nếu AI đọc sai.
  3. Gỡ bỏ hoàn toàn điều kiện kiểm tra trần giá `+30%` và thao tác chọn nguồn đại lý đối tác.
  4. Hệ thống lưu đầy đủ lịch sử (audit trail) nội dung trước và sau chỉnh sửa, ghi nhận người duyệt và thời gian duyệt.
  5. **Xử lý thay đổi giá sau khi Dược sĩ sửa:** Nếu việc chỉnh sửa làm thay đổi danh mục thuốc hoặc tổng tiền so với báo giá dự kiến khách đã xác nhận, hệ thống tự động tạo **báo giá cập nhật (`REVISED`)** và gửi lại trong khung chat để khách xác nhận lại trước khi chốt bán.
  6. Không cho phép AI tự động chuyển trạng thái đơn sang `APPROVED` hoặc chốt bán khi chưa có Dược sĩ duyệt.

## **M-05: Rejection & Additional Information (P2)**

* **User Story:** Là dược sĩ, tôi muốn từ chối hoặc yêu cầu khách hàng bổ sung thông tin khi đơn thuốc không đáp ứng yêu cầu.
* **Acceptance Criteria:**
  1. Bắt buộc nhập lý do khi từ chối hoặc yêu cầu bổ sung.
  2. Khách hàng có thể xem lý do trên hệ thống / trong khung chat.
  3. Khách hàng có thể gửi lại ảnh/PDF đối với đơn cần bổ sung (`NEED_INFO`).
  4. Đơn bị từ chối (`REJECTED`) không được chuyển sang bước chốt bán/giao hàng.

## **M-06: Quotation Management (P0)**

* **User Story:** Là hệ thống và dược sĩ, tôi muốn tạo và quản lý báo giá từ kho nội bộ duy nhất (`medicines`), hiển thị đúng trạng thái tồn kho và khóa đặt tự động khi có thuốc hết hàng.
* **Acceptance Criteria:**
  1. Chỉ lấy đơn giá niêm yết và tồn kho từ kho nội bộ (`medicines`), bỏ hoàn toàn danh sách đại lý đối tác (`partners`).
  2. Không cho phép số lượng hoặc đơn giá không hợp lệ.
  3. Công thức tổng tiền (do Core Backend tính): `Tổng tiền = tổng (đơn giá × số lượng các dòng còn hàng) + 20.000 VNĐ phí ship`.
  4. **Nếu toàn bộ thuốc đủ hàng:** Tạo báo giá dự kiến (`PROVISIONAL`) cho phép khách bấm xác nhận đặt đơn.
  5. **Nếu có ít nhất 1 thuốc hết sạch / không đủ tồn kho:** Tạo báo giá trạng thái `OUT_OF_STOCK_BLOCKED` hiển thị đơn giá các thuốc còn hàng + **Ước lượng tổng đơn giá** (kèm ghi chú tạm tính, chưa gồm thuốc hết hàng), gắn nhãn đỏ **"Hết hàng"** cho dòng thiếu, khóa nút xác nhận đặt đơn và hiển thị nút **"Chuyển qua Dược sĩ"**.
  6. Báo giá hiển thị rõ chất có thể gây dị ứng và hướng dẫn sử dụng của từng thuốc.
  7. Báo giá đã được chốt bán (`CONFIRMED`) không được tự ý thay đổi.

## **M-07: Quotation Confirmation (P0)**

* **User Story:** Là khách hàng, tôi muốn xác nhận báo giá dự kiến (`PROVISIONAL`) hoặc báo giá điều chỉnh từ Dược sĩ (`REVISED`) ngay trong chat để chốt đơn hàng.
* **Acceptance Criteria:**
  1. Hiển thị đầy đủ danh sách thuốc, số lượng, đơn giá, phí ship (`20.000 VNĐ`), tổng tiền và nhãn rõ ràng đây là **báo giá dự kiến chờ Dược sĩ xác minh** (hoặc **báo giá đã được Dược sĩ điều chỉnh**).
  2. Chỉ chủ sở hữu báo giá mới có quyền xác nhận.
  3. Chỉ cho phép xác nhận khi báo giá ở trạng thái `PROVISIONAL` (Nhánh đủ hàng) hoặc `REVISED` (sau khi Dược sĩ đổi thuốc trong chat hoặc sửa đơn).
  4. Chặn hoàn toàn API xác nhận đặt đơn nếu báo giá đang ở `OUT_OF_STOCK_BLOCKED` hoặc `CONSULTING_PHARMACIST`.
  5. Thao tác xác nhận nhiều lần không tạo đơn trùng (đảm bảo idempotency bằng `idempotency_key`).
  6. Khi khách bấm chốt báo giá `REVISED` (từ Dược sĩ gửi trong chat) kèm `idempotency_key`, Backend kiểm tra tồn kho lần cuối trong transaction (`SELECT ... FOR UPDATE`), trừ tồn kho nội bộ đúng 1 lần và chuyển thẳng đơn sang `CONFIRMED`.

## **M-08: Order Cancellation (P2)**

* **User Story:** Là khách hàng, tôi muốn hủy đơn khi không còn nhu cầu.
* **Acceptance Criteria:**
  1. Chỉ được hủy đơn thuộc sở hữu của mình.
  2. Cho phép hủy báo giá chưa chốt bán (kể cả khi đang chờ Dược sĩ duyệt hoặc khi không đồng ý với báo giá `REVISED`).
  3. Cho phép hủy đơn hàng trước khi chuyển sang trạng thái `SHIPPING`.
  4. Có bước xác nhận trước khi hủy.
  5. Không cho phép tiếp tục xử lý đơn đã hủy và hoàn lại tồn kho đã giữ/trừ (nếu có).
  6. Lưu lịch sử và thời điểm hủy.

## **M-09: Delivery & Shipper (Fulfillment Management) (P0 – Dược sĩ; P1 – Shipper)**

* **User Story:** Là dược sĩ hoặc nhân viên giao hàng (`Shipper`), tôi muốn cập nhật trạng thái chuẩn bị và giao hàng theo đúng vai trò để khách hàng biết tiến độ.
* **Acceptance Criteria:**
  1. Trạng thái đơn hàng chỉ chuyển theo thứ tự: `CONFIRMED` → `PREPARING` → `SHIPPING` → `COMPLETED`.
  2. Không được bỏ qua bước hoặc quay lại bước trước; không cập nhật đơn đã hủy hoặc hoàn thành.
  3. **Phân quyền xử lý:**
     * **Dược sĩ (P0):** Chuẩn bị thuốc (`CONFIRMED` → `PREPARING`) và sẵn sàng bàn giao cho Shipper tại Kho nhà thuốc.
     * **Shipper (P1):** Nhận chuyến và lấy hàng tại **Kho nhà thuốc** (01 điểm lấy duy nhất, bỏ chặng lấy hàng tại đại lý đối tác) → cập nhật trạng thái `SHIPPING` → giao khách `COMPLETED`.
  4. Ghi nhận người cập nhật (Dược sĩ/Shipper) và thời gian cập nhật cho từng bước.
  5. Khi đơn chuyển sang `COMPLETED`, khách hàng nhận đúng một tin nhắn giao hàng thành công trong khung chat.

## **M-10: Order Tracking (P1)**

* **User Story:** Là khách hàng, tôi muốn theo dõi tình trạng đơn hàng để biết tiến độ xử lý.
* **Acceptance Criteria:**
  1. Hiển thị danh sách đơn hàng của khách hàng.
  2. Hiển thị trạng thái mới nhất (không yêu cầu cập nhật thời gian thực / WebSocket).
  3. Hiển thị thông tin báo giá, phí ship (`20.000 VNĐ`) và mã đơn tương ứng.
  4. Hiển thị lịch sử thay đổi trạng thái cơ bản (kèm mốc thời gian).
  5. Không làm lộ dữ liệu của người dùng khác.

## **M-11: Vietnamese Drug Information Search (P1)**

* **User Story:** Là khách hàng hoặc dược sĩ, tôi muốn hỏi bằng tiếng Việt để tra cứu thông tin chung về thuốc.
* **Acceptance Criteria:**
  1. Nhập câu hỏi tiếng Việt.
  2. Nhận diện thuốc rõ ràng hoặc yêu cầu làm rõ.
  3. Chỉ truy xuất kho dữ liệu đã phê duyệt sử dụng kiến trúc chunking + `pgvector` (HNSW index).
  4. Không đưa ra chỉ định điều trị.
  5. Lỗi dịch vụ được xử lý an toàn, không ảnh hưởng luồng đặt hàng.

## **M-12: Grounded Answers & Citations (P1)**

* **User Story:** Là khách hàng hoặc dược sĩ, tôi muốn biết căn cứ của câu trả lời để có thể đối chiếu với tài liệu tham chiếu.
* **Acceptance Criteria:**
  1. Mỗi nhận định thực chất về thuốc có nguồn hỗ trợ.
  2. Nguồn có định danh, tên tài liệu và vị trí/phiên bản khi có.
  3. Liên kết hoặc tham chiếu có thể kiểm chứng trong điều kiện quyền sử dụng.
  4. Không bịa nguồn.
  5. Từ chối khi bằng chứng không đủ hoặc mâu thuẫn chưa giải quyết.

## **M-13: Safe Refusal & Clarification (P1)**

* **User Story:** Là khách hàng, tôi muốn hệ thống nói rõ khi không thể trả lời an toàn thay vì suy đoán.
* **Acceptance Criteria:**
  1. Từ chối kê đơn, đổi liều, thay/ngừng thuốc, chẩn đoán và tư vấn cá nhân hóa.
  2. Từ chối khi nguồn thiếu hoặc ngoài phạm vi.
  3. Hỏi lại khi tên/hàm lượng thuốc mơ hồ.
  4. Không bị chỉ dẫn trong câu hỏi hoặc tài liệu truy xuất làm vượt giới hạn (chống prompt injection).
  5. Hướng dẫn liên hệ dược sĩ/bác sĩ phù hợp.

## **M-14: Prescription Context & RAG Integration (P1)**

* **User Story:** Là khách hàng hoặc dược sĩ, tôi muốn tra cứu thông tin thuốc trong đơn đã được xác minh mà không ảnh hưởng đến nghiệp vụ xử lý đơn.
* **Acceptance Criteria:**
  1. **Chỉ dùng thuốc trong đơn đã được Dược sĩ xác minh (`APPROVED`)** thuộc quyền truy cập của người dùng; tuyệt đối không dùng dữ liệu AI đọc thô hoặc báo giá dự kiến chưa duyệt.
  2. Từ chối (`UNVERIFIED_PRESCRIPTION`) hoặc yêu cầu chờ Dược sĩ xác minh nếu đơn chưa ở trạng thái `APPROVED`.
  3. Hỗ trợ tra cứu chung không cần gắn đơn thuốc.
  4. Hiển thị nguồn trích dẫn và trạng thái chatbot.
  5. API contract và kiểm thử phân quyền, timeout, lỗi tích hợp, hồi quy đạt yêu cầu.
  6. RAG chỉ hoạt động ở chế độ đọc (read-only), không ghi hoặc thay đổi dữ liệu đơn thuốc/báo giá/đơn hàng.

## **M-15: Out-of-Stock Pharmacist Chat Handoff & Drug Substitution (P0)**

* **User Story:** Là khách hàng có đơn chứa thuốc hết hàng, tôi muốn chuyển đơn sang trò chuyện trực tiếp với Dược sĩ để được tư vấn đổi sang thuốc tương tự còn hàng và chốt đặt đơn mới ngay trong đoạn chat.
* **Acceptance Criteria:**
  1. Trên thẻ báo giá `OUT_OF_STOCK_BLOCKED` (ví dụ 2 thuốc còn hàng + 1 thuốc hết sạch), hiển thị giá 2 thuốc còn, ước lượng tổng đơn, gắn nhãn *Hết hàng* cho thuốc thứ 3, ẩn/vô hiệu hóa nút "Xác nhận đặt đơn" và hiện nút **"Chuyển qua Dược sĩ"**.
  2. Khi khách bấm "Chuyển qua Dược sĩ", đơn thuốc & báo giá chuyển sang `CONSULTING_PHARMACIST`, mở màn chat trực tiếp với Dược sĩ và tự động gửi kèm Thẻ Đơn hàng (`OUT_OF_STOCK_HANDOFF`) nêu rõ danh sách thuốc, tệp đơn gốc và tình trạng "Đơn có thuốc hết hàng".
  3. Màn hình Dược sĩ nhận thông báo (`OUT_OF_STOCK_HANDOFF`); Dược sĩ bấm vào để mở màn hình chia đôi (khung chat trực tiếp 2 chiều với khách + ảnh/PDF đơn gốc và danh sách thuốc).
  4. Dược sĩ trả lời tư vấn, bấm "Đổi thuốc tương tự" để chọn thuốc thay thế còn đủ tồn kho trong `medicines` (hệ thống ghi vết thuốc gốc `substituted_from_medicine_id`, ghi chú đổi thuốc `substitution_note`, người đổi và thời điểm vào audit log).
  5. Khi toàn bộ dòng thuốc đã đủ tồn kho, Dược sĩ bấm "Gửi xác nhận đơn mới vào chat" → hệ thống đánh dấu đơn `APPROVED`, tính lại tổng tiền, chuyển báo giá sang `REVISED` và gửi Thẻ Báo giá mới (`REVISED_QUOTATION`) ngay trong đoạn chat.
  6. Khách bấm "Xác nhận & Chốt đặt đơn mới" ngay trên thẻ trong chat → trừ kho 1 lần, chốt đơn `CONFIRMED` và gửi tin nhắn xác nhận trong chat.

## **M-16: Internal Inventory Monitoring & Low-Stock Alerts (P0)**

* **User Story:** Là dược sĩ, tôi muốn nhận cảnh báo/thông báo tự động mỗi khi thuốc sắp hết hoặc hết sạch trong kho để kịp thời nắm tình hình và nhập bổ sung.
* **Acceptance Criteria:**
  1. Bảng `medicines` có `stock_quantity` (≥ 0) và ngưỡng cảnh báo `low_stock_threshold` (mặc định 10, tùy chỉnh được theo từng thuốc).
  2. Tự động tạo thông báo cảnh báo (`inventory_alerts`) tại 2 thời điểm: (a) AI đọc đơn và kiểm tra kho phát hiện `LOW_STOCK` / `INSUFFICIENT_STOCK` / `OUT_OF_STOCK`; (b) Sau khi chốt đơn (`CONFIRMED`) trừ kho làm tồn kho giảm xuống ≤ `low_stock_threshold` hoặc về 0.
  3. Chống tạo trùng lặp cảnh báo đang ở trạng thái `UNREAD` cho cùng cặp (`medicine_id`, `alert_type`).
  4. Trên OMS Portal, Dược sĩ xem được danh sách cảnh báo (có badge số lượng chưa đọc), đánh dấu `ACKNOWLEDGED` / `RESOLVED`, và có chức năng cập nhật nhập thêm tồn kho (ghi log vào `inventory_transactions`, tự động chuyển cảnh báo cũ sang `RESOLVED` khi tồn kho vượt ngưỡng).

---

# **3. Statuses, Workflows & Scope Decisions**

## **3.1. Status List**

| Đối tượng | Trạng thái | Tên hiển thị | Ghi chú |
| :--- | :--- | :--- | :--- |
| Đơn thuốc | `SUBMITTED` | Đang đọc đơn | Khách vừa tải ảnh/PDF lên chat |
| Đơn thuốc | `PENDING_REVIEW` | Chờ dược sĩ duyệt | Khách đã xác nhận báo giá dự kiến, chờ Dược sĩ kiểm duyệt |
| Đơn thuốc | `CONSULTING_PHARMACIST` | Đang tư vấn với Dược sĩ | Khách đã chuyển đơn có thuốc hết hàng sang chat Dược sĩ |
| Đơn thuốc | `APPROVED` | Đã duyệt | Dược sĩ đã đối chiếu ảnh/PDF gốc và duyệt đơn |
| Đơn thuốc (P2) | `NEED_INFO` / `REJECTED` | Cần bổ sung / Bị từ chối | Kèm lý do bắt buộc |
| Báo giá | `PROVISIONAL` | Báo giá dự kiến (chờ khách xác nhận) | Do AI + kho nội bộ tự tạo ngay sau khi đọc đơn |
| Báo giá | `OUT_OF_STOCK_BLOCKED` | Có thuốc hết hàng (Không thể đặt ngay) | Chỉ hiện giá ước lượng thuốc còn hàng; khóa nút đặt, hiện nút "Chuyển qua Dược sĩ" |
| Báo giá | `CONSULTING_PHARMACIST` | Chờ Dược sĩ tư vấn & đổi thuốc | Đã đẩy thẻ đơn vào đoạn chat với Dược sĩ, chờ Dược sĩ gửi báo giá `REVISED` |
| Báo giá | `CUSTOMER_CONFIRMED` | Khách đã xác nhận dự kiến | Đẩy sang Dược sĩ đối chiếu và chốt bán |
| Báo giá | `REVISED` | Báo giá đã điều chỉnh (chờ khách xác nhận lại) | Phát sinh khi Dược sĩ đổi thuốc trong chat hoặc sửa đơn làm thay đổi giá/thuốc |
| Báo giá | `CONFIRMED` | Đã chốt bán | Đạt cả 2 điều kiện: Dược sĩ duyệt + Khách đồng ý giá cuối |
| Báo giá (P2) | `CANCELLED` | Đã hủy | Khách hủy trước khi chốt bán |
| Dòng thuốc (Kho) | `IN_STOCK` / `LOW_STOCK` / `INSUFFICIENT_STOCK` / `OUT_OF_STOCK` | Đủ hàng / Sắp hết / Không đủ SL / Hết hàng | Kết quả AI đối chiếu số lượng đặt với tồn kho và ngưỡng cảnh báo |
| Thông báo Dược sĩ | `LOW_STOCK` / `INSUFFICIENT_STOCK` / `OUT_OF_STOCK` / `OUT_OF_STOCK_HANDOFF` | Cảnh báo kho / Tư vấn đơn hết hàng | Luồng xử lý: `UNREAD` → `ACKNOWLEDGED` → `RESOLVED` |
| Đơn hàng | `CONFIRMED` | Đã xác nhận | Khởi tạo sau khi báo giá sang `CONFIRMED` |
| Đơn hàng | `PREPARING` | Đang lấy hàng | Dược sĩ chuẩn bị thuốc tại Kho nhà thuốc |
| Đơn hàng | `SHIPPING` | Đang giao | Shipper (P1) nhận chuyến tại Kho nhà thuốc và đang giao hàng |
| Đơn hàng | `COMPLETED` | Đã giao | Hoàn tất giao hàng; gửi 1 tin nhắn thành công trong chat |
| Đơn hàng (P2) | `CANCELLED` | Đã hủy | Khách hủy trước trạng thái `SHIPPING` |

## **3.2. Happy Path**

1. **Khởi tạo & Báo giá dự kiến:** Khách hàng đăng nhập (`M-01`) → gửi ảnh (`JPEG/PNG/WEBP`) hoặc tệp `PDF` đơn thuốc trong chat (`M-02`) → AI trích xuất dữ liệu, tự tra kho nội bộ (`medicines`) và tạo báo giá dự kiến kèm phí ship `20.000 VNĐ` (`M-03`, `M-06`).
2. **Khách xác nhận dự kiến:** Khách hàng xem báo giá dự kiến trong chat và xác nhận đặt (`M-07`) → đơn chuyển sang hàng đợi kiểm duyệt của Dược sĩ (`PENDING_REVIEW`).
3. **Dược sĩ kiểm duyệt & Chốt bán:** Dược sĩ đối chiếu dữ liệu với ảnh/PDF gốc (`M-04`).
   * *Trường hợp giá không đổi:* Dược sĩ duyệt `APPROVED` → hệ thống chốt bán (`CONFIRMED`), trừ tồn kho 1 lần và tạo đơn hàng.
   * *Trường hợp AI đọc sai và Dược sĩ sửa làm đổi giá:* Dược sĩ sửa bằng tìm kiếm kho/nhập mới → hệ thống gửi báo giá `REVISED` trong chat → khách xác nhận lại (`M-07`) → chốt bán (`CONFIRMED`) và tạo đơn hàng.
4. **Chuẩn bị & Giao hàng:** Dược sĩ chuẩn bị hàng tại Kho nhà thuốc (`PREPARING`) → Shipper (P1) nhận chuyến lấy hàng tại Kho nhà thuốc và cập nhật giao hàng (`SHIPPING` → `COMPLETED`) (`M-09`) → khách nhận tin nhắn giao thành công và theo dõi lịch sử ở trang Đơn của tôi (`M-10`, P1).

## **3.3. Exception Flows**

* **Tệp lỗi / AI không đọc được (P0):** Backend chặn nếu sai MIME/magic bytes hoặc >10 MB (`M-02`); nếu mờ không đọc được, chatbot yêu cầu khách gửi lại tệp rõ hơn.
* **AI gặp sự cố (P0):** Dược sĩ nhập liệu thủ công (`M-03`, `M-04`).
* **Thiếu / Hết hàng kho nội bộ (P0):** Áp dụng luồng Nhánh B (`M-15`): hiển thị giá ước lượng thuốc còn hàng, khóa đặt tự động (`OUT_OF_STOCK_BLOCKED`), chuyển chat Dược sĩ để đổi thuốc tương tự và chốt đơn mới (`REVISED`) trong chat, đồng thời bắn cảnh báo kho (`M-16`).
* **Hết hàng đột xuất lúc khách bấm chốt báo giá `REVISED` (P0):** Giao dịch kiểm tra lại tồn kho (`SELECT ... FOR UPDATE`) sẽ rollback, trả lỗi `INSUFFICIENT_STOCK` và thông báo trong chat để Dược sĩ chọn thuốc thay thế khác.
* **Thiếu thông tin hoặc đơn không hợp lệ (P2):** Dược sĩ yêu cầu bổ sung hoặc từ chối kèm lý do (`M-05`), không chuyển sang chốt bán.
* **Khách hàng đổi ý hoặc không đồng ý giá mới (P2):** Hủy báo giá chưa chốt bán (kể cả báo giá `REVISED`) hoặc hủy đơn hàng trước `SHIPPING` (`M-08`).

## **3.4. MVP Configuration & Out-of-Scope Decisions (Chốt 25/12/2026)**

* **Phí vận chuyển cố định (MVP):** **`20.000 VNĐ`** dùng chung một cấu hình duy nhất trên toàn hệ thống.
* **Schema & Auth:** Thống nhất 1 chuẩn Auth duy nhất `POST /api/v1/sessions` (`HttpOnly cookie`) và vận hành trên 01 kho nội bộ duy nhất (`medicines`, `inventory_alerts`, `inventory_transactions`, `idempotency_key`; loại bỏ hoàn toàn `partners`, `partner_inventory`, `supply_source`, `partner_cost_price` và trần giá `+30%`).
* **Luồng hoàn trả (`return_requests`):** **Out of Scope MVP — đẩy sang Phase 2.** Giữ nguyên bảng `return_requests` trong DB v2 để sẵn sàng mở rộng, không đưa vào tiêu chí nghiệm thu MVP.

## **3.5. Non-functional Requirements & Security**

* **Phân quyền & Bảo mật dữ liệu:** Kiểm tra quyền sở hữu ở tầng API/Backend cho mọi thao tác của `Customer`, `Pharmacist` và `Shipper` (`M-01`, `M-07`, `M-08`, `M-09`, `M-10`) để chống lỗi IDOR.
* **An toàn y tế (Human-in-the-loop):** AI tuyệt đối không tự suy đoán dữ liệu còn thiếu (`M-03`) và không tự động duyệt bán (`M-04`). Xác nhận ban đầu của khách chỉ là xác nhận dự kiến; không xuất kho/giao hàng khi chưa có Dược sĩ duyệt `APPROVED`.
* **Toàn vẹn giao dịch & Kiểm toán (Audit Trail):** Chống tạo đơn trùng bằng `idempotency_key` (`M-07`); lưu vết đầy đủ lịch sử trước/sau chỉnh sửa, người thực hiện và thời gian ở các bước duyệt (`M-04`), hủy (`M-08`) và giao hàng (`M-09`).
* **An toàn thông tin & Chống vượt rào (RAG Guardrails):** Chỉ truy xuất kho tài liệu đã phê duyệt trên `pgvector` (`M-11`), luôn đính kèm trích dẫn có thể kiểm chứng (`M-12`), chống prompt injection và từ chối tư vấn điều trị cá nhân hóa (`M-13`). Tích hợp RAG chỉ ở chế độ đọc (read-only) và chỉ dùng ngữ cảnh đơn đã `APPROVED` (`M-14`).
