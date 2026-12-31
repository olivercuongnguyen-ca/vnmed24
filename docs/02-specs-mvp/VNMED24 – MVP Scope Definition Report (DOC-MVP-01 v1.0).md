# **VNMED24 – MVP SCOPE DEFINITION REPORT**

Báo cáo xác định phạm vi sản phẩm khả dụng tối thiểu

| Thông tin | Nội dung |
| :---- | :---- |
| Dự án | VNMED24 |
| Mã tài liệu | DOC-MVP-01 |
| Phiên bản | 1.2 (Đồng bộ DOC-US-01 v1.3 & KAN-21) |
| Trạng thái | Approved |
| Thời gian | 23/12/2026 – 27/01/2027 (25 ngày làm việc) |
| Quy mô nhân sự | 4 người |
| Phạm vi chức năng | 6 Epic – 16 User Story (9 P0, 5 P1, 2 P2) |
| Nền tảng / Ngôn ngữ | Web Application / Tiếng Việt |
| Môi trường | Simulation & Testing |

## **Changelog (v1.2)**

* Đồng bộ theo **DOC-US-01 v1.3 (25/12/2026)**: bổ sung vai trò **`Shipper (P1)`**, thêm **`M-15`** (tư vấn đổi thuốc hết hàng qua chat Dược sĩ) và **`M-16`** (cảnh báo tồn kho thấp tự động) → tổng **16 User Story (9 P0, 5 P1, 2 P2)**.
* Áp dụng luồng báo giá dự kiến (`PROVISIONAL`) → Khách xác nhận → Dược sĩ duyệt (`M-04`, gửi `REVISED` nếu sửa), dùng 01 kho nội bộ duy nhất (`medicines`, bỏ `partners`), phí ship cố định **`20.000 VNĐ`**, hỗ trợ `JPG/JPEG, PNG, WEBP, PDF` ≤ 10 MB.
* Giữ quyết định **KAN-21 (28/12/2026)**: hoãn `pgvector` và LLM diễn giải sang GĐ2, dùng **Hybrid RAG (`Exact + Alias + tsvector`) + `GroundedExtractiveGenerator`**; `M-14` chỉ tra cứu đơn đã được Dược sĩ duyệt (`APPROVED`).

## **Changelog (v1.1)**

* Rút thời gian từ 6 tuần còn 23/12/2026 – 27/01/2027.
* Đặt thuốc diễn ra trong khung chat theo đúng đề bài.
* Chia ưu tiên P0, P1, P2 thay vì tất cả là P0.
* Bổ sung phí ship, chất gây dị ứng, tồn kho giả lập và tin nhắn giao thành công.
* Gộp 15 màn hình còn 5; giảm bộ kiểm thử còn 10 ảnh và 20 câu hỏi.

# **1. Overview**

## **1.1. Product Definition**

VNMED24 là nền tảng số hóa quy trình tiếp nhận, xử lý và điều phối đơn thuốc giữa khách hàng, dược sĩ và nhân viên giao hàng qua kênh chat, kết hợp AI trong nhận diện, chuẩn hóa và tra cứu thông tin thuốc. MVP tập trung vào 2 hợp phần chính hoạt động độc lập và tích hợp trên cùng nền tảng (6 Product Epic, 16 User Story, 3 User Role):

* **Core Platform (Digital Prescription Management – 12 User Story):** Tiếp nhận đơn thuốc qua chat, AI trích xuất dữ liệu & kiểm tra kho nội bộ, khách xác nhận dự kiến, dược sĩ kiểm duyệt (`M-04`) / xử lý hết hàng (`M-15`) / theo dõi cảnh báo kho (`M-16`), giao hàng (`M-09`).
* **RAG Assistant (Drug Information Intelligence – 4 User Story):** Tra cứu thông tin thuốc bằng Hybrid RAG (`Exact + Alias + tsvector`), sinh câu trả lời tiếng Việt theo trích dẫn, từ chối an toàn (`pgvector` hoãn sang GĐ2 theo `KAN-21`).

## **1.2. MVP Goals**

Kiểm chứng tính khả thi của mô hình nghiệp vụ, công nghệ và năng lực tích hợp AI qua 6 giả thuyết:

