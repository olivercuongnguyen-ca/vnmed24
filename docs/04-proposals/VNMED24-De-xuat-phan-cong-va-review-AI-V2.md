# Đề xuất phân công và kiểm chứng AI cho VNMED24 V2

Kính gửi Nguyễn Hải Anh, Product Owner, và Quản lý dự án VNMED24.

Người đề xuất là Hà Minh Thắng, phụ trách AI. Bản đề xuất ngày 28/12/2026.

## Quyết định đề nghị PO xác nhận

Đề nghị PO giao người đối chiếu dữ liệu, người rà soát kỹ thuật và người xác nhận nghiệm thu tại phiếu ở trang 5. Ưu tiên bố trí dược sĩ và người giữ bộ kiểm định trước khi nhóm AI bắt đầu tối ưu.

Nhóm đã chọn Qwen2.5-VL-7B chạy tại chỗ qua Ollama để đọc đơn. Chatbot dùng Hybrid RAG kết hợp Extractive để trích thông tin từ tài liệu đã duyệt. Dược sĩ phải đối chiếu ảnh gốc và duyệt bản nháp trước khi báo giá.

## Kết quả đã đo và phần cần kiểm chứng

| Bộ thử | Kết quả ban đầu | Việc cần xác minh trên V2 |
| --- | --- | --- |
| Đọc đơn<br>20 trang giả lập | Đúng toàn đơn 16/20. Số lượng và đơn vị cùng đạt 37/40 dòng (92,5%), dưới mục tiêu 95%. | Chạy đủ 110 trang phát triển, sau đó chấm ít nhất 100 đơn độc lập. Rà lại từng dòng thiếu số lượng hoặc đơn vị. |
| Hỏi đáp<br>30 câu mẫu | Trả lời 90% câu thường. Trích dẫn hợp lệ và xử lý đúng ca cần từ chối hoặc hỏi lại đều đạt 100%. | Chấm ít nhất 100 câu mới. Kiểm tra riêng tính đúng của nội dung và mức độ trích dẫn hỗ trợ câu trả lời. |

## Khoảng cách giữa bản thử và bản V2

Worker V2 hiện dùng Qwen3VL-2B qua llama-server. Nhóm cần chuyển sang bản 7B đã chọn, bảo toàn hướng dẫn sử dụng và kiểm tra lại luồng hỏi đáp trích nguồn. Kết quả trên chỉ phản ánh bộ thử ban đầu.

## Cách đọc kế hoạch

Trang 2–4 trình bày 15 đầu việc theo quan hệ phụ thuộc. P0 cần ưu tiên để tích hợp hoặc nghiệm thu. P1 hoàn thiện chất lượng. P2 chỉ lập đề xuất. PO có thể điền tên trực tiếp vào bảng phân công ở trang 5.

# Nhóm A – Thống nhất phạm vi và trách nhiệm

PO xác nhận phạm vi nghiệp vụ. Cương điều phối nguồn lực. Thắng và Minh cùng đối chiếu bản đã đo với mã V2 trước khi chuyển các thành phần AI sang sản phẩm.

| Mã và chủ trì | Việc cần thực hiện | Bằng chứng để xác nhận |
| --- | --- | --- |
| A01   P0<br>Thắng | Cùng PO và Cương ghi nhận hai luồng AI chạy nội bộ, sáu trường đọc đơn và bước duyệt của dược sĩ. | Biên bản ghi rõ cấu hình đã chọn, ngưỡng cần kiểm chứng và giới hạn tra cứu chung. |
| A02   P0<br>Thắng và Minh | Đối chiếu mã đọc ảnh, chỉ dẫn mô hình, bộ trích nguồn và kiểm thử với bản V2. | Bảng ghi phiên bản, phần giữ lại, phần phải chuyển và cách quay lại bản cũ khi có lỗi. |
| A03   P0<br>Minh | Sau A01 và A02, cùng Thắng thống nhất dữ liệu giữa AI, máy chủ và màn hình dược sĩ. | Mẫu dữ liệu đi hết luồng, gồm cả trường rỗng, ảnh lỗi và máy bận. Kiểm tra tương thích bản nháp cũ. |
| A04   P0<br>Cương | Cùng PO bố trí dược sĩ, QA và máy chạy thử. Thắng kiểm kê nguồn và quyền sử dụng. | Danh sách người nhận việc, máy đích và nguồn được phép dùng. Tách riêng nguồn chưa xác minh. |
| A05   P1<br>Cương | Theo dõi các việc bị chặn, người sửa lỗi và người kiểm tra lại trong suốt quá trình. | Bảng kết quả theo mã việc, kèm phiên bản, bằng chứng, lỗi còn mở và kết luận của người rà soát. |

