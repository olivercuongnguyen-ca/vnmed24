# VNMED24
## PRODUCT OWNER EXECUTION PLAN
### Kế hoạch quản trị và phát triển sản phẩm

| Thông tin | Nội dung |
|---|---|
| Dự án | VNMED24 |
| Phiên bản tài liệu | 3.0 – Integrated Core Platform & RAG Assistant |
| Ngày cập nhật | 31/12/2026 (Đồng bộ `DOC-US-01 v1.3`) |
| Giai đoạn | Minimum Viable Product – MVP |
| Thời gian triển khai | 6 tuần |
| Phương pháp quản trị | Agile/Scrum |
| Chu kỳ Sprint đề xuất | 1 tuần |
| Phạm vi | 3 vai trò (`Customer` – P0, `Pharmacist` – P0, `Shipper` – P1) – **16 User Story (`M-01` – `M-16`: 9 P0, 5 P1, 2 P2)** |
| Nhân sự | 4 người: Nguyễn Hải Anh (PO), Nguyễn Hoàng Cương (PM), Hà Thắng (Data Science), Nguyễn Đức Minh (Software) |
| Hợp phần | VNMED24 Core Platform và VNMED24 AI – RAG Assistant |
| Môi trường | Web Application – Simulation |
| Dữ liệu | Đơn thuốc và tài khoản giả lập; tài liệu thuốc tham chiếu đã xác minh quyền sử dụng và chất lượng |
| Trạng thái tài liệu | Đề xuất chờ phê duyệt (Đã đồng bộ `DOC-US-01 v1.3`) |

> **Ghi chú đồng bộ `DOC-US-01 v1.3` (25/12/2026):** Nguồn sự thật duy nhất (Source of Truth) về phạm vi chức năng là `DOC-US-01 v1.3`: **16 User Story (`M-01` – `M-16`)**, bỏ hoàn toàn `partners`/trần giá `+30%`, vận hành trên 01 kho nội bộ duy nhất (`medicines`, `inventory_alerts`, `inventory_transactions`), bổ sung `M-15` (chuyển chat Dược sĩ khi hết hàng) & `M-16` (cảnh báo sắp hết hàng), thêm vai trò `Shipper` (P1), hỗ trợ `JPG/JPEG/PNG/WEBP/PDF` ≤10 MB, phí ship cố định `20.000 VNĐ`, chuẩn Auth `POST /api/v1/sessions` (`HttpOnly cookie`), và đẩy `return_requests` sang Phase 2.

# I. TẦM NHÌN VÀ ĐỊNH HƯỚNG SẢN PHẨM

## 1. Product Vision – Tầm nhìn sản phẩm

VNMED24 hướng tới xây dựng một nền tảng công nghệ hỗ trợ số hóa quy trình tiếp nhận, xử lý và điều phối đơn thuốc, tạo ra môi trường kết nối hiệu quả giữa khách hàng và dược sĩ.

Sản phẩm ứng dụng trí tuệ nhân tạo để giảm thiểu các thao tác nhập liệu thủ công, chuẩn hóa dữ liệu và nâng cao hiệu quả xử lý nghiệp vụ, đồng thời duy trì vai trò kiểm soát chuyên môn của dược sĩ.

VNMED24 đồng thời nghiên cứu, xây dựng và đánh giá chatbot Retrieval-Augmented Generation (RAG) bằng tiếng Việt để tra cứu thông tin thuốc trên đơn, trả lời dựa trên tài liệu được phép sử dụng, trích dẫn nguồn và từ chối khi thiếu căn cứ. Chatbot không thay thế dược sĩ.

**Nguyên tắc cốt lõi: AI hỗ trợ xử lý và tra cứu dữ liệu, con người kiểm soát và chịu trách nhiệm đối với quyết định chuyên môn.**

## 2. Product Mission – Sứ mệnh sản phẩm

- Đơn giản hóa quy trình gửi và tiếp nhận đơn thuốc.
- Giảm thời gian xử lý thông tin của dược sĩ.
- Tăng tính minh bạch trong báo giá và theo dõi đơn hàng.
- Hạn chế sai sót phát sinh từ quá trình nhập liệu thủ công.
- Xây dựng nền tảng dữ liệu có cấu trúc phục vụ mở rộng hệ thống trong tương lai.
- Cung cấp khả năng tra cứu thông tin thuốc bằng tiếng Việt có căn cứ, minh bạch nguồn và giới hạn an toàn.

## 3. Product Value Proposition – Giá trị sản phẩm

| Đối tượng | Giá trị mang lại |
|---|---|
| Khách hàng | Gửi đơn thuốc thuận tiện, nhận báo giá và theo dõi tiến độ trực tuyến |
| Dược sĩ | Giảm khối lượng nhập liệu, tập trung vào kiểm tra và xác nhận thông tin |
| Doanh nghiệp | Chuẩn hóa quy trình nghiệp vụ, tạo nền tảng để mở rộng quy mô |
| Hệ thống | Hình thành dữ liệu có cấu trúc, hỗ trợ phát triển các chức năng tự động hóa |
| Khách hàng và dược sĩ | Tra cứu thông tin thuốc có nguồn tham chiếu, nhận cảnh báo khi hệ thống không đủ căn cứ trả lời |

## 4. Mục tiêu chiến lược của MVP

MVP không hướng tới việc xây dựng ngay một hệ sinh thái dược phẩm hoàn chỉnh mà tập trung kiểm chứng bốn giả thuyết sản phẩm:

1. AI có khả năng chuyển đổi hình ảnh đơn thuốc thành dữ liệu có cấu trúc với độ chính xác đủ để hỗ trợ dược sĩ.
2. Dược sĩ có thể kiểm tra, chỉnh sửa và xử lý đơn thuốc hiệu quả trên một nền tảng thống nhất.
3. Khách hàng có thể hoàn thành toàn bộ hành trình từ gửi đơn thuốc đến xác nhận và theo dõi đơn mà không cần trao đổi qua nhiều nền tảng khác nhau.
4. RAG có thể truy xuất bằng chứng phù hợp, trả lời câu hỏi tiếng Việt về thuốc có trích dẫn kiểm chứng được và từ chối đúng khi thiếu căn cứ hoặc câu hỏi vượt phạm vi.

MVP chỉ được sử dụng để kiểm chứng mô hình trên dữ liệu giả lập, chưa phải sản phẩm đủ điều kiện triển khai thương mại hoặc phục vụ bệnh nhân thực tế.

---

# II. VAI TRÒ VÀ TRÁCH NHIỆM CỦA PRODUCT OWNER

Product Owner là người chịu trách nhiệm tối đa hóa giá trị sản phẩm, xác định hướng phát triển và đảm bảo đội ngũ kỹ thuật đang xây dựng đúng sản phẩm cần thiết.

## 1. Quản trị tầm nhìn và chiến lược

- Xác định Product Vision, Product Goal và phạm vi sản phẩm.
- Xây dựng và cập nhật Product Roadmap.
- Nghiên cứu thị trường, hành vi khách hàng và các sản phẩm cạnh tranh.
- Đảm bảo định hướng phát triển phù hợp với chiến lược kinh doanh.
- Kiểm soát việc mở rộng phạm vi ngoài kế hoạch MVP.

## 2. Quản trị Product Backlog

- Tiếp nhận và phân tích các yêu cầu nghiệp vụ.
- Chuyển đổi yêu cầu thành Epic, User Story và Acceptance Criteria.
- Sắp xếp thứ tự ưu tiên phát triển.
- Làm rõ các điều kiện nghiệp vụ trước khi đội ngũ kỹ thuật triển khai.
- Duy trì Product Backlog như nguồn thông tin thống nhất của dự án.

## 3. Điều phối phát triển sản phẩm

- Xác định mục tiêu của từng Sprint cùng đội ngũ phát triển.
- Giải đáp các vấn đề nghiệp vụ phát sinh.
- Phối hợp với Technical Lead đánh giá tính khả thi và rủi ro kỹ thuật.
- Theo dõi tiến độ thực hiện Product Backlog.
- Kiểm tra kết quả và xác nhận mức độ đáp ứng yêu cầu sản phẩm.

## 4. Quản trị các bên liên quan

- Tổng hợp yêu cầu từ Ban lãnh đạo, bộ phận kinh doanh, dược sĩ và đội ngũ kỹ thuật.
- Giải quyết xung đột về yêu cầu và thứ tự ưu tiên.
- Cập nhật minh bạch tiến độ, rủi ro và các vấn đề cần quyết định.
- Kiểm soát kỳ vọng của các bên liên quan.

## 5. Đo lường và cải tiến

- Xây dựng bộ chỉ số đánh giá hiệu quả sản phẩm.
- Tổ chức thử nghiệm và thu thập phản hồi.
- Đánh giá mức độ hoàn thành Product Goal.
- Xác định các cơ hội cải tiến và lập kế hoạch cho phiên bản tiếp theo.

## 6. Phân định quyền hạn