| ID | Giả thuyết sản phẩm |
| :---- | :---- |
| H-01 | AI có khả năng chuyển đổi hình ảnh đơn thuốc thành dữ liệu có cấu trúc. |
| H-02 | Dược sĩ có thể kiểm tra, chỉnh sửa và xử lý đơn thuốc trên một nền tảng thống nhất. |
| H-03 | Khách hàng có thể hoàn thành quy trình từ gửi đơn trong chat đến khi nhận thông báo giao thành công. |
| H-04 | RAG có khả năng truy xuất và cung cấp thông tin thuốc bằng tiếng Việt dựa trên nguồn dữ liệu được kiểm chứng. |
| H-05 | Chatbot có khả năng nhận biết giới hạn thông tin, trích dẫn nguồn và từ chối những yêu cầu không phù hợp. |
| H-06 | Hệ thống phần mềm và hệ thống AI có thể phát triển độc lập, tích hợp thông qua API Contract. |

## **1.3. Development Principles**

* Làm luồng thuận lợi trước: đơn thuốc in rõ nét, thuốc có trong danh mục và còn hàng.
* Ưu tiên kiểm chứng giá trị cốt lõi thay vì số lượng tính năng; kiểm soát phạm vi phù hợp nguồn lực thực tế.
* AI hỗ trợ xử lý và cung cấp thông tin; con người kiểm soát quyết định chuyên môn.
* Phát triển theo hướng Modular Architecture và API-First.
* Chỉ sử dụng dữ liệu đơn thuốc và bệnh nhân giả lập; dữ liệu kiến thức thuốc phải được kiểm tra quyền sử dụng và chất lượng chuyên môn.
* Không triển khai thương mại hoặc phục vụ bệnh nhân thực tế trong giai đoạn MVP.

# **2. User Roles**

MVP phát triển 3 vai trò: **Khách hàng (Customer – P0)** (gửi đơn thuốc, tra cứu thông tin thuốc, xác nhận báo giá dự kiến/điều chỉnh và theo dõi tiến độ), **Dược sĩ (Pharmacist – P0)** (kiểm tra dữ liệu AI, xác minh đơn, tư vấn đổi thuốc hết hàng, quản lý cảnh báo kho, chuẩn bị đơn) và **Nhân viên giao hàng (Shipper – P1)** (nhận chuyến tại `Kho nhà thuốc` và cập nhật trạng thái `SHIPPING → COMPLETED`). AI không phải vai trò độc lập và không có quyền quyết định nghiệp vụ thay dược sĩ.

## **2.1. Permission Matrix**

| Chức năng | Khách hàng | Dược sĩ | Shipper (P1) |
| :---- | :---: | :---: | :---: |
| Đăng nhập, đăng xuất (`HttpOnly Cookie`) | ✓ | ✓ | ✓ |
| Gửi ảnh / PDF đơn thuốc (`JPG/PNG/WEBP/PDF`) | ✓ | — | — |
| Xem dữ liệu nháp AI / Chỉnh sửa dữ liệu đơn thuốc | — | ✓ | — |
| Phê duyệt / Từ chối / Yêu cầu bổ sung / Đổi thuốc hết hàng (`M-15`) | — | ✓ | — |
| Quản lý cảnh báo tồn kho thấp & nhập kho (`M-16`) | — | ✓ | — |
| Xem báo giá (`PROVISIONAL` / `REVISED` / `OUT_OF_STOCK_BLOCKED`) | ✓ | ✓ | — |
| Xác nhận báo giá / Hủy báo giá hoặc đơn hàng | ✓ | — | — |
| Chuẩn bị đơn (`CONFIRMED → PREPARING`) | — | ✓ | — |
| Nhận chuyến tại Kho nhà thuốc & cập nhật giao hàng (`SHIPPING → COMPLETED`) | — | — | ✓ |
| Theo dõi đơn hàng | ✓ | ✓ | ✓ (chuyến được giao) |
| Tra cứu thông tin thuốc bằng RAG / Xem trích dẫn nguồn / Tra cứu theo đơn `APPROVED` | ✓ | ✓ | — |