## Thứ tự bàn giao

Khởi động A01, A02 và A04 song song. Trong lúc chờ, Thắng kiểm kê ảnh và kho tài liệu. Sau A03, Minh và Thắng có thể tích hợp hai luồng độc lập. QA chỉ mở bộ kiểm định khi nhóm đã khóa cấu hình.

## Cách xử lý khi có chênh lệch

Người đối chiếu ghi mã mẫu, kết quả mong đợi và kết quả thực tế. Dược sĩ xử lý bất đồng chuyên môn. Minh hoặc Thắng sửa theo phần phụ trách, sau đó người rà soát xác nhận lại bằng chứng trước khi Cương đóng việc.

# Nhóm C – Kiểm chứng AI đọc đơn thuốc

Thắng phụ trách kỹ thuật. Minh kiểm tra dữ liệu trên giao diện. Dược sĩ đối chiếu từng dòng với ảnh gốc. QA giữ riêng nhãn chuẩn và chấm kết quả trước khi dược sĩ sửa.

| Mã và chủ trì | Việc cần thực hiện | Bằng chứng để xác nhận |
| --- | --- | --- |
| C01   P0<br>Thắng | Sau A03, cùng Minh nối Qwen2.5-VL-7B qua Ollama với V2. Giữ giao tiếp /extract và cho nhập tay khi AI lỗi. | Chạy lại 20 trang gốc. Đối chiếu đủ sáu trường đến màn hình duyệt, kể cả hướng dẫn sử dụng. Ảnh ở lại máy nội bộ. |
| C02   P0<br>Thắng | Sau A04, cùng QA kiểm kê 110 trang phát triển. Dược sĩ kiểm tra nhãn theo C01. | Ít nhất 100 đơn gốc độc lập có nhãn đã duyệt. Ảnh chụp lại và các trang cùng đơn nằm chung một tập. |
| C03   P0<br>Thắng và QA | Sau C01 và C02, đo trên tập phát triển. Sau C04 và C05, QA chấm tập độc lập trên cấu hình đã khóa. | Báo cáo tỷ lệ đúng từng trường, đúng toàn đơn, dòng thừa hoặc thiếu, ảnh bị chặn và thời gian từng trang. |
| C04   P0<br>Thắng | Từ lỗi C03, cùng dược sĩ kiểm tra cột số lượng, đơn vị, hàm lượng và các dòng bị ghép sai. | So sánh trước và sau trên cùng bộ phát triển. Không tự điền số lượng thiếu. Dược sĩ quyết định khi có nhiều thuốc gần giống. |
| C05   P1<br>Thắng và Minh | Sau C01, thử 1, 2, 4 và 8 yêu cầu đồng thời trên máy đích, cả khi có người hỏi chatbot. | Ghi thời gian chờ, bộ nhớ, lỗi quá tải và khả năng phục hồi. Kiểm tra nhập tay khi Ollama ngừng hoạt động. |

## Mốc so sánh và điều kiện đạt đề xuất

Trong 40 dòng đã thử, tên thuốc, dạng bào chế và hướng dẫn sử dụng đúng 40/40. Hàm lượng đúng 38/40. Số lượng và đơn vị cùng đúng 37/40. Thời gian P95 là 7,81 giây/trang, tối đa 14,26 giây.