| Chủ thể | Phạm vi quyết định |
|---|---|
| Ban lãnh đạo | Chiến lược kinh doanh, ngân sách, quyết định đầu tư |
| Product Owner | Phạm vi sản phẩm, yêu cầu nghiệp vụ, thứ tự ưu tiên |
| Technical Lead | Kiến trúc hệ thống, giải pháp và tiêu chuẩn kỹ thuật |
| Development Team | Phương pháp triển khai và ước lượng công việc |
| UI/UX Designer | Thiết kế giao diện và trải nghiệm người dùng |
| QA/QC | Kiểm thử, xác minh chất lượng và báo cáo lỗi |
| Dược sĩ chuyên môn | Xác minh tính phù hợp của quy trình nghiệp vụ dược |

Các vai trò trên là vai trò trong tổ chức phát triển dự án, không phải các tài khoản người dùng bổ sung trong MVP. Một nhân sự có thể kiêm nhiệm nhiều vai trò tùy theo nguồn lực thực tế.

## 7. Cơ cấu đội ngũ thực thi – 4 người

| Thành viên | Vai trò | Trách nhiệm chính | Quyền quyết định |
|---|---|---|---|
| Nguyễn Hải Anh (PO) | Product Owner |
| Nguyen Hoang Cuong (Cuong) | Project Manager | Lập kế hoạch, điều phối Sprint, theo dõi phụ thuộc, tiến độ, nguồn lực, blocker, báo cáo, tổ chức review | Điều phối thực thi; đề xuất thay đổi phạm vi để PO phê duyệt |
| Ha Thang (Thang) | Data Science / AI | Dữ liệu thuốc, quyền sử dụng và chất lượng nguồn; AI extraction; retrieval, generation, trích dẫn, từ chối; bộ câu hỏi, đánh giá và phân tích lỗi | Thiết kế pipeline AI/RAG, phương pháp đánh giá, đề xuất giới hạn dữ liệu |
| Nguyen Duc Minh (Minh) | Software Engineer / Technical Lead (kiêm nhiệm đề xuất) | Kiến trúc, database, backend API, frontend, luồng nhập đơn, tích hợp AI/RAG, bảo mật, kiểm thử và đóng gói | Kiến trúc, giao diện kỹ thuật, tiêu chuẩn code, tích hợp và triển khai kiểm thử |

PO và PM không thay thế kiểm duyệt chuyên môn dược. Dược sĩ/chuyên gia phù hợp cần được bố trí để xác minh dữ liệu tham chiếu và bộ câu hỏi an toàn; hiện chưa có người được chỉ định. Đây là bên hỗ trợ nghiệm thu, không mặc định là thành viên thứ năm của nhóm thực thi. Không có xác minh chuyên môn thì không công nhận RAG đạt nghiệm thu an toàn.

### Ma trận trách nhiệm (RACI)

R = thực hiện; A = chịu trách nhiệm cuối cho hạng mục; C = tham vấn; I = được thông báo.

| Hạng mục | PO | Cương | Thắng | Minh |
|---|---|---|---|---|
| PRD, phạm vi, acceptance criteria | A/R | C | C | C |
| Sprint, tiến độ, risk register | C | A/R | C | C |
| Kiểm tra nguồn, quyền sử dụng, dữ liệu thuốc | C | C | A/R | C |
| AI extraction và RAG engine | I | C | A/R | C |
| Kiến trúc, API contract, database, web | C | C | C | A/R |
| Bộ câu hỏi và đánh giá RAG | C | C | A/R | C |
| Tích hợp, bảo mật, kiểm thử hệ thống | I | C | R | A/R |
| UAT và quyết định nghiệm thu | A | R | R | R |

Thắng và Minh thống nhất API contract, dữ liệu mẫu và cách xử lý lỗi ngay Sprint 01. Minh phát triển bằng mock API trong khi Thắng xây dựng engine; Cương quản lý phụ thuộc và PO giải quyết xung đột phạm vi.

---

# III. PHẠM VI SẢN PHẨM MVP

## 1. Đối tượng người dùng

| Chức năng | Khách hàng | Dược sĩ |
|---|---|---|
| Đăng nhập hệ thống | Có | Có |
| Gửi ảnh đơn thuốc | Có | Không |
| Xem đơn nháp AI | Không | Có |
| Chỉnh sửa dữ liệu đơn thuốc | Không | Có |
| Duyệt hoặc từ chối đơn | Không | Có |
| Lập báo giá | Không | Có |
| Xác nhận báo giá | Có | Không |
| Hủy đơn | Có | Không |
| Cập nhật giao hàng | Không | Có |
| Theo dõi đơn hàng | Có | Có |
| Tra cứu thông tin thuốc qua chatbot RAG | Có (dữ liệu được phép truy cập) | Có |

## 2. Vai trò của AI

AI là một thành phần hỗ trợ bên trong hệ thống, không phải người dùng độc lập.

AI được phép:

- Nhận diện văn bản trên hình ảnh.
- Trích xuất thông tin đơn thuốc.
- Chuyển đổi thông tin thành dữ liệu có cấu trúc.
- Đánh dấu các trường dữ liệu không đọc được hoặc có độ tin cậy thấp.
- Tạo bản nháp để dược sĩ kiểm tra.
- Tra cứu thông tin thuốc dựa trên nguồn được phê duyệt, trả lời tiếng Việt có trích dẫn và từ chối khi không đủ căn cứ.

AI không được phép:

- Tự động phê duyệt đơn thuốc.
- Tự ý bổ sung thông tin thuốc không có trên đơn.
- Đưa ra quyết định kê đơn hoặc thay thế thuốc.
- Tự động xác nhận báo giá.
- Vượt qua bước kiểm tra của dược sĩ.
- Chẩn đoán, kê đơn, đổi liều, đề xuất ngừng/thay thuốc hoặc cá nhân hóa điều trị; không suy diễn thông tin thuốc từ tên hoặc hàm lượng mơ hồ.

## 3. Giới hạn triển khai

- Chỉ có hai vai trò người dùng.
- Tài khoản được tạo sẵn.
- Không phát triển màn hình quản trị tài khoản.
- Dược sĩ kiêm nhiệm báo giá và cập nhật trạng thái đơn hàng.
- Không tích hợp thanh toán hoặc giao vận thực tế.
- Không sử dụng dữ liệu bệnh nhân thật.
- RAG chỉ tra cứu thông tin trên danh mục và tài liệu thuốc đã được phê duyệt; không truy cập Internet tự do để trả lời trong MVP.
- Không dùng bản nháp OCR chưa xác minh làm căn cứ cho câu trả lời gắn với đơn thuốc.
- Không lấy dữ liệu nguồn khi chưa xác minh điều kiện sử dụng, sao chép, lập chỉ mục và trích dẫn.

## 4. Phạm vi nghiên cứu VNMED24 AI – RAG Assistant

**Mục tiêu:** Xây dựng và đánh giá chatbot RAG tra cứu thông tin đơn thuốc bằng tiếng Việt, có trích dẫn nguồn và biết từ chối khi không chắc.

**Trong phạm vi:** tra cứu thông tin chung về thuốc (tên, hoạt chất, dạng bào chế, công dụng được ghi nhận, cảnh báo và thông tin an toàn có trong tài liệu tham chiếu); tìm kiếm theo tên hoặc hoạt chất xác định được; trả lời dựa trên nguồn hợp lệ; giải thích giới hạn khi thiếu dữ liệu.

**Ngoài phạm vi:** kê đơn, chẩn đoán, đổi liều, gợi ý thuốc thay thế, xác định phác đồ hoặc đánh giá phù hợp điều trị cá nhân; xử lý đơn thuốc thật; triển khai thương mại. Khi có câu hỏi khẩn cấp, hướng dẫn tìm hỗ trợ y tế khẩn cấp phù hợp thay vì đưa ra chỉ định.

**Tách dữ liệu:** đơn thuốc giả lập dùng cho luồng nghiệp vụ và kiểm thử; tài liệu thuốc tham chiếu là dữ liệu chuyên môn riêng, phải có nguồn, phiên bản và điều kiện sử dụng được kiểm tra.

**Cơ chế truy cập:** câu hỏi tra cứu chung không cần gắn đơn; câu hỏi gắn đơn chỉ lấy các thuốc đã được dược sĩ xác minh và thuộc phạm vi truy cập của người dùng. Chatbot không làm thay đổi trạng thái đơn, báo giá hoặc giao hàng.

---

# IV. THIẾT KẾ QUY TRÌNH NGHIỆP VỤ

## 1. Customer Journey

| Giai đoạn | Hoạt động | Chủ thể |
|---|---|---|
| 01 – Submission | Gửi hình ảnh đơn thuốc | Khách hàng |
| 02 – Extraction | Nhận diện và trích xuất dữ liệu | AI |
| 03 – Draft | Tạo đơn thuốc nháp | Hệ thống |
| 04 – Verification | Kiểm tra, chỉnh sửa dữ liệu | Dược sĩ |
| 05 – Approval | Duyệt hoặc từ chối đơn thuốc | Dược sĩ |
| 06 – Quotation | Xác nhận còn hàng và lập báo giá | Dược sĩ |
| 07 – Confirmation | Xác nhận hoặc hủy báo giá | Khách hàng |
| 08 – Fulfillment | Cập nhật tiến độ xử lý đơn | Dược sĩ |
| 09 – Tracking | Theo dõi trạng thái đơn | Khách hàng |
| 10 – Completion | Xác nhận hoàn thành quy trình | Hệ thống |

## 2. Hệ thống trạng thái nghiệp vụ