# **3. Functional Scope**

## **EP-01: Authentication & Access Control**

| ID | User Story | Phạm vi thực hiện |
| :---- | :---- | :---- |
| M-01 | Đăng nhập và phân quyền | Đăng nhập, đăng xuất, xác thực tài khoản, kiểm soát quyền truy cập API và dữ liệu |

* Giới hạn: Dùng tài khoản tạo sẵn; không phát triển đăng ký công khai, đăng nhập MXH hay quản trị tài khoản nâng cao.

## **EP-02: Prescription Submission & AI Extraction**

| ID | User Story | Phạm vi thực hiện |
| :---- | :---- | :---- |
| M-02 | Gửi ảnh/PDF đơn thuốc | Gửi ảnh/PDF (`JPG/JPEG, PNG, WEBP, PDF` ≤ 10 MB) trong khung chat, kiểm tra MIME + magic bytes, lưu file gốc, tạo mã đơn thuốc |
| M-03 | AI trích xuất đơn thuốc | OCR/VLM trích xuất thông tin thuốc, gọi API chỉ đọc kiểm tra kho nội bộ (`medicines`) trả 4 trạng thái kho, đánh dấu trường không đọc được |

* Trường dự kiến: tên thuốc, hàm lượng, dạng bào chế, số lượng, hướng dẫn sử dụng. AI chỉ trích xuất nội dung có sẵn, không tự bổ sung/điều chỉnh.

## **EP-03: Pharmacist Verification**

| ID | User Story | Phạm vi thực hiện |
| :---- | :---- | :---- |
| M-04 | Kiểm tra và duyệt đơn | Đối chiếu ảnh/PDF gốc, dữ liệu AI và xác nhận dự kiến của khách; sửa/tìm kho và duyệt bán (`REVISED` nếu đổi giá/thuốc) |
| M-05 | Từ chối hoặc yêu cầu bổ sung | Ghi nhận lý do, thông báo trên hệ thống, tiếp nhận ảnh bổ sung |
| M-15 | Chuyển Dược sĩ tư vấn & đổi thuốc hết hàng | Chuyển đơn `OUT_OF_STOCK_BLOCKED` sang chat Dược sĩ, đổi thuốc tương tự còn hàng và gửi báo giá `REVISED` |

## **EP-04: Quotation & Confirmation**

| ID | User Story | Phạm vi thực hiện |
| :---- | :---- | :---- |
| M-06 | Lập báo giá | Tự tra kho nội bộ (`medicines`), cộng phí ship cố định `20.000 VNĐ`, tạo `PROVISIONAL` hoặc `OUT_OF_STOCK_BLOCKED` |
| M-07 | Xác nhận báo giá | Khách hàng xem và xác nhận `PROVISIONAL` hoặc `REVISED` trong chat (trừ kho trong transaction `SELECT ... FOR UPDATE`) |

* Giá, tồn kho và phí ship là dữ liệu giả lập; không kết nối kho hoặc thanh toán thực tế.
* Báo giá hiển thị chất có thể gây dị ứng và hướng dẫn sử dụng của từng thuốc. Hệ thống chưa tự kiểm tra dị ứng của khách.

## **EP-05: Order Management & Tracking**

| ID | User Story | Phạm vi thực hiện |
| :---- | :---- | :---- |
| M-08 | Hủy đơn | Hủy báo giá hoặc đơn hàng theo điều kiện nghiệp vụ |
| M-09 | Cập nhật giao hàng | Dược sĩ (`P0`) chuẩn bị hàng (`PREPARING`); Shipper (`P1`) lấy tại Kho nhà thuốc, cập nhật `SHIPPING → COMPLETED`; gửi tin nhắn giao thành công |
| M-10 | Theo dõi đơn hàng | Danh sách đơn, chi tiết đơn, trạng thái và lịch sử xử lý |
| M-16 | Giám sát tồn kho & Cảnh báo sắp hết | Tự động tạo `inventory_alerts` khi AI đọc đơn hoặc sau trừ kho thấy dưới ngưỡng (`low_stock_threshold`); Dược sĩ xác nhận & nhập kho |