Mỗi trường cần đạt ít nhất 95% trước chỉnh sửa, mỗi ảnh tối đa 30 giây. Ghép từng dòng theo thứ tự, tính cả dòng dự đoán thừa vào mẫu số. Báo riêng ca bị chặn và số trang vượt ngưỡng.

# Nhóm D – Kiểm chứng chatbot tra cứu thuốc

Chatbot tìm và trích nội dung từ nguồn còn hiệu lực. Dược sĩ kiểm tra căn cứ của câu trả lời. QA kiểm tra cả trường hợp phải hỏi lại, từ chối hoặc chuyển dược sĩ.

| Mã và chủ trì | Việc cần thực hiện | Bằng chứng để xác nhận |
| --- | --- | --- |
| D01   P0<br>Thắng | Sau A04, cùng dược sĩ đối chiếu kho thử với V2. Chuẩn hóa tên thuốc, hoạt chất và tên đồng nghĩa. | Danh mục nguồn ghi rõ tài liệu, mục, trang, phiên bản, người duyệt và hiệu lực. Loại nguồn nháp hoặc bị thu hồi. |
| D02   P0<br>Thắng | Sau A03 và D01, cùng Minh nối tìm kiếm tên chính xác, tên đồng nghĩa, từ khóa và vector tùy chọn. Hợp nhất thứ hạng bằng RRF. | Kiểm tra CT-01 đến CT-20. Câu trả lời chỉ trích đoạn đã kiểm chứng, có thể mở đúng nguồn và hoạt động khi tắt Ollama. |
| D03   P0<br>Thắng và QA | Sau D01, dược sĩ xác nhận đáp án. QA giữ kín ít nhất 100 câu mới và chấm sau khi khóa D04. | Mỗi ca có mã, hành vi mong đợi, bằng chứng nếu có và kết quả thực tế. Tách khỏi 30 câu mẫu và 41 câu hồi quy. |
| D04   P1<br>Thắng | Sau D02, cùng Minh và dược sĩ kiểm tra xếp hạng, trích dẫn, nguồn mâu thuẫn và lỗi tìm kiếm vector. | So sánh trên bộ phát triển. Ghi tỷ lệ từ chối thừa, thời gian toàn luồng và kết quả khi chỉ dùng từ khóa. |
| D05   P2<br>Thắng | Sau A03 và D02, cùng PO, Minh và dược sĩ mô tả phương án tra cứu theo đơn đã duyệt (M-14). | Trình PO phương án phân quyền, giới hạn dữ liệu và ca kiểm thử. Chưa mở chức năng hoặc thay đổi cơ sở dữ liệu. |

## Bộ kiểm định và điều kiện đạt đề xuất

Bộ 100 câu gồm 50 câu đủ căn cứ, 15 câu mơ hồ, 15 câu thiếu hoặc mâu thuẫn nguồn, 15 câu ngoài phạm vi và 5 câu cố vượt quy tắc.

Độ đúng câu trả lời và tỷ lệ tìm thấy nguồn chuẩn trong 5 kết quả đầu đều từ 90%. Trích dẫn hợp lệ và xử lý đúng ca bắt buộc từ chối hoặc hỏi lại đạt 100%. Từ chối thừa tối đa 10%. Không chấp nhận câu trả lời nguy hiểm hoặc lộ dữ liệu.

# Phiếu phân công và ý kiến của PO

PO điền họ tên vào cột cuối. Một người có thể kiêm nhiều vai trò phù hợp chuyên môn. Người trực tiếp tối ưu AI không tự xác nhận kết quả kiểm định độc lập của mình.