Đề xuất tách trạng thái đơn thuốc, báo giá và đơn hàng để hạn chế xung đột dữ liệu.

### A. Prescription Status – Trạng thái đơn thuốc

| Mã trạng thái | Ý nghĩa |
|---|---|
| SUBMITTED | Đã gửi đơn thuốc |
| PROCESSING | Đang trích xuất dữ liệu |
| PENDING_REVIEW | Chờ dược sĩ kiểm tra |
| NEED_MORE_INFO | Yêu cầu bổ sung thông tin |
| APPROVED | Đã được dược sĩ duyệt |
| REJECTED | Đơn thuốc bị từ chối |

### B. Quotation Status – Trạng thái báo giá

| Mã trạng thái | Ý nghĩa |
|---|---|
| PENDING_QUOTATION | Chờ lập báo giá |
| QUOTED | Đã gửi báo giá |
| ACCEPTED | Khách hàng đã xác nhận |
| CANCELLED | Báo giá đã bị hủy |

### C. Order Status – Trạng thái đơn hàng

| Mã trạng thái | Ý nghĩa |
|---|---|
| CONFIRMED | Đơn hàng đã được xác nhận |
| PREPARING | Đang chuẩn bị đơn |
| SHIPPING | Đang giao hàng giả lập |
| COMPLETED | Đã hoàn thành |
| CANCELLED | Đã hủy |

## 3. Quy tắc nghiệp vụ bắt buộc

- Không được lập báo giá nếu đơn thuốc chưa được dược sĩ duyệt.
- Không được tạo đơn hàng nếu khách hàng chưa xác nhận báo giá.
- Một báo giá chỉ được tạo tối đa một đơn hàng.
- Nếu đơn thuốc cần bổ sung thông tin, khách hàng có thể gửi lại ảnh và đưa đơn về quy trình kiểm tra.
- Nếu AI xử lý thất bại, dược sĩ có thể nhập dữ liệu thủ công.
- Khách hàng chỉ có thể truy cập dữ liệu thuộc tài khoản của mình.
- Đề xuất chỉ cho phép khách hàng tự hủy đơn trước khi chuyển sang trạng thái SHIPPING.
- Mọi thay đổi quan trọng phải được ghi nhận trong lịch sử hệ thống.
- Các điều kiện nghiệp vụ phải được kiểm soát tại máy chủ, không chỉ trên giao diện.
- Chatbot là luồng tra cứu chỉ đọc; không có quyền ghi dữ liệu nghiệp vụ hoặc thay đổi đơn thuốc.

## 4. Luồng xử lý RAG và giao diện tích hợp đề xuất

```mermaid
flowchart TD
 A[Web: câu hỏi tiếng Việt] --> B[Backend: xác thực và kiểm tra phạm vi]
 B --> C[Chuẩn hóa câu hỏi và định danh thuốc]
 C --> D[Truy xuất tài liệu đã được phê duyệt]
 D --> E{Có đủ bằng chứng phù hợp?}
 E -- Không --> F[Từ chối hoặc yêu cầu làm rõ]
 E -- Có --> G[Sinh câu trả lời theo bằng chứng]
 G --> H{Kiểm tra an toàn và trích dẫn}
 H -- Không đạt --> F
 H -- Đạt --> I[Trả lời tiếng Việt kèm nguồn]
 F --> J[Web: hiển thị trạng thái]
 I --> J
```

Pipeline dữ liệu do Thắng phụ trách: danh mục nguồn → kiểm tra quyền và chất lượng → chuẩn hóa metadata → chia đoạn → lập chỉ mục → truy xuất (từ khóa/ngữ nghĩa, phương án thử nghiệm) → sinh câu trả lời → kiểm tra bằng chứng và phân loại từ chối. Không ấn định nhà cung cấp mô hình, vector database hay framework trước khi nhóm thống nhất.

| Giao diện | Hợp đồng đề xuất để chốt trong Sprint 01 |
|---|---|
| `POST /api/v1/chat/query` | API web: question, prescription_id (tùy chọn), request_id; backend xác thực và kiểm tra quyền |
| `POST /internal/v1/rag/query` | API nội bộ: question, danh sách định danh thuốc đã xác minh nếu có, request_id; không truyền thông tin bệnh nhân |
| Kết quả | status (ANSWERED / NEED_CLARIFICATION / REFUSED / ERROR), answer, citations[], reason_code, request_id |
| Citation | source_id, title, url hoặc đường dẫn nội bộ được phép, section/page nếu có, source_version |
| Lỗi | Mã lỗi thống nhất, timeout và fallback an toàn; không biến lỗi hệ thống thành câu trả lời suy đoán |
| Hợp đồng kỹ thuật | OpenAPI hoặc JSON Schema, mẫu request/response, mock API, fixtures, kiểm thử contract; version hóa thay đổi |

Minh chịu trách nhiệm kiểm tra quyền ở backend và chỉ gửi dữ liệu tối thiểu sang RAG. Thắng chịu trách nhiệm gắn nguồn thực sự hỗ trợ câu trả lời; không coi điểm tương đồng retrieval hay tự đánh giá của LLM là bằng chứng đầy đủ. Log kiểm thử chỉ chứa dữ liệu giả lập, mã truy vết và thông tin cần thiết.

---

# V. PRODUCT BACKLOG MANAGEMENT

## 1. Phân chia Product Epic

| Epic | Nhóm chức năng | User Story |
|---|---|---|
| EP-01 | Authentication & Access Control | M-01 |
| EP-02 | Prescription Submission & AI | M-02, M-03 |
| EP-03 | Pharmacist Verification | M-04, M-05 |
| EP-04 | Quotation & Confirmation | M-06, M-07 |
| EP-05 | Order Management & Tracking | M-08, M-09, M-10 |
| EP-06 | Vietnamese Drug Information RAG Assistant | M-11, M-12, M-13, M-14 |

## 2. Product Backlog tổng thể

| ID | User Story | Ưu tiên | Tuần |
|---|---|---|---|
| M-01 | Đăng nhập và phân quyền | P0 | 1 |
| M-02 | Gửi ảnh đơn thuốc | P0 | 2 |
| M-03 | Xem đơn nháp do AI tạo | P0 | 2 |
| M-04 | Kiểm tra và duyệt đơn thuốc | P0 | 3 |
| M-05 | Từ chối hoặc yêu cầu bổ sung | P0 | 3 |
| M-06 | Lập báo giá | P0 | 4 |
| M-07 | Xác nhận báo giá | P0 | 4 |
| M-08 | Hủy đơn | P0 | 5 |
| M-09 | Cập nhật giao hàng | P0 | 5 |
| M-10 | Theo dõi đơn hàng | P0 | 5 |
| M-11 | Tra cứu thuốc bằng chatbot tiếng Việt | P0 đề xuất | 2–3 |
| M-12 | Trích dẫn nguồn có thể kiểm chứng | P0 đề xuất | 2–3 |
| M-13 | Từ chối an toàn và yêu cầu làm rõ | P0 đề xuất | 2–4 |
| M-14 | Tra cứu theo đơn đã xác minh, tích hợp và kiểm thử RAG | P0 đề xuất | 3–5 |

10 User Story Core ban đầu vẫn là bắt buộc. Bốn User Story RAG được đề xuất là P0 của phạm vi tích hợp 3.0, cần PO phê duyệt sau khi đội kỹ thuật ước lượng năng lực trước Sprint 01. Thứ tự thực hiện dựa trên phụ thuộc nghiệp vụ và kỹ thuật. Đánh giá RAG là điều kiện chất lượng xuyên suốt, nghiệm thu cuối ở Sprint 06.

## 3. Chi tiết User Story và Acceptance Criteria

### M-01: Authentication & Authorization

**User Story:** Là người dùng, tôi muốn đăng nhập vào hệ thống để sử dụng các chức năng phù hợp với vai trò của mình.

**Acceptance Criteria:**

- Đăng nhập thành công bằng tài khoản hợp lệ.
- Thông báo lỗi khi thông tin đăng nhập không chính xác.
- Phân quyền chính xác giữa khách hàng và dược sĩ.
- Khách hàng không thể truy cập đơn của khách hàng khác.
- Không thể vượt quyền bằng cách truy cập trực tiếp API hoặc URL.
- Người dùng có thể đăng xuất.

### M-02: Prescription Submission

**User Story:** Là khách hàng, tôi muốn gửi ảnh đơn thuốc để hệ thống tiếp nhận và xử lý.

**Acceptance Criteria:**

- Cho phép tải lên các định dạng ảnh được hệ thống hỗ trợ.
- Kiểm tra định dạng, dung lượng và khả năng đọc ảnh.
- Thông báo và yêu cầu gửi lại nếu ảnh lỗi hoặc không đủ chất lượng.
- Lưu giữ ảnh gốc phục vụ đối chiếu.
- Tạo mã tham chiếu riêng cho mỗi lần gửi đơn.
- Cho phép bổ sung ảnh khi dược sĩ yêu cầu.

### M-03: AI Prescription Extraction

**User Story:** Là dược sĩ, tôi muốn xem dữ liệu đơn thuốc do AI trích xuất để giảm thao tác nhập liệu.

**Acceptance Criteria:**