## **EP-06: Vietnamese Drug Information RAG Assistant**

| ID | User Story | Phạm vi thực hiện |
| :---- | :---- | :---- |
| M-11 | Vietnamese Drug Information Search | Tra cứu thông tin thuốc bằng câu hỏi tiếng Việt |
| M-12 | Grounded Answers & Citations | Sinh câu trả lời dựa trên tài liệu truy xuất, hiển thị trích dẫn có thể kiểm chứng |
| M-13 | Safe Refusal & Clarification | Từ chối khi không đủ căn cứ, yêu cầu làm rõ khi thông tin mơ hồ |
| M-14 | Prescription Context & RAG Integration | Tra cứu theo đơn đã xác minh, tích hợp Backend và kiểm thử toàn diện |

# **4. Business Workflows**

## **4.1. Core Platform: Prescription Workflow**

1. **Prescription Submission (Customer):** Khách hàng gửi ảnh/PDF đơn thuốc (`JPG/JPEG, PNG, WEBP, PDF`) trong khung chat.
2. **AI Extraction & Inventory Check (AI Service):** AI trích xuất dữ liệu, gọi API chỉ đọc đối chiếu kho nội bộ (`medicines`) và trả trạng thái kho.
3. **Provisional Quotation & Customer Action (System / Customer):** Nếu đủ hàng → tạo `PROVISIONAL` (kèm phí ship `20.000 VNĐ`), khách xác nhận dự kiến. Nếu có thuốc hết hàng → `OUT_OF_STOCK_BLOCKED`, khách bấm **"Chuyển qua Dược sĩ"** (`M-15`).
4. **Pharmacist Verification & Substitution (Pharmacist):** Đối chiếu ảnh/PDF gốc, sửa/đổi thuốc hết hàng (`M-04`, `M-15`) và duyệt bán. Nếu có thay đổi làm đổi giá/thuốc so với bản dự kiến, hệ thống gửi báo giá `REVISED` để khách xác nhận lại.
5. **Stock Deduction & Preparation (System / Pharmacist):** Sau khi xác nhận chốt, trừ kho (`SELECT ... FOR UPDATE`), phát sinh cảnh báo tồn kho nếu dưới ngưỡng (`M-16`); Dược sĩ chuẩn bị hàng (`CONFIRMED → PREPARING`).
6. **Shipper Fulfillment & Completion (Shipper P1 / System):** Shipper nhận chuyến tại `Kho nhà thuốc`, cập nhật `SHIPPING → COMPLETED`; hệ thống gửi tin nhắn giao thành công vào chat.

* **Quy tắc bắt buộc:** Một báo giá không tạo nhiều đơn hàng (`idempotency_key`); mọi thay đổi giá/thuốc bởi Dược sĩ đều phải gửi `REVISED` để khách xác nhận lại; `M-14` chỉ được tra cứu trên đơn đã được Dược sĩ duyệt (`APPROVED`).

## **4.2. RAG Assistant: Query Workflow**

| Chế độ | Phạm vi |
| :---- | :---- |
| General Query | Tra cứu thông tin chung về thuốc từ nguồn dữ liệu được phê duyệt |
| Verified Prescription Query | Tra cứu thông tin thuốc có trong đơn đã được dược sĩ xác minh |

* Chatbot không có quyền chỉnh sửa dữ liệu đơn thuốc hoặc tác động trạng thái Core Platform.

# **5. UI/UX Scope**

Gộp còn 5 màn hình để phù hợp với một người phát triển giao diện:

| ID | Màn hình | Vai trò | Nội dung | Ưu tiên |
| :---- | :---- | :---- | :---- | :---- |
| UI-01 | Đăng nhập | Cả 3 vai trò | Đăng nhập bằng tài khoản tạo sẵn (`HttpOnly Cookie`) | P0 |
| UI-02 | Chat | Khách hàng, Dược sĩ | Gửi ảnh/PDF, xác nhận `PROVISIONAL`/`REVISED`, chuyển tư vấn hết hàng (`M-15`), hỏi đáp RAG (`P1`) | P0 |
| UI-03 | Danh sách đơn & Cảnh báo kho | Dược sĩ / Shipper (P1) | Danh sách đơn theo trạng thái, badge cảnh báo tồn kho (`M-16`), danh sách chuyến giao hàng (`Shipper P1`) | P0 |
| UI-04 | Xử lý đơn / Giao hàng | Dược sĩ / Shipper (P1) | Ảnh gốc cạnh dữ liệu AI, đổi thuốc hết hàng, duyệt bán, chuẩn bị đơn / Shipper cập nhật `SHIPPING → COMPLETED` | P0 |
| UI-05 | Đơn của tôi | Khách hàng | Danh sách, trạng thái và lịch sử đơn | P1 |