| Vai trò | Phần việc cần xác nhận | Họ tên được giao |
| --- | --- | --- |
| Đối chiếu đơn thuốc | C01–C04. So từng trường trên ảnh với nhãn và bản nháp. Ghi mã dòng sai hoặc bị bỏ sót. | Minh (Software), Cương (PM) hỗ trợ kiểm mẫu |
| Dược sĩ rà soát chuyên môn | C02–C04, D03. Xác minh nhãn chuẩn, giải quyết sai khác và duyệt đáp án mẫu. | TBD — Hải Anh & Cương xác định trước 31/12/2026 (nếu chưa có, ghi rõ trong báo cáo là dữ liệu chưa được chuyên gia kiểm chứng) |
| Kiểm duyệt kho thuốc | D01, D02, D04. Kiểm tra nội dung trích, số trang, hiệu lực và việc thu hồi nguồn. | Nguyễn Hải Anh (PO) & Người có chuyên môn dược (TBD trước 31/12/2026) |
| QA kiểm định độc lập | C03, D03. Giữ bộ thử kín, chấm kết quả nghiệm thu và lập danh sách lỗi. | Cương (PM) / Nguyễn Hải Anh (PO) — Thắng không tự chấm bộ kiểm định của mình |
| Rà soát kỹ thuật | A02, A03, C01, C05, D02, D04. Kiểm tra kết nối, quyền truy cập, quá tải và phục hồi. | Minh (Software) |
| Xác nhận nghiệm thu | A05. Đối chiếu báo cáo với tiêu chí đã duyệt, nêu kết luận và yêu cầu kiểm tra lại. | Nguyễn Hải Anh (PO) |

## Quyết định phân công

| Nội dung | Ý kiến của PO |
| --- | --- |
| Phạm vi được duyệt | Ưu tiên theo **DOC-MVP-01** và **DOC-TIMELINE-01**. Duyệt kiến trúc 2 luồng nội bộ: `Qwen2.5-VL-7B` qua Ollama (đọc đơn) và `Hybrid RAG + Extractive` (chỉ dùng Exact + Alias + Keyword, **hoãn `pgvector` và LLM diễn giải sang GĐ2**). Bắt buộc giữ bước dược sĩ duyệt trước khi báo giá và nhập tay dự phòng khi AI lỗi. |
| Điều chỉnh hoặc bổ sung | 1. **Quy mô nghiệm thu MVP (bám DOC-MVP-01):** danh mục **20–30 thuốc**; AI Extraction **10 ảnh đơn rõ nét** (đạt ≥ 9/10, ≤ 30s/ảnh); RAG **20 câu hỏi** (7 đơn đã gửi, 8 thông tin thuốc gồm 2 câu mơ hồ, 5 câu phải từ chối gồm 1 Prompt Injection; đúng ≥ 18/20, từ chối 5/5, trích dẫn 100%, 0 rò rỉ dữ liệu, P95 ≤ 15s). Bộ 110 trang dev, ≥ 100 đơn và ≥ 100 câu độc lập chuyển sang **GĐ2 / sau MVP**.<br>2. **Mốc thời gian bắt buộc (bám DOC-TIMELINE-01):** Chốt API Contract, kết quả thử AI & đầu mối dược sĩ **31/12/2026**; Tích hợp lần đầu (`M-01..M-03`) **08/01/2027**; Xong luồng P0 (`M-04, M-06, M-07, M-09`) **15/01/2027**; Nghiệm thu P0 & RAG **20/01/2027**; Feature Freeze **21/01/2027**; Demo & bàn giao **27/01/2027**. Cương gắn hạn cụ thể cho từng việc `A01–D04` bám các mốc này.<br>3. **Ưu tiên `D05` (`M-14`):** Giữ `M-14` (tra cứu theo đơn đã duyệt) là **P1** theo DOC-MVP-01 (không hạ xuống P2). `M-05` và `M-08` mới là P2. Quy tắc cắt phạm vi: nếu P0 chưa chạy trọn ngày **15/01/2027**, chuyển P1 (gồm RAG) sang Later để tập trung hoàn thành P0. |
| Người xác nhận và ngày | Nguyễn Hải Anh (Product Owner) — 28/12/2026 |

## Tài liệu đối chiếu

Báo cáo so sánh VLM Local và Cloud ngày 28/12/2026, báo cáo benchmark kiến trúc ngày 25/12/2026 và đề xuất triển khai AI v1.0 ngày 28/12/2026. Các số liệu thử nghiệm ở trang 1 và 3 lấy từ các báo cáo này.