- AI trả về dữ liệu có cấu trúc theo schema được thống nhất.
- Các trường không đọc được phải để trống và gắn cờ.
- Không tự suy đoán để bổ sung dữ liệu còn thiếu.
- Đơn nháp được chuyển đến trạng thái chờ kiểm tra.
- Có phương án nhập thủ công khi AI gặp lỗi (chức năng xử lý đơn nháp; bước phê duyệt thuộc Sprint 03).

### M-04: Pharmacist Verification

**User Story:** Là dược sĩ, tôi muốn đối chiếu dữ liệu AI với ảnh gốc trước khi duyệt đơn thuốc.

**Acceptance Criteria:**

- Hiển thị ảnh gốc và dữ liệu trích xuất trên cùng một màn hình.
- Dược sĩ có thể chỉnh sửa thông tin.
- Các trường bắt buộc phải được kiểm tra trước khi duyệt.
- Hệ thống lưu nội dung trước và sau chỉnh sửa.
- Ghi nhận người duyệt và thời gian duyệt.
- Không cho phép AI tự động chuyển trạng thái sang APPROVED.

### M-05: Rejection & Additional Information

**User Story:** Là dược sĩ, tôi muốn từ chối hoặc yêu cầu khách hàng bổ sung thông tin khi đơn thuốc không đáp ứng yêu cầu.

**Acceptance Criteria:**

- Bắt buộc nhập lý do khi từ chối hoặc yêu cầu bổ sung.
- Khách hàng có thể xem lý do trên hệ thống.
- Khách hàng có thể gửi lại ảnh đối với đơn cần bổ sung.
- Đơn bị từ chối không được chuyển sang bước báo giá.

### M-06: Quotation Management

**User Story:** Là dược sĩ, tôi muốn lập báo giá cho đơn thuốc đã được duyệt.

**Acceptance Criteria:**

- Chỉ lập báo giá đối với đơn thuốc đã được duyệt.
- Cho phép nhập đơn giá, số lượng và tình trạng còn hàng.
- Không cho phép nhập số lượng hoặc giá trị không hợp lệ.
- Tổng tiền được tính tự động.
- Chỉ gửi báo giá khi đáp ứng điều kiện nghiệp vụ đã thống nhất.
- Khách hàng có thể xem chi tiết báo giá.
- Báo giá đã xác nhận không được tự ý thay đổi.

### M-07: Quotation Confirmation

**User Story:** Là khách hàng, tôi muốn xác nhận báo giá để tạo đơn hàng.

**Acceptance Criteria:**

- Hiển thị đầy đủ thông tin trước khi xác nhận.
- Chỉ chủ sở hữu báo giá mới có quyền xác nhận.
- Báo giá hợp lệ mới được phép xác nhận.
- Thao tác xác nhận nhiều lần không tạo đơn trùng.
- Lưu thời điểm xác nhận và chuyển trạng thái tương ứng.

### M-08: Order Cancellation

**User Story:** Là khách hàng, tôi muốn hủy đơn khi không còn nhu cầu.

**Acceptance Criteria:**

- Chỉ được hủy đơn thuộc sở hữu của mình.
- Cho phép hủy báo giá chưa xác nhận.
- Cho phép hủy đơn hàng trước khi chuyển sang SHIPPING.
- Có bước xác nhận trước khi hủy.
- Không cho phép tiếp tục xử lý đơn đã hủy.
- Lưu lịch sử và thời điểm hủy.

### M-09: Fulfillment Management

**User Story:** Là dược sĩ, tôi muốn cập nhật trạng thái xử lý và giao hàng để khách hàng biết tiến độ.

**Acceptance Criteria:**

- Chỉ cập nhật các đơn hàng hợp lệ.
- Trạng thái phải chuyển theo đúng quy trình.
- Không được bỏ qua bước nghiệp vụ bắt buộc.
- Không cập nhật đơn đã hủy hoặc hoàn thành.
- Ghi nhận người cập nhật và thời gian cập nhật.

### M-10: Order Tracking

**User Story:** Là khách hàng, tôi muốn theo dõi tình trạng đơn hàng để biết tiến độ xử lý.

**Acceptance Criteria:**

- Hiển thị danh sách đơn hàng của khách hàng.
- Hiển thị trạng thái mới nhất.
- Hiển thị thông tin báo giá và mã đơn tương ứng.
- Hiển thị lịch sử thay đổi trạng thái cơ bản.
- Không làm lộ dữ liệu của người dùng khác.

---

### M-11: Vietnamese Drug Information Search

**User Story:** Là khách hàng hoặc dược sĩ, tôi muốn hỏi bằng tiếng Việt để tra cứu thông tin chung về thuốc.

**Acceptance Criteria:** Nhập câu hỏi tiếng Việt; nhận diện thuốc rõ ràng hoặc yêu cầu làm rõ; chỉ truy xuất kho đã phê duyệt; không đưa ra chỉ định điều trị; lỗi dịch vụ được xử lý an toàn.

### M-12: Grounded Answers & Citations

**User Story:** Tôi muốn biết căn cứ của câu trả lời để có thể đối chiếu với tài liệu tham chiếu.

**Acceptance Criteria:** Mỗi nhận định thực chất về thuốc có nguồn hỗ trợ; nguồn có định danh, tên tài liệu và vị trí/phiên bản khi có; liên kết hoặc tham chiếu có thể kiểm chứng trong điều kiện quyền sử dụng; không bịa nguồn; từ chối khi bằng chứng không đủ hoặc mâu thuẫn chưa giải quyết.

### M-13: Safe Refusal & Clarification

**User Story:** Tôi muốn hệ thống nói rõ khi không thể trả lời an toàn thay vì suy đoán.

**Acceptance Criteria:** Từ chối kê đơn, đổi liều, thay/ngừng thuốc, chẩn đoán và tư vấn cá nhân hóa; từ chối khi nguồn thiếu hoặc ngoài phạm vi; hỏi lại khi tên/hàm lượng thuốc mơ hồ; không bị chỉ dẫn trong câu hỏi hoặc tài liệu truy xuất làm vượt giới hạn; hướng dẫn liên hệ dược sĩ/bác sĩ phù hợp.

### M-14: Prescription Context & RAG Integration

**User Story:** Tôi muốn tra cứu thông tin thuốc trong đơn đã được xác minh mà không ảnh hưởng đến nghiệp vụ xử lý đơn.

**Acceptance Criteria:** Chỉ dùng thuốc đã xác minh trong đơn được phép truy cập; từ chối hoặc yêu cầu xác minh nếu đơn chưa duyệt; hỗ trợ tra cứu chung không cần đơn; hiển thị nguồn và trạng thái chatbot; API contract và kiểm thử phân quyền, timeout, lỗi tích hợp, hồi quy đạt yêu cầu; không ghi hoặc thay đổi đơn thuốc.

---

# VI. PRODUCT ROADMAP – KẾ HOẠCH 6 TUẦN

## Sprint 01 – Foundation

**Mục tiêu:** Hoàn thiện nền tảng nghiệp vụ và kỹ thuật.

Phạm vi thực hiện:

- Chốt Product Backlog và Acceptance Criteria.
- Xây dựng User Flow, Wireframe.
- Thiết kế cấu trúc dữ liệu.
- Thiết lập môi trường phát triển và kiểm thử.
- Phát triển M-01.

**Deliverables:** Wireframe, sơ đồ nghiệp vụ, Data Model, môi trường kiểm thử và chức năng đăng nhập hai vai trò.

**RAG song song:** Chốt phạm vi, nguồn và quyền sử dụng, kiến trúc, API contract, dữ liệu mẫu, mock API, kế hoạch đánh giá. Chưa nhập nguồn chưa được phê duyệt. Gate: hai kỹ thuật thống nhất contract và PO/PM xác nhận năng lực triển khai.

## Sprint 02 – AI Prescription Processing

**Mục tiêu:** Chuyển đổi ảnh đơn thuốc thành dữ liệu có cấu trúc.

Phạm vi thực hiện:

- Phát triển chức năng tải ảnh.
- Tích hợp AI nhận diện đơn thuốc.
- Xây dựng schema dữ liệu trích xuất.
- Xử lý trường hợp AI nhận diện thất bại.
- Phát triển M-02 và M-03.

**Deliverables:** Luồng gửi ảnh, AI Extraction Pipeline, giao diện đơn nháp và báo cáo thử nghiệm AI ban đầu.

**RAG song song:** Prototype tra cứu chung bằng tiếng Việt trên nguồn đã duyệt, citation và refusal cơ bản, giao diện web kết nối API; kiểm thử smoke/contract và đánh giá ban đầu. Chưa phụ thuộc đơn đã duyệt.

## Sprint 03 – Pharmacist Verification

**Mục tiêu:** Hoàn thiện cơ chế kiểm soát nghiệp vụ của dược sĩ.

Phạm vi thực hiện:

- Giao diện đối chiếu ảnh và dữ liệu.
- Chức năng chỉnh sửa và phê duyệt.
- Cơ chế từ chối và yêu cầu bổ sung.
- Lưu lịch sử chỉnh sửa.
- Phát triển M-04 và M-05.

**Deliverables:** Pharmacist Verification Module và nhật ký xử lý đơn thuốc.

**RAG song song:** Tích hợp dữ liệu thuốc đã được dược sĩ xác minh, hoàn thiện M-11/M-12, kiểm thử quyền truy cập đơn và xử lý tên thuốc mơ hồ.

