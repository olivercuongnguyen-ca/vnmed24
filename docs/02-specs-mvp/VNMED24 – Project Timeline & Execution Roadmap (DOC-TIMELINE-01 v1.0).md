# **VNMED24 – PROJECT TIMELINE & EXECUTION ROADMAP**

Báo cáo tiến độ và lộ trình triển khai dự án MVP

| Thông tin | Nội dung |
| :---- | :---- |
| Dự án | VNMED24 |
| Mã tài liệu | DOC-TIMELINE-01 |
| Phiên bản | 1.2 (Đồng bộ DOC-US-01 v1.3 & KAN-21) |
| Trạng thái | Approved |
| Thời gian | 23/12/2026 – 27/01/2027 (25 ngày làm việc, nghỉ 01/01) |
| Phương pháp quản trị | Kanban với các mốc hằng tuần |
| Quy mô nhân sự | 4 người (Hải Anh – PO, Cương – PM, Minh – Software Engineer, Thắng – Data Scientist) |
| Phạm vi | 6 Epic – 16 User Story (9 P0, 5 P1, 2 P2) · 3 vai trò (Customer, Pharmacist, Shipper P1) |
| Phụ trách | Cương |

## **Changelog (v1.2)**

* Đồng bộ **DOC-US-01 v1.3 (25/12/2026)** & **KAN-21 (28/12/2026)**: bổ sung `M-15`, `M-16` (P0) và vai trò `Shipper (P1)` vào `M-09`; giữ nguyên mốc thời gian `23/12/2026 – 27/01/2027` và hoãn `pgvector` sang GĐ2.

## **Changelog (v1.1)**

* Kết thúc ngày 27/01/2027 thay vì 05/02/2027.
* Bắt đầu từ kickoff 23/12/2026 và tính ngày nghỉ 01/01/2027.
* Dùng Kanban theo board Jira thay cho 6 Sprint Scrum.
* Ưu tiên luồng đặt thuốc P0 trước, RAG và theo dõi đơn là P1.
* Giảm số buổi họp và số tài liệu bàn giao để phù hợp với nhóm 4 người.

# **1. Overview**

Phát triển hai hợp phần song song dựa trên API Contract, nối với nhau lần đầu ngày **08/01/2027**:

* **Core Platform:** Tiếp nhận, số hóa, kiểm duyệt và điều phối đơn thuốc qua chat.
* **RAG Assistant:** Chatbot tra cứu thông tin thuốc bằng tiếng Việt, trích dẫn nguồn và từ chối an toàn.

| Giai đoạn | Thời gian | Số ngày làm việc | Mục tiêu |
| :---- | :---- | :---: | :---- |
| 1. Kickoff & Scope | 23/12 – 25/12 | 3 | Chốt phạm vi và tech stack |
| 2. Design & AI Test | 28/12 – 31/12 | 4 | Chốt thiết kế, API Contract và model AI |
| 3. Build 1 | 04/01 – 08/01 | 5 | Gửi ảnh từ chat và nhận được đơn nháp |
| 4. Build 2 | 11/01 – 15/01 | 5 | Luồng đặt thuốc chạy trọn |
| 5. RAG & Testing | 18/01 – 22/01 | 5 | Nghiệm thu, Feature Freeze |
| 6. Demo | 25/01 – 27/01 | 3 | Demo và bàn giao |

# **2. Milestones**

| Mã | Ngày | Tên mốc | Điều kiện đạt |
| :---- | :---- | :---- | :---- |
| MS-01 | 23/12/2026 | Project Kickoff | Thống nhất mục tiêu, vai trò và cách làm việc |
| MS-02 | 25/12/2026 | Scope & Tech Stack | Hải Anh duyệt phạm vi; Minh và Thắng chốt công nghệ |
| MS-03 | 31/12/2026 | Design & API Approval | Wireframe, Data Model, API Contract được duyệt; chọn xong model AI |
| MS-04 | 08/01/2027 | First Integration | Gửi 1 ảnh từ chat và nhận được đơn nháp thật |
| MS-05 | 15/01/2027 | Ordering Flow Ready | Luồng P0 chạy trọn từ gửi ảnh đến Đã giao |
| MS-06 | 20/01/2027 | P0 & RAG Acceptance | Hải Anh nghiệm thu P0 và P1 |
| MS-07 | 21/01/2027 | Feature Freeze | Ngừng thay đổi tính năng, chỉ sửa lỗi nghiêm trọng |
| MS-08 | 27/01/2027 | Demo & Handover | Demo và nộp đủ tài liệu |

# **3. Detailed Plan**

## **3.1. Kickoff & Scope (23/12 – 25/12)**

* **Hải Anh:** MVP Scope, User Stories, cách tính giá và phí ship.
* **Cương:** Kickoff, board Jira, hỏi mentor về ngày demo và yêu cầu nộp bài.
* **Minh:** Tech stack cho giao diện, API và database; tạo repository.
* **Thắng:** Tech stack cho AI, chọn 2–3 model để thử, chuẩn bị 10 ảnh đơn thuốc in mẫu kèm đáp án.