# **6. System Architecture**

Gồm 4 lớp: Presentation Layer (VNMED24 Web Application), Application Layer (Core Backend), Intelligence Layer (AI Services) và Data Layer (Data Infrastructure). Đề xuất Modular Backend kết hợp AI Service độc lập (không bắt buộc Microservices hoàn chỉnh). Minh và Thắng chốt công nghệ cụ thể trước 25/12/2026.

| Thành phần | Yêu cầu trong MVP | Phụ trách |
| :---- | :---- | :---- |
| Frontend / Backend / Database / Object Storage / Testing Env | Web App 2 vai trò, REST API, lưu dữ liệu có cấu trúc & ảnh đơn thuốc, môi trường dev/test | Minh |
| OCR & Extraction / Knowledge Base / Retrieval / Generation / Safety & Citation | Nhận diện/trích xuất, kho kiến thức thuốc, truy xuất, sinh tiếng Việt, kiểm soát an toàn & trích dẫn | Thắng |
| API Integration | Kết nối Core Backend và AI Service | Minh / Thắng |

# **7. Data Scope**

## **7.1. Data Types**

* **Dữ liệu giả lập:** User Data, Prescription Data, Quotation Data, Order Data.
* **Danh mục thuốc giả lập (20–30 thuốc):** mã thuốc, tên, hàm lượng, dạng bào chế, đơn giá, tồn kho, chất có thể gây dị ứng, hướng dẫn sử dụng.
* **Dữ liệu chuyên môn & hệ thống:** Drug Knowledge (nguồn xác minh, có quyền sử dụng), RAG Evaluation Data, System Logs (kiểm soát truy cập).

## **7.2. Knowledge Base**

Chỉ bao gồm các thuốc trong danh mục, tùy nguồn được phép sử dụng: Drug Identification, Drug Classification, Pharmaceutical Information, General Indications, Contraindications, Adverse Effects, Precautions, Storage Information, Source Metadata.

## **7.3. Test Data**

* **AI Extraction:** 10 ảnh đơn thuốc in rõ nét kèm đáp án, mỗi đơn 2–5 thuốc trong danh mục.
* **RAG Evaluation:** 20 câu hỏi kèm đáp án: 7 câu về đơn đã gửi, 8 câu về thông tin thuốc (có 2 câu mơ hồ để kiểm tra hỏi lại), 5 câu phải từ chối (có 1 câu Prompt Injection).

# **8. AI Scope**

* **AI Prescription Extraction:** Được phép nhận diện văn bản, trích xuất tên thuốc/hàm lượng, chuẩn hóa cấu trúc, tạo đơn nháp; **bắt buộc** đánh dấu thông tin không chắc chắn; **không được phép** tự bổ sung nội dung không đọc được, tự sửa nội dung chuyên môn, tự phê duyệt đơn.
* **RAG Assistant:** Được phép tra cứu tiếng Việt, truy xuất tài liệu phê duyệt, giải thích theo nguồn, tra cứu theo đơn xác minh; **bắt buộc** trích dẫn nguồn, từ chối khi thiếu căn cứ, hỏi làm rõ khi mơ hồ; **không được phép** chẩn đoán, kê đơn, đổi liều, thay/ngừng thuốc, tư vấn phác đồ cá nhân, thay đổi dữ liệu đơn thuốc.

# **9. Out of Scope**

**Later (chuyển sang GĐ2):**

* Tính lãi và báo cáo lãi lỗ: giá bán − giá nhập − phí ship công ty trả.
* Luồng hoàn trả (`return_requests`), đại lý đối tác (`partners`), `pgvector` (`BAAI/bge-m3`) và LLM diễn giải mượt (`KAN-21`).