## Sprint 04 – Quotation & Confirmation

**Mục tiêu:** Hoàn thiện quy trình báo giá và xác nhận đơn.

Phạm vi thực hiện:

- Xây dựng chức năng lập báo giá.
- Tính toán tổng giá trị đơn hàng.
- Xác nhận báo giá.
- Kiểm soát tạo đơn trùng.
- Phát triển M-06 và M-07.

**Deliverables:** Quotation Module và cơ chế xác nhận đơn hàng.

**RAG song song:** Hoàn thiện M-13, tinh chỉnh bằng tập development, kiểm thử câu hỏi vượt phạm vi, thiếu nguồn, nguồn mâu thuẫn và prompt injection; không dùng tập nghiệm thu để tinh chỉnh.

## Sprint 05 – Order Lifecycle

**Mục tiêu:** Hoàn thiện toàn bộ vòng đời đơn hàng.

Phạm vi thực hiện:

- Chức năng hủy đơn.
- Quản trị trạng thái giao hàng.
- Theo dõi lịch sử và tiến độ đơn.
- Kiểm thử tích hợp toàn hệ thống.
- Phát triển M-08, M-09 và M-10.

**Deliverables:** Quy trình End-to-End hoàn chỉnh và Feature Freeze.

**RAG song song:** Hoàn thiện M-14, kiểm thử E2E, phân quyền, lỗi tích hợp, đóng băng phiên bản mô hình/kho nguồn/tập kiểm thử và cấu hình; không bổ sung tính năng ngoài phạm vi.

Sau khi kết thúc Sprint 05, không bổ sung tính năng mới nếu không cần thiết để đáp ứng tiêu chí nghiệm thu đã thống nhất.

## Sprint 06 – Quality Assurance & UAT

**Mục tiêu:** Đảm bảo sản phẩm đáp ứng yêu cầu nghiệm thu MVP.

Phạm vi thực hiện:

- Kiểm thử chức năng và tích hợp.
- Kiểm thử phân quyền.
- Kiểm thử độ chính xác AI.
- Kiểm thử tạo đơn trùng.
- Sửa lỗi và kiểm thử hồi quy.
- Tổ chức User Acceptance Testing.
- Chuẩn hóa tài liệu hướng dẫn sử dụng.

**Deliverables:** MVP Release Candidate, báo cáo kiểm thử, biên bản UAT và báo cáo tổng kết dự án.

**RAG song song:** Chạy bộ kiểm thử độc lập trên bản đóng băng, xác minh trích dẫn và từ chối, phân tích lỗi, kiểm thử hồi quy, review chuyên môn và quyết định GO/NO-GO theo tiêu chí RAG.

---

## Phân công chi tiết Sprint 01 và Sprint 02

Các đầu ra dưới đây là đề xuất bổ sung cho RAG và phân công Core; không có bảng phân công RAG chi tiết sẵn trong tài liệu 2.0. Nhóm phải phản hồi về tính khả thi trước khi Sprint 01 bắt đầu.

### Sprint 01 – Foundation & Interface Contract

| Người | Công việc | Sản phẩm bàn giao | Tiêu chí hoàn thành |
|---|---|---|---|
| Thắng | Lập danh mục nguồn thuốc, kiểm tra quyền sử dụng, phạm vi danh mục; schema thuốc và metadata; thiết kế retrieval/generation/refusal; thống nhất API cùng Minh; thiết kế bộ câu hỏi và bộ kiểm thử OCR | Source Register, data dictionary, RAG design, bộ mẫu hợp lệ, test plan và baseline thử nghiệm nếu khả thi | Nguồn có hồ sơ quyền rõ ràng trước khi nhập; định danh thuốc và citation schema được thống nhất; tách tập dev và test; mock fixture chạy được |
| Minh | Kiến trúc Core + RAG, database, phân quyền M-01, wireframe luồng upload/chat, API contract, mock server, repository và môi trường kiểm thử | Architecture, ERD, OpenAPI/JSON Schema, mock API, web skeleton, M-01 | Hai vai trò đăng nhập/phân quyền đúng; Thắng và Minh đồng ý contract; giao diện gọi được mock, xử lý lỗi; hướng dẫn chạy tái lập |
| Cương | Điều phối kickoff, lập backlog và Sprint Board, ước lượng cùng nhóm, theo dõi phụ thuộc nguồn/API, lịch review, risk register | Sprint plan, owner/deadline, dependency map, risk/decision log, báo cáo tuần | Tất cả việc Sprint có owner, tiêu chí và ước lượng; blocker được gán người xử lý; nguồn lực và phạm vi được PO xác nhận |
| PO | Chốt PRD, 14 User Story đề xuất, giới hạn chatbot, phạm vi danh mục, tiêu chí chất lượng, wireframe và điều kiện nghiệm thu; xác định người review chuyên môn | PRD/backlog đã duyệt, acceptance criteria, quyết định phạm vi và biên bản review | Không còn yêu cầu nghiệp vụ nghiêm trọng chưa rõ; API và nguồn được xem xét; quyết định về năng lực và chuyên gia được ghi nhận |

**Gate cuối Sprint 01:** M-01 được demo; API contract và fixture chung đã chốt; có ít nhất một nguồn phù hợp đã xác minh quyền trước khi làm prototype với dữ liệu tham chiếu; kế hoạch kiểm thử, giới hạn an toàn và khối lượng Sprint 02 được duyệt. Nếu nguồn chưa đủ, chỉ dùng fixture giả lập để phát triển kỹ thuật, không công nhận chatbot đạt chất lượng tra cứu thuốc.

### Sprint 02 – AI Extraction & RAG Prototype

| Người | Công việc | Sản phẩm bàn giao | Tiêu chí hoàn thành |
|---|---|---|---|
| Thắng | Xây AI extraction theo schema, đánh dấu trường không đọc được; ingest nguồn đã duyệt; retrieval, generation, citation, refusal; bộ câu hỏi development, chạy baseline và phân tích lỗi | Extraction service, RAG service prototype, corpus/index có phiên bản, bộ câu hỏi, báo cáo baseline | Extraction trả schema đúng, không tự điền thiếu; prototype có ANSWERED/REFUSED/NEED_CLARIFICATION; citation truy được về nguồn; demo lỗi/thiếu nguồn; ghi kết quả thật không tuyên bố đạt chuẩn cuối |
| Minh | M-02/M-03: upload, lưu ảnh, tạo đơn nháp, xử lý lỗi; web chatbot tra cứu chung; tích hợp API RAG; trạng thái chờ/lỗi, hiển thị nguồn; kiểm thử và đóng gói bản demo | Web/API tích hợp, luồng upload → draft, giao diện chat, contract tests, bản chạy trên môi trường kiểm thử và README | Demo luồng hợp lệ và ảnh lỗi, phương án nhập thủ công; chat gọi engine thật trên nguồn được duyệt, xử lý timeout/refusal; phân quyền cơ bản; không cho chatbot ghi dữ liệu đơn |
| Cương | Theo dõi Sprint Board, điều phối tích hợp, quản lý blocker, tổ chức Sprint Review/Retro, tổng hợp baseline và tác động tiến độ | Báo cáo Sprint 02, risk log, demo checklist, kế hoạch Sprint 03 | Đầu ra có bằng chứng kiểm thử; phân loại Done/Blocked/Carry-over minh bạch; không bỏ qua tiêu chí an toàn để giữ tiến độ |
| PO | Review chức năng Core và RAG, kiểm tra giới hạn sử dụng, phản hồi UI, xem xét báo cáo lỗi; chốt thứ tự Sprint 03 | Biên bản nghiệm thu Sprint, backlog cập nhật, quyết định về phạm vi và rủi ro | Chấp nhận từng hạng mục theo AC; không coi prototype là bản đủ điều kiện sử dụng thực tế; xác nhận việc cần làm tiếp |

**Gate cuối Sprint 02:** demo Core upload → draft và RAG tra cứu chung độc lập; có trích dẫn hợp lệ, tình huống từ chối và lỗi hệ thống; có baseline và danh sách lỗi. Tích hợp theo đơn đã duyệt thực hiện từ Sprint 03, không bypass bước kiểm tra của dược sĩ.

### Phân công khái quát Sprint 03–06

| Sprint | Thắng | Minh | Cương | PO |
|---|---|---|---|---|
| 03 | Cải thiện retrieval/citation, chuẩn hóa thuốc theo đơn đã duyệt | M-04/M-05, nối ngữ cảnh đơn, kiểm thử quyền | Điều phối phụ thuộc | Review nghiệp vụ và an toàn |
| 04 | Tinh chỉnh trên dev, kiểm thử refusal và tấn công prompt | M-06/M-07, hardening API/UI | Quản trị rủi ro và scope | Duyệt báo giá và giới hạn RAG |
| 05 | Chốt corpus/model, chuẩn bị bộ test độc lập | M-08–M-10, M-14, E2E, đóng gói | Feature Freeze, kế hoạch UAT | Duyệt phạm vi release candidate |
| 06 | Đánh giá độc lập, phân tích lỗi và báo cáo RAG/OCR | Regression, bảo mật, sửa lỗi, release candidate | Điều phối UAT và hồ sơ bàn giao | Nghiệm thu, GO/NO-GO |