## **3.2. Design & AI Test (28/12 – 31/12)**

* **Minh:** Kiến trúc, Data Model, wireframe 5 màn hình, OpenAPI và Mock API.
* **Thắng:** Thử AI trên 10 ảnh mẫu và báo kết quả ngày 29/12; danh mục 20–30 thuốc; kiểm tra quyền sử dụng nguồn dữ liệu; thiết kế RAG.
* **Cương:** Tổ chức buổi chốt API Contract, lập danh sách rủi ro.
* **Hải Anh:** Duyệt wireframe và API Contract, viết nội dung tin nhắn của chatbot.

## **3.3. Build 1 (04/01 – 08/01)**

*User Stories: M-01, M-02, M-03*

* **Minh:** Khởi tạo dự án và database, đăng nhập bằng tài khoản tạo sẵn, màn hình chat, gửi ảnh, tạo đơn nháp.
* **Thắng:** AI Extraction, khớp thuốc với danh mục, chuẩn bị Knowledge Base và 20 câu hỏi RAG kèm đáp án.
* **Cương:** Kiểm tra lần nối đầu tiên ngày 08/01.
* **Hải Anh:** Xem bản chạy thử và duyệt 20 câu hỏi RAG.

## **3.4. Build 2 (11/01 – 15/01)**

*User Stories: M-04, M-06, M-07, M-09 (Dược sĩ P0 / Shipper P1), M-15, M-16*

* **Minh:** Báo giá `PROVISIONAL`/`REVISED` (phí ship 20.000đ), xác nhận trong chat, đối chiếu & duyệt đơn (`M-04`), luồng chuyển Dược sĩ đổi thuốc hết hàng (`M-15`), cảnh báo tồn kho thấp (`M-16`), chuẩn bị đơn (`PREPARING`) và màn hình giao hàng `Shipper (P1)` (`M-09`).
* **Thắng:** Sửa lỗi AI Extraction & đọc kho nội bộ (`M-03`); Hybrid RAG nguyên mẫu (`Exact + Alias + tsvector`) gồm truy xuất, trả lời, trích dẫn và từ chối (`M-11` đến `M-14`).
* **Cương:** Kiểm tra mốc P0 ngày 15/01, quyết định cùng Hải Anh có tiếp tục P1 hay không.
* **Hải Anh:** Xem luồng P0.

## **3.5. RAG & Testing (18/01 – 22/01)**

*User Stories: M-10 đến M-14*

* **Minh:** Hỏi đáp trong chat, trang Đơn của tôi, đưa bản demo lên môi trường chạy thử, sửa lỗi.
* **Thắng:** Chạy 20 câu hỏi và chỉnh RAG ngày 19/01, báo cáo đánh giá AI, sửa lỗi.
* **Cương:** Tổng hợp lỗi, slide báo cáo ngày 22/01.
* **Hải Anh:** Nghiệm thu P0 ngày 19/01, P1 ngày 20/01.

## **3.6. Demo (25/01 – 27/01)**

* **Cả team:** Demo thử lần 1 ngày 25/01; lần 2 và quay video dự phòng ngày 26/01; demo và nộp bài ngày 27/01.

# **4. User Story Progress**

| Mốc | Story hoàn thành thêm | Tích lũy |
| :---- | :---- | :---- |
| 08/01/2027 | M-01, M-02, M-03 | 3/16 (18,8%) |
| 15/01/2027 | M-04, M-06, M-07, M-09 (Dược sĩ P0), M-15, M-16 | 9/16 (56,3%) – đủ P0 |
| 20/01/2027 | M-09 (Shipper P1), M-10, M-11, M-12, M-13, M-14 | 14/16 (87,5%) – đủ P0 và P1 |

* `M-05` và `M-08` thuộc **P2**, chỉ làm khi còn thời gian trước Feature Freeze.

# **5. Dependencies**

| Công việc | Điều kiện tiên quyết | Hạn | Ảnh hưởng nếu chậm |
| :---- | :---- | :---- | :---- |
| Thử model AI | 10 ảnh đơn mẫu kèm đáp án | 29/12/2026 | Chậm chọn model và AI Extraction |
| API Contract | Chốt phạm vi MVP | 31/12/2026 | Chậm cả hai luồng phát triển |
| Danh mục thuốc | Schema thuốc | 31/12/2026 | Chậm khớp thuốc và báo giá |
| AI Extraction | Model AI, schema đơn thuốc | 07/01/2027 | Chậm lần nối đầu tiên |
| Pharmacist Verification | Đơn thuốc nháp | 13/01/2027 | Chậm báo giá |
| Quotation & Order | Đơn thuốc đã duyệt | 14/01/2027 | Chậm luồng P0 |
| Knowledge Base | Nguồn dữ liệu hợp lệ | 11/01/2027 | Chậm phát triển RAG |
| RAG Integration | Luồng P0 và RAG nguyên mẫu | 18/01/2027 | Chậm nghiệm thu P1 |
| Demo | Hoàn thành sửa lỗi | 22/01/2027 | Thiếu thời gian demo thử |