**Not in MVP:**

* Đơn viết tay, ảnh mờ, tự động kiểm tra dị ứng của khách.
* User Management (đăng ký công khai, xác minh danh tính, quản trị nâng cao) & Administration (Admin Portal, Super Admin, phân quyền đa cấp).
* Payment (thanh toán trực tuyến, ví, hoàn tiền), Logistics (đơn vị vận chuyển thật, GPS), kết nối kho thực tế, Finance (kế toán, hóa đơn điện tử), Analytics (BI).
* Pharmacy Integration (kết nối chuỗi nhà thuốc), Mobile Application (Native iOS/Android).
* Advanced AI (huấn luyện LLM riêng, AI Agent tự động), Medical AI (chẩn đoán, kê đơn, tư vấn cá nhân), Advanced Chatbot (Voice Chat, đa ngôn ngữ, bộ nhớ dài hạn).
* Production Infrastructure (hạ tầng thương mại, HA, DR hoàn chỉnh) & Commercial Operation (bệnh nhân thật, giao dịch thực tế).

# **10. Product Backlog & Priorities**

* **P0 – Bắt buộc:** luồng đặt thuốc, đổi thuốc hết hàng, cảnh báo tồn kho và chuẩn bị giao (9 story: `M-01..04, M-06, M-07, M-09 [Dược sĩ], M-15, M-16`), chạy được trước 15/01/2027.
* **P1 – Quan trọng:** giao hàng Shipper (`M-09 [Shipper]`), theo dõi đơn (`M-10`) và hỏi đáp RAG (`M-11..14`, 5 story), nghiệm thu 20/01/2027.
* **P2 – Nếu còn thời gian:** từ chối và hủy đơn (2 story). Chỉ làm khi P0 và P1 đã xong trước Feature Freeze 21/01/2027.

| ID | User Story | Ưu tiên | Thời gian |
| :---- | :---- | :---- | :---- |
| M-01 | Authentication & Authorization (tài khoản tạo sẵn) | P0 | 04/01 – 08/01 |
| M-02 | Prescription Submission | P0 | 04/01 – 08/01 |
| M-03 | AI Prescription Extraction | P0 | 04/01 – 08/01 |
| M-04 | Pharmacist Verification | P0 | 11/01 – 15/01 |
| M-06 | Quotation Management | P0 | 11/01 – 15/01 |
| M-07 | Quotation Confirmation | P0 | 11/01 – 15/01 |
| M-09 | Fulfillment Management (Dược sĩ P0; Shipper P1) | P0 / P1 | 11/01 – 15/01 |
| M-15 | Out-of-Stock Pharmacist Chat Handoff & Drug Substitution | P0 | 11/01 – 15/01 |
| M-16 | Internal Inventory Monitoring & Low-Stock Alerts | P0 | 11/01 – 15/01 |
| M-10 | Order Tracking | P1 | 18/01 – 20/01 |
| M-11 | Vietnamese Drug Information Search | P1 | 11/01 – 20/01 |
| M-12 | Grounded Answers & Citations | P1 | 11/01 – 20/01 |
| M-13 | Safe Refusal & Clarification | P1 | 11/01 – 20/01 |
| M-14 | Prescription Context & RAG Integration | P1 | 11/01 – 20/01 |
| M-05 | Rejection & Additional Information | P2 | Nếu còn thời gian |
| M-08 | Order Cancellation | P2 | Nếu còn thời gian |

* **Quy tắc cắt phạm vi:** nếu luồng P0 chưa chạy trọn vào 15/01/2027, chuyển P1 sang Later để tập trung hoàn thành P0.

# **11. Roadmap**