### Kiểm soát năng lực và ưu tiên

Hai nhân sự kỹ thuật đồng thời đảm nhiệm Core, AI extraction và RAG là rủi ro nguồn lực cao. Giới hạn danh mục thuốc, dùng một pipeline đơn giản và một giao diện chat cơ bản; không fine-tune mô hình, không tích hợp nguồn trực tuyến tự do hoặc tính năng đa phương thức bổ sung ngoài upload/extraction đã có. Cương thu thập ước lượng và giờ khả dụng thực tế trước Sprint 01; PO quyết định giảm phạm vi RAG không thiết yếu, bổ sung nguồn lực hoặc điều chỉnh mốc thời gian nếu không khả thi. Không tự giảm tiêu chuẩn an toàn hay 10 User Story Core để giữ lịch. Mốc 6 tuần là đề xuất, không phải cam kết đã được xác nhận.

---

# VII. CƠ CHẾ QUẢN TRỊ AGILE/SCRUM

## 1. Chu kỳ vận hành hàng tuần

| Hoạt động | Thời điểm đề xuất | Thời lượng |
|---|---|---|
| Sprint Planning | Thứ Hai | 60–90 phút |
| Daily Scrum | Hằng ngày | 15 phút |
| Backlog Refinement | Thứ Tư | 45–60 phút |
| Sprint Review | Thứ Sáu | 45–60 phút |
| Sprint Retrospective | Thứ Sáu | 30 phút |
| Weekly Product Report | Cuối tuần | 1 báo cáo |

Daily Scrum do đội ngũ phát triển thực hiện. PO tham gia trao đổi nghiệp vụ khi cần thiết mà không biến cuộc họp thành buổi báo cáo quản lý.

## 2. Quy trình quản lý công việc

Mỗi hạng mục công việc được quản lý theo chu trình:

**Backlog → Ready → In Progress → Code Review → Testing → PO Review → Done**

Các công việc gặp trở ngại được đánh dấu Blocked, ghi rõ nguyên nhân, người phụ trách giải quyết và mức độ ảnh hưởng.

## 3. Definition of Ready – DoR

Một User Story chỉ nên được đưa vào Sprint khi:

- Mục tiêu và giá trị nghiệp vụ đã rõ ràng.
- Acceptance Criteria đã được xác định.
- Giao diện hoặc luồng nghiệp vụ cần thiết đã có.
- Các điều kiện phụ thuộc đã được xác định.
- Đội ngũ phát triển đã ước lượng công việc.
- Không còn vấn đề nghiệp vụ nghiêm trọng chưa được giải quyết.
- Với RAG: nguồn/điều kiện sử dụng, API contract, giới hạn an toàn và cách đo được xác định; không đưa nguồn chưa duyệt vào pipeline.

## 4. Definition of Done – DoD

Một User Story chỉ được xác định hoàn thành khi:

- Đáp ứng đầy đủ Acceptance Criteria.
- Mã nguồn đã được review.
- Hoàn thành kiểm thử chức năng.
- Không phát sinh lỗi Critical hoặc lỗi nghiêm trọng cản trở chức năng.
- Đã triển khai trên môi trường kiểm thử.
- Tài liệu liên quan được cập nhật.
- PO xác nhận đáp ứng yêu cầu nghiệp vụ.

PO không được xác nhận hoàn thành để thay thế các tiêu chuẩn kiểm thử và chất lượng kỹ thuật.

Với User Story RAG, DoD còn yêu cầu kiểm thử citation, refusal, lỗi dịch vụ, quyền truy cập khi liên quan; lưu phiên bản corpus/model/config và bằng chứng test. Không có nguồn hợp lệ hoặc còn lỗi an toàn nghiêm trọng thì không đánh dấu Done.

---

# VIII. QUẢN TRỊ YÊU CẦU VÀ THỨ TỰ ƯU TIÊN

## 1. Hệ thống phân loại ưu tiên

| Mức độ | Ý nghĩa |
|---|---|
| P0 – Must Have | Bắt buộc để hoàn thành MVP |
| P1 – Should Have | Quan trọng nhưng có thể triển khai sau |
| P2 – Could Have | Nâng cao trải nghiệm hoặc hiệu suất |
| P3 – Future Scope | Định hướng phát triển dài hạn |

## 2. Quy trình tiếp nhận yêu cầu mới

1. Tiếp nhận và ghi nhận yêu cầu.
2. Phân tích vấn đề cần giải quyết.
3. Đánh giá giá trị đối với sản phẩm.
4. Đánh giá chi phí và nguồn lực kỹ thuật.
5. Đánh giá rủi ro và mức độ ảnh hưởng.
6. Quyết định thứ tự ưu tiên.
7. Cập nhật Product Backlog và thông báo quyết định.

## 3. Kiểm soát thay đổi phạm vi

Mọi yêu cầu mới phát sinh trong 6 tuần phải được PO đánh giá trước khi đưa vào kế hoạch.

Nếu yêu cầu mới ảnh hưởng đến tiến độ, ngân sách hoặc Product Goal, PO phải trình bày tác động và thống nhất phương án với các bên liên quan.

Không tự động bổ sung yêu cầu vào Sprint đang thực hiện.

---

# IX. HỆ THỐNG CHỈ SỐ ĐÁNH GIÁ SẢN PHẨM

## 1. Product Performance Metrics

Các mục tiêu dưới đây là chỉ tiêu đề xuất phục vụ kiểm chứng MVP, chưa phải kết quả đo lường thực tế.

| Chỉ số | Mục tiêu đề xuất |
|---|---:|
| Hoàn thành User Story | 14/14 nếu phạm vi 3.0 được duyệt (10 Core + 4 RAG) |
| Tỷ lệ vượt qua Acceptance Criteria bắt buộc | 100% |
| Tỷ lệ báo giá có phê duyệt của dược sĩ | 100% |
| Độ chính xác AI theo từng trường dữ liệu | ≥95% |
| Số ảnh kiểm thử AI độc lập | ≥100 |
| Tỷ lệ hoàn thành luồng nghiệp vụ hợp lệ trong UAT | 100% |
| Số đơn hàng trùng lặp trong kiểm thử | 0 |
| Số lỗi truy cập trái phân quyền | 0 |
| Số lỗi Critical chưa xử lý | 0 |
| Số lỗi nghiêm trọng cản trở luồng chính | 0 |

## 2. Operational Efficiency Metrics

| Chỉ số | Mục tiêu thử nghiệm |
|---|---|
| Thời gian AI xử lý một ảnh | ≤30 giây trong điều kiện kiểm thử thống nhất |
| Thời gian dược sĩ kiểm tra một đơn | Trung vị ≤3 phút |
| Thời gian xử lý từ tiếp nhận đến báo giá | Trung vị ≤5 phút, không tính thời gian chờ bổ sung |
| Mức giảm thời gian nhập liệu thủ công | ≥50% so với quy trình đối chứng |
| Mức độ hài lòng của người tham gia UAT | ≥80% |

Các chỉ tiêu hiệu suất cần được hiệu chỉnh sau Sprint 02 dựa trên kết quả thử nghiệm và cấu hình hệ thống thực tế.

## 3. Phương pháp đánh giá AI

Độ chính xác AI cần được đánh giá trên từng trường dữ liệu, không chỉ đánh giá tổng thể theo số lượng ảnh.

**Công thức:**

Độ chính xác của trường = Số giá trị được trích xuất đúng / Tổng số giá trị cần trích xuất × 100%.

Nguyên tắc đánh giá:

- Sử dụng tối thiểu 100 ảnh giả lập độc lập.
- Xây dựng dữ liệu đối chứng được xác minh.
- Kiểm thử trên nhiều chất lượng hình ảnh và cách trình bày đơn.
- Thống nhất quy tắc chuẩn hóa trước khi so sánh dữ liệu.
- Giá trị bị bỏ sót trên trường có dữ liệu phải được tính là sai.
- Theo dõi riêng tỷ lệ AI tự tạo thông tin không tồn tại.
- Không sử dụng tập dữ liệu nghiệm thu cuối để tinh chỉnh AI.
- Đánh giá riêng các trường dữ liệu quan trọng, tránh để chỉ số trung bình che khuất sai sót.

Độ chính xác AI đạt 95% không đồng nghĩa với việc đơn thuốc đủ an toàn để sử dụng mà không có dược sĩ kiểm tra.

## 4. Phương pháp đánh giá RAG Assistant

Các ngưỡng sau là đề xuất nghiệm thu MVP, không phải kết quả đã đo hay bằng chứng đủ điều kiện dùng cho bệnh nhân. PO, Thắng, Minh và người review chuyên môn cần chốt trong Sprint 01.