# **6. Resource Allocation**

Dự toán cho 25 ngày làm việc.

| Thành viên | Giờ/ngày | Tổng giờ | Giờ hiệu dụng (80%) |
| :---- | :---: | :---: | :---: |
| Minh – Software | 8 | 200 | 160 |
| Thắng – Data Science | 8 | 200 | 160 |
| Cương – PM | 4 | 100 | 80 |
| Hải Anh | 2 | 50 | 40 |
| **Tổng** | | **550** | **440** |

* Số giờ mỗi ngày là giả định. Cương cần xác nhận với từng thành viên trước **25/12/2026**.

# **7. Meetings & KPIs**

| Hoạt động | Thời điểm | Thời lượng | Người tham gia |
| :---- | :---- | :---- | :---- |
| Lập kế hoạch tuần | Thứ Hai | 30 phút | Cả team |
| Daily Standup | Hằng ngày | 10–15 phút | Cả team |
| Demo và tổng kết tuần | Thứ Sáu | 30–45 phút | Cả team |
| Báo cáo tuần | Ngày làm việc cuối tuần | – | Cương |

**KPI:**

* 9/9 story P0 hoàn thành trước 15/01/2027.
* Các mốc `MS-01` đến `MS-08` đạt đúng ngày.
* Việc bị vướng có người xử lý trong ngày.
* Không thêm tính năng khi chưa được Hải Anh và Cương duyệt.

# **8. Risk Management**

* **GREEN (On Track):** đúng kế hoạch.
* **AMBER (At Risk):** có nguy cơ chậm hoặc ảnh hưởng việc khác.
* **RED (Off Track):** không đạt mốc nếu không điều chỉnh. Báo ngay cho Cương.

| Mã | Rủi ro | Phụ trách | Cách xử lý |
| :---- | :---- | :---- | :---- |
| TR-01 | Chậm API Contract | Minh, Thắng | Chốt endpoint P0 trước, P1 bổ sung sau |
| TR-02 | Thiếu nguồn dữ liệu thuốc hợp lệ | Thắng | Giới hạn trong 20–30 thuốc mẫu |
| TR-03 | Minh quá tải | Minh, Cương | Gộp màn hình, Thắng hỗ trợ dữ liệu mẫu và kiểm thử, cắt P2 |
| TR-04 | AI Extraction chưa đạt | Thắng | Thử model khác hoặc đơn giản hóa mẫu đơn trước 31/12 |
| TR-05 | RAG chưa đạt độ chính xác | Thắng | Thu hẹp loại câu hỏi được hỗ trợ |
| TR-06 | Chậm tích hợp | Minh, Thắng | Nối lần đầu ngày 08/01 |
| TR-07 | Phát sinh yêu cầu ngoài MVP | Hải Anh | Đưa vào danh sách Later |
| TR-08 | Thiếu người đánh giá chuyên môn dược | Cương, Hải Anh | Tìm người trước 31/12 hoặc ghi rõ hạn chế trong báo cáo |
| TR-09 | Thiếu thời gian kiểm thử | Cương | Giữ Feature Freeze ngày 21/01 |
| TR-10 | Thành viên thiếu thời gian làm việc | Cương, Hải Anh | Xác nhận giờ làm việc trước 25/12 |

**Khi chậm tiến độ, cắt theo thứ tự (Hải Anh phê duyệt):**

1. Bỏ P2: từ chối và hủy đơn.
2. Đơn giản hóa trang Đơn của tôi và danh sách đơn.
3. Nếu P0 chưa chạy trọn vào 15/01/2027, chuyển RAG sang Later.

* Không cắt kiểm tra an toàn AI, kiểm tra phân quyền hoặc bước dược sĩ duyệt. Không dùng nguồn dữ liệu chưa xác minh quyền sử dụng.

# **9. Deliverables**

| Hạn | Sản phẩm | Phụ trách |
| :---- | :---- | :---- |
| 25/12/2026 | MVP Scope, User Stories | Hải Anh |
| 31/12/2026 | System Architecture, Data Model, wireframe, Mock API | Minh |
| 31/12/2026 | API Contract | Minh, Thắng |
| 31/12/2026 | Danh mục thuốc, kết quả thử model AI | Thắng |
| 15/01/2027 | Luồng đặt thuốc P0 | Minh, Thắng |
| 20/01/2027 | RAG Assistant, báo cáo đánh giá AI | Thắng |
| 20/01/2027 | Bản demo trên môi trường chạy thử | Minh |
| 22/01/2027 | Slide báo cáo | Cương |
| 27/01/2027 | Mã nguồn, hướng dẫn chạy, tài liệu dự án | Minh, Thắng, Cương |

# **10. Open Items**

Cương cần xác nhận các mục sau và cập nhật timeline nếu có thay đổi:

* Ngày demo chính thức với mentor.
* Lịch nghỉ và số giờ làm việc của từng thành viên.
* Ước lượng công việc với Minh và Thắng.
* Nghiệm thu chỉ áp dụng cho MVP trên môi trường giả lập, không đồng nghĩa đủ điều kiện triển khai thương mại.