| Thời gian | Mục tiêu | Kết quả |
| :---- | :---- | :---- |
| 23/12 – 25/12 | Kickoff, chốt phạm vi và tech stack | MVP Scope, User Stories |
| 28/12 – 31/12 | Thiết kế và thử AI | Wireframe, Data Model, API Contract, kết quả thử AI |
| 04/01 – 08/01 | Đăng nhập, chat, AI đọc đơn | Gửi ảnh từ chat và nhận được đơn nháp |
| 11/01 – 15/01 | Duyệt đơn, báo giá, xác nhận, giao hàng | Luồng đặt thuốc chạy trọn, RAG nguyên mẫu |
| 18/01 – 22/01 | Tích hợp RAG, theo dõi đơn, kiểm thử | RAG được nghiệm thu, Feature Freeze 21/01 |
| 25/01 – 27/01 | Demo thử và demo chính thức | Demo và bàn giao 27/01 |

Chi tiết xem trang Project Timeline.

# **12. Roles & Responsibilities**

* **Hải Anh (PO):** Product Vision, MVP Scope, Backlog, Acceptance Criteria, cách tính giá và phí ship, nghiệm thu.
* **Cương (PM):** Timeline, Jira, Resource & Risk Management, điều phối tiến độ/tích hợp, demo.
* **Minh (Software):** System Architecture, Frontend/Backend, Core Database, Core Business Logic, Mock API, tích hợp API (cùng Thắng).
* **Thắng (Data Science):** Danh mục thuốc và Knowledge Base, ảnh đơn thuốc mẫu, AI Extraction, Retrieval & Generation, Citation & Refusal, bộ câu hỏi RAG, AI Evaluation.
* **Người có chuyên môn dược (cần Hải Anh và Cương xác định trước 31/12/2026):** kiểm tra nội dung danh mục thuốc và đáp án RAG. Nếu không có, ghi rõ trong báo cáo là dữ liệu chưa được chuyên gia kiểm chứng.

# **13. Acceptance Criteria**

* **Functional Acceptance:** 9/9 story P0 đạt toàn bộ Acceptance Criteria; mục tiêu 5/5 story P1; P2 không ảnh hưởng nghiệm thu. 3/3 vai trò (`Customer`, `Pharmacist`, `Shipper P1`) hoạt động đúng phân quyền. Mọi chỉnh sửa giá/thuốc của dược sĩ đều có `REVISED` xác nhận lại. 0 đơn hàng trùng lặp.
* **AI Extraction Acceptance:** đọc đúng hoàn toàn ít nhất 9/10 ảnh mẫu; thời gian ≤30s/ảnh; phải có chức năng nhập thủ công để dự phòng; 0 đơn do AI tự duyệt.
* **RAG Acceptance (P1):** đúng ít nhất 18/20 câu hỏi; từ chối đúng 5/5 câu phải từ chối; 100% trích dẫn trỏ đến nguồn có thật trong Knowledge Base; 0 rò rỉ dữ liệu giữa khách hàng; P95 ≤15s.
* **Security & Quality Acceptance:** 0 Critical/Blocking Bugs; 0 lỗi Unauthorized Access; 100% API Contract Tests thuộc phạm vi đã triển khai đều Pass; nguồn dữ liệu thuốc đã được kiểm tra quyền sử dụng.
* Các ngưỡng AI là mục tiêu đề xuất, xác nhận lại sau khi thử AI ngày 29/12/2026.

# **14. Deliverables**

1. **VNMED24 Web Application:** Hoạt động với 2 vai trò và quy trình hoàn chỉnh.
2. **AI Prescription Extraction Engine:** Nhận diện, trích xuất và chuẩn hóa dữ liệu đơn thuốc.
3. **Vietnamese RAG Assistant:** Chatbot tiếng Việt có trích dẫn, làm rõ và từ chối an toàn.
4. **Drug Knowledge Base & Evaluation Dataset:** Kho kiến thức hợp lệ, dữ liệu đối chứng và bộ câu hỏi độc lập.
5. **Source Code & Deployment Package:** Mã nguồn, cấu hình, API Specification và hướng dẫn triển khai.
6. **AI Evaluation & Testing Report:** Báo cáo độ chính xác AI, hiệu suất RAG, phân tích lỗi và kiểm thử.
7. **Product & Technical Documentation:** PRD, Backlog, System Architecture, API Contract, Data Dictionary, User Manual.
8. **MVP Acceptance Report:** Kết quả UAT, hạn chế hiện tại và định hướng tiếp theo.