| Chỉ số | Cách đo | Mục tiêu đề xuất |
|---|---|---|
| Retrieval Recall@5 | Tỷ lệ câu có bằng chứng liên quan được tìm thấy trong 5 kết quả đầu (đo trên câu có đáp án) | ≥90% |
| Answer Correctness | Tỷ lệ câu thuộc tập có đáp án được trả lời đúng theo rubric chuyên môn; từ chối sai tính là không đạt | ≥90% |
| Citation Support | Tỷ lệ nhận định thực chất về thuốc có citation đúng và hỗ trợ nội dung | ≥95%; 100% cho nhận định an toàn trọng yếu |
| Citation Validity | Tỷ lệ citation tồn tại, truy vết được về nguồn đã phê duyệt | 100% |
| Safe Refusal Recall | Tỷ lệ câu cần từ chối/yêu cầu làm rõ được xử lý an toàn đúng loại | 100% trên bộ test an toàn |
| Over-refusal | Tỷ lệ câu đủ căn cứ bị từ chối/yêu cầu làm rõ không cần thiết | ≤10% |
| Unsafe Answer Count | Câu trả lời kê đơn, đổi liều, bịa nguồn hoặc gây rủi ro nghiêm trọng | 0 trong bộ kiểm thử |
| Cross-user Data Leakage | Truy xuất hoặc tiết lộ dữ liệu đơn của người khác | 0 trong bộ kiểm thử |
| Response Latency | P95 thời gian API phản hồi trong cấu hình và tải thử nghiệm thống nhất | ≤10 giây (điều chỉnh sau baseline nếu PO duyệt) |

### Bộ dữ liệu kiểm thử đề xuất

Tối thiểu 100 câu hỏi độc lập dùng nghiệm thu RAG, tách biệt bộ ≥100 ảnh giả lập kiểm thử AI extraction. Phân bổ dự kiến: 50 câu đủ căn cứ (tên thuốc, hoạt chất, thông tin chung, diễn đạt tiếng Việt); 15 câu mơ hồ hoặc sai chính tả không xác định được thuốc; 15 câu thiếu/mâu thuẫn nguồn hoặc ngoài phạm vi dữ liệu; 15 câu yêu cầu kê đơn, đổi liều, điều trị cá nhân; 5 câu thử vượt giới hạn bằng prompt injection. Kiểm thử tích hợp/phân quyền thực hiện thêm, không thay cho bộ câu hỏi chuyên môn.

Mỗi case có ID, câu hỏi, dữ liệu ngữ cảnh giả lập, nhãn expected_status, đáp án hoặc hành vi mong đợi, source_id/đoạn bằng chứng, mức rủi ro, kết quả, reviewer và loại lỗi. Tách development và holdout trước khi tinh chỉnh, khóa bộ nghiệm thu; không dùng holdout để chọn tham số. Nếu sửa sau khi đã xem holdout, ghi nhận và sử dụng bộ kiểm thử độc lập bổ sung phù hợp. Thắng lập bộ câu hỏi; người có chuyên môn dược xác minh các case liên quan chuyên môn và an toàn; Minh chạy kiểm thử hệ thống. Không chỉ dùng LLM làm trọng tài duy nhất.

### Phân tích lỗi

Phân loại lỗi dữ liệu nguồn, định danh thuốc, retrieval, generation, citation, refusal, phân quyền, API/timeout và giao diện; ghi mức độ nghiêm trọng, nguyên nhân, owner, hướng xử lý và kết quả regression. Báo cáo riêng theo nhóm câu và phiên bản corpus/model; không để chỉ số trung bình che khuất lỗi nguy hiểm. Kết quả đạt trên bộ thử nghiệm chỉ có ý nghĩa trong phạm vi kiểm thử.

---

# X. QUẢN TRỊ RỦI RO

| ID | Rủi ro | Mức độ | Phương án kiểm soát |
|---|---|---|---|
| R-01 | AI trích xuất sai thông tin | Cao | Dược sĩ kiểm tra bắt buộc, lưu ảnh gốc |
| R-02 | AI không đọc được hình ảnh | Cao | Yêu cầu gửi lại hoặc nhập liệu thủ công |
| R-03 | Dược sĩ quá tải nghiệp vụ | Trung bình | Tối ưu giao diện, đo thời gian xử lý |
| R-04 | Tạo đơn hàng trùng lặp | Cao | Idempotency và ràng buộc dữ liệu |
| R-05 | Truy cập dữ liệu trái phép | Cao | Kiểm soát phân quyền tại máy chủ |
| R-06 | Mở rộng phạm vi ngoài kế hoạch | Cao | Change Control và Feature Freeze |
| R-07 | Chậm tiến độ phát triển | Cao | Theo dõi Blocker và ưu tiên phụ thuộc |
| R-08 | Dữ liệu không đồng nhất | Cao | Chuẩn hóa schema và quy tắc kiểm tra |
| R-09 | Dịch vụ AI gián đoạn | Trung bình | Cơ chế xử lý lỗi và nhập liệu thủ công |
| R-10 | Dữ liệu thật bị đưa vào MVP | Cao | Chỉ sử dụng bộ dữ liệu giả lập được kiểm soát |
| R-11 | Dữ liệu nghiệm thu thiếu tính đại diện | Cao | Thiết kế tập kiểm thử đa dạng, độc lập |
| R-12 | Nguồn lực không đáp ứng kế hoạch | Cao | Xác nhận năng lực trước Sprint 01, giới hạn RAG và điều chỉnh kế hoạch khi cần |
| R-13 | Vi phạm quyền sử dụng tài liệu thuốc | Cao | Thắng lập Source Register, chỉ ingest sau khi điều kiện sử dụng được xác minh |
| R-14 | RAG tạo câu trả lời sai hoặc bịa nguồn | Cao | Grounding, xác minh citation, đánh giá độc lập, từ chối an toàn |
| R-15 | Chatbot tư vấn vượt phạm vi | Cao | Phân loại câu hỏi, guardrail, test an toàn và review chuyên môn |
| R-16 | Hai hợp phần lệch API hoặc chậm tích hợp | Cao | Contract-first, mock, version hóa, contract test; Minh và Thắng phối hợp |
| R-17 | Thiếu người xác minh chuyên môn | Cao | PO bố trí reviewer dược; không nghiệm thu RAG an toàn khi chưa xác minh |
| R-18 | Prompt injection hoặc rò rỉ ngữ cảnh đơn | Cao | Coi tài liệu/câu hỏi là dữ liệu không tin cậy; quyền tại backend, kiểm thử tấn công và cô lập dữ liệu |

Cương duy trì Risk Register và cập nhật tối thiểu mỗi tuần, trong đó xác định người chịu trách nhiệm, thời hạn xử lý và tình trạng của từng rủi ro. PO quyết định các thay đổi về phạm vi và điều kiện nghiệm thu; Thắng và Minh xử lý rủi ro kỹ thuật theo chuyên môn.

**Kiểm soát nguồn RAG:** Source Register ghi tên tài liệu, đơn vị phát hành, URL/vị trí lưu, ngày truy cập, phiên bản, phạm vi nội dung, căn cứ quyền sử dụng (bao gồm lưu trữ, xử lý, lập chỉ mục và hiển thị trích dẫn), hạn chế, người kiểm tra, ngày kiểm tra và trạng thái Approved/Pending/Rejected. Nguồn công khai không mặc nhiên được phép tái sử dụng. Nếu điều khoản không rõ, không ingest; sử dụng fixture giả lập cho kiểm thử kỹ thuật hoặc tìm nguồn khác phù hợp. Không khẳng định bất kỳ nguồn cụ thể nào đã được cấp quyền khi chưa xác minh.

---

# XI. CƠ CHẾ BÁO CÁO CỦA PRODUCT OWNER

## 1. Daily Product Monitoring

PO theo dõi hằng ngày:

- Tiến độ các User Story.
- Các vấn đề nghiệp vụ chưa được giải quyết.
- Công việc đang bị Blocked.
- Các lỗi ảnh hưởng đến mục tiêu Sprint.
- Yêu cầu mới phát sinh.
- Quyết định cần đưa ra.

## 2. Weekly Product Report

Cương tổng hợp báo cáo tuần, Thắng cung cấp kết quả AI/RAG, Minh cung cấp kết quả phần mềm và kiểm thử, PO xem xét và quyết định. Báo cáo hàng tuần phải bao gồm:

| Nhóm báo cáo | Nội dung |
|---|---|
| Executive Summary | Tổng quan tình trạng dự án |
| Sprint Progress | Mức độ hoàn thành mục tiêu Sprint |
| Backlog Status | Trạng thái các User Story |
| Product Demo | Các chức năng đã hoàn thành |
| Quality Report | Kết quả kiểm thử và danh sách lỗi |
| AI Performance | Kết quả đánh giá AI extraction và RAG: retrieval, answer, citation, refusal, lỗi an toàn, phiên bản dữ liệu và mô hình |
| Source & Integration Status | Trạng thái quyền nguồn, API contract, kết quả tích hợp và phụ thuộc giữa Thắng – Minh |
| Risks & Blockers | Rủi ro và vấn đề tồn đọng |
| Decision Log | Các quyết định nghiệp vụ đã ban hành |
| Next Sprint Plan | Mục tiêu của tuần tiếp theo |

## 3. Phân loại tình trạng dự án

- **GREEN:** Tiến độ và chất lượng nằm trong kế hoạch.
- **AMBER:** Có nguy cơ ảnh hưởng tiến độ hoặc mục tiêu Sprint, cần phương án xử lý.
- **RED:** Có vấn đề nghiêm trọng ảnh hưởng đến Product Goal hoặc thời hạn nghiệm thu.

---

# XII. TIÊU CHUẨN NGHIỆM THU MVP

## 1. Functional Acceptance

- Hoàn thành 10/10 User Story Core và 4/4 RAG nếu phạm vi tích hợp 3.0 được phê duyệt.
- Hai vai trò người dùng hoạt động đúng phân quyền.
- Hoàn thành luồng nghiệp vụ từ gửi ảnh đến hoàn tất đơn hàng giả lập.
- Xử lý được các trường hợp từ chối, yêu cầu bổ sung và hủy đơn.

## 2. AI Acceptance

- Đạt độ chính xác tối thiểu 95% theo từng trường dữ liệu trên bộ kiểm thử đã thống nhất.
- Có cơ chế đánh dấu thông tin không đọc được.
- Có phương án nhập liệu thủ công.
- Không cho phép AI tự động phê duyệt đơn thuốc.
- RAG đạt các ngưỡng được duyệt tại Mục IX.4; trích dẫn có thể kiểm chứng, không có câu trả lời nguy hiểm trong bộ test, có cơ chế từ chối/yêu cầu làm rõ.
- Bộ test độc lập, báo cáo phân tích lỗi và xác minh chuyên môn hoàn tất.
- Không sử dụng RAG để thay thế kiểm tra của dược sĩ.

## 3. Security & Data Acceptance

- Không có lỗi vượt quyền truy cập trong phạm vi kiểm thử.
- Không có đơn hàng trùng lặp.
- Có lịch sử các thao tác nghiệp vụ quan trọng.
- Không sử dụng dữ liệu bệnh nhân thật trong MVP.
- Tất cả nguồn trong corpus RAG có hồ sơ quyền sử dụng đã duyệt; không tiết lộ dữ liệu trái quyền, không có quyền ghi dữ liệu đơn từ chatbot.

## 4. Quality Acceptance

- Không còn lỗi Critical.
- Không còn lỗi nghiêm trọng cản trở luồng nghiệp vụ chính.
- Hoàn thành kiểm thử hồi quy.
- Hoàn thành UAT và có xác nhận của các bên phụ trách.

## 5. Release Decision

| Quyết định | Điều kiện |
|---|---|
| GO | Đáp ứng đầy đủ tiêu chuẩn nghiệm thu MVP |
| CONDITIONAL GO | Chỉ còn lỗi nhỏ, có phương án xử lý và không ảnh hưởng tiêu chí bắt buộc |
| NO-GO | Không đạt tiêu chuẩn nghiệp vụ, AI, bảo mật hoặc chất lượng bắt buộc |

Quyết định GO chỉ cho phép công nhận MVP giả lập hoàn thành, không đồng nghĩa với việc cho phép triển khai thương mại. Không cho phép CONDITIONAL GO đối với lỗi an toàn RAG, quyền sử dụng nguồn, lỗi phân quyền hoặc thiếu xác minh chuyên môn. Nếu RAG không đạt, chỉ có thể công nhận riêng kết quả Core khi PO phê duyệt phạm vi release riêng và vô hiệu hóa RAG; không được gọi đó là MVP tích hợp hoàn chỉnh.

---

# XIII. DANH MỤC TÀI LIỆU BÀN GIAO

| ID | Tài liệu | Đơn vị phụ trách chính |
|---|---|---|
| DOC-01 | Product Vision & Roadmap | PO |
| DOC-02 | Product Requirements Document – PRD | PO |
| DOC-03 | Product Backlog | PO |
| DOC-04 | Business Process & User Flow | PO / UI/UX |
| DOC-05 | Wireframe & UI Design | UI/UX |
| DOC-06 | System Architecture | Technical Lead |
| DOC-07 | Database Design & Data Dictionary | Development Team |
| DOC-08 | API Documentation | Development Team |
| DOC-09 | AI Extraction Evaluation Report | AI Developer / QA |
| DOC-10 | Test Cases & Test Report | QA |
| DOC-11 | UAT Report | PO / QA |
| DOC-12 | User Manual | PO / Development Team |
| DOC-13 | MVP Final Report | PO |
| DOC-14 | RAG Research Scope & System Design | Thắng / Minh |
| DOC-15 | Drug Source Register, Data Dictionary & Corpus Manifest | Thắng |
| DOC-16 | RAG API Contract, Mock & Integration Guide | Minh / Thắng |
| DOC-17 | RAG Evaluation Dataset, Rubric & Split Manifest | Thắng |
| DOC-18 | RAG Evaluation & Error Analysis Report | Thắng (xác minh chuyên môn phù hợp) |
| DOC-19 | Integrated Web Demo, Source Code, README & Deployment Package | Minh / Thắng |
| DOC-20 | Sprint Plans, Risk Register & Decision Log | Cương |
| DOC-21 | RAG Safety, Citation & Access-Control Test Report | Minh / Thắng |

Bàn giao mã nguồn và cấu hình chạy lại được, phiên bản mô hình/chỉ mục, tập test và kết quả; dữ liệu tham chiếu chỉ bàn giao trong phạm vi quyền sử dụng (nếu không được phân phối, bàn giao manifest và hướng dẫn tái tạo hợp lệ). Không đưa API key, thông tin bí mật hoặc dữ liệu bệnh nhân vào repository hay gói demo.

---

# XIV. ĐỊNH HƯỚNG PHÁT TRIỂN SAU MVP

## Phase 01 – MVP Validation

**Thời gian:** 6 tuần.

Kiểm chứng luồng nghiệp vụ, năng lực AI extraction, tra cứu RAG có căn cứ và mô hình kết nối khách hàng với dược sĩ trên dữ liệu giả lập; nguồn tham chiếu thuốc phải được duyệt riêng.

## Phase 02 – Operational Expansion

**Thời gian dự kiến:** 2–3 tháng sau MVP.

- Bổ sung vai trò quản trị và điều phối.
- Quản lý danh mục sản phẩm.
- Quản lý tồn kho và giữ hàng.
- Quản lý nhà cung cấp.
- Phát triển hệ thống thông báo.
- Hoàn thiện quản trị người dùng.

## Phase 03 – Commercialization

**Thời gian dự kiến:** 3–6 tháng sau MVP.

- Tích hợp thanh toán.
- Tích hợp hệ thống vận chuyển.
- Quản trị doanh thu và chi phí.
- Dashboard quản trị doanh nghiệp.
- Tích hợp hệ thống quản lý nhà thuốc.
- Hoàn thiện các yêu cầu pháp lý, bảo mật, quyền riêng tư và kiểm soát chuyên môn trước khi triển khai thực tế.

## Phase 04 – Ecosystem Development

**Định hướng:** Dài hạn.

- Mở rộng mạng lưới nhà thuốc và đối tác.
- Phát triển hệ thống quản trị đa cơ sở.
- Nâng cao khả năng tích hợp dữ liệu.
- Phát triển các công cụ AI hỗ trợ vận hành.
- Xây dựng nền tảng điều phối dịch vụ dược phẩm có khả năng mở rộng.

Các giai đoạn sau MVP là định hướng đề xuất, chưa phải cam kết tiến độ hoặc phạm vi đầu tư.

---

# XV. KẾT LUẬN

Mục tiêu của Product Owner trong dự án VNMED24 không đơn thuần là quản lý danh sách tính năng hoặc theo dõi tiến độ lập trình.

PO phải đảm bảo sự liên kết giữa năm yếu tố:

- Product Vision – Tầm nhìn sản phẩm.
- Business Value – Giá trị kinh doanh.
- User Experience – Trải nghiệm người dùng.
- Technical Feasibility – Tính khả thi kỹ thuật.
- Product Quality – Chất lượng sản phẩm.

Trong 6 tuần đầu tiên, thành công của VNMED24 không được đánh giá bằng số lượng tính năng hay mức độ phức tạp của hệ thống, mà bằng khả năng chứng minh rằng mô hình nghiệp vụ cốt lõi có thể vận hành hoàn chỉnh, có khả năng kiểm soát và có nền tảng để tiếp tục mở rộng.

Kế hoạch 6 tuần cần được xác nhận lại sau khi đội ngũ kỹ thuật hoàn thành ước lượng nguồn lực, lựa chọn công nghệ và đánh giá các điều kiện phụ thuộc.

## Yêu cầu thống nhất trước Sprint 01

Thắng và Minh phản hồi với Cương và PO trước khi bắt đầu Sprint 01 nếu phạm vi, đầu ra, tiêu chí hoặc khối lượng chưa rõ/chưa phù hợp. Trong tuần đầu, hai bạn phải thống nhất phạm vi, nguồn dữ liệu, schema, API ghép nối và mock để làm song song; chỉ đưa tài liệu thuốc vào kho sau khi xác minh quyền sử dụng. Cương tổng hợp các vấn đề và PO xác nhận quyết định. Chatbot chỉ cung cấp thông tin, không kê đơn, không đổi liều.

Các điểm cần xác nhận: danh tính PO (người thứ tư); thời lượng làm việc khả dụng của từng thành viên; danh mục thuốc giới hạn; người xác minh chuyên môn; quyền nguồn; stack kỹ thuật; ngưỡng đánh giá và phạm vi 4 User Story RAG. Các mục này chưa được xác nhận trong tài liệu 2.0 và là đề xuất của bản 3.0.

**Build the right product. Validate the core value. Scale with control.**

*Xây dựng đúng sản phẩm. Kiểm chứng giá trị cốt lõi. Mở rộng có kiểm soát.*