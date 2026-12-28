# VNMED24 | Review ngày 25/12/2026 và đề xuất tách hai luồng chat

**Người nhận** — Product Owner  
**Người tổng hợp** — Hà Minh Thắng  
**Trạng thái** — Demo đã thử với đơn giả lập. Hai luồng dưới đây là thiết kế đề xuất, chưa nghiệm thu trên website chính.

| Người dùng gửi | Hệ thống xử lý | Kết quả mong đợi |
|---|---|---|
| Ảnh đơn thuốc | VLM và OCR đọc từng dòng. Dược sĩ đối chiếu sản phẩm, quy cách và số lượng với danh mục. Hệ thống kiểm tra kho. | Khách xem báo giá đã duyệt và xác nhận để tạo đơn bán. Nếu thiếu hàng, dược sĩ xem xét phương án thay thế trước khi gửi lại cho khách. |
| Tên thuốc, hoạt chất hoặc câu hỏi bằng chữ | RAG chỉ tìm trong kho tri thức đã duyệt. LLM nhỏ có thể diễn giải các đoạn tìm được. | Người dùng nhận hướng dẫn sử dụng và lưu ý kèm nguồn khi có đủ căn cứ. Chat không tra danh mục bán hàng, giá, tồn kho hay đơn của khách và không tạo đơn. |

Ví dụ, gõ “Paracetamol 500 mg” mở phần tư vấn ngay cả khi người dùng vừa gửi ảnh. Muốn xác nhận mua, khách dùng nút trên báo giá. Tin nhắn “chốt đơn” không có hiệu lực giao dịch.

Xem [đặc tả hai luồng và các điểm khác với tài liệu hiện có](../specs/011-chat-flows/spec.md) và [kịch bản nghiệm thu](../specs/011-chat-flows/quickstart.md). Các mục 1–7 bên dưới ghi nhận hiện trạng tại thời điểm review.

## 1. Tóm tắt cho PO

Ngày 24/12, các phần đọc ảnh, tra cứu dữ liệu và hỏi đáp còn được kiểm thử riêng. Đến ngày 25/12, bản demo đã nối được luồng **tải ảnh → sửa bản nháp → xác nhận → tra cứu nhiều thuốc → chọn sản phẩm → hỏi tiếp**. Chat và trang tra cứu cùng dùng danh mục của Cục Quản lý Dược (DAV), gồm **19.132 thuốc và 20.480 quy cách**.

Website chính đã có mã xử lý bước dược sĩ kiểm tra và duyệt đơn theo phiên bản. Nhóm cần kiểm thử xuyên suốt bằng hai tài khoản trước khi xác nhận hoàn thành. Phạm vi hiện tại chưa bao gồm đặt hàng, thanh toán hoặc giao thuốc.

**Đề nghị PO xem xét** các quy tắc ở mục 2 và dùng các tình huống ở mục 6 để đánh giá bản demo cũ. Với thiết kế mới, cần chốt nguồn tồn kho, giá bán, quy tắc đổi thuốc và phạm vi hỏi theo đơn trước khi tích hợp. Chưa đề nghị mở sử dụng với đơn thật.

## 2. Các quy tắc của bản demo và website tại thời điểm review

| Nội dung | Phương án đề xuất | Tác động đến người dùng |
|---|---|---|
| Ai xác nhận kết quả đọc ảnh? | Trên website chính, dược sĩ kiểm tra và duyệt đúng phiên bản đơn trước khi mở hỏi đáp theo đơn. | Khách có thể phải bổ sung ảnh hoặc chờ duyệt. |
| Xử lý thuốc thiếu thông tin hoặc có nhiều kết quả thế nào? | Cho tra cứu khi thiếu số lượng. Giữ trống trường chưa rõ và yêu cầu dược sĩ xác nhận sản phẩm trước khi duyệt. | Tránh tự điền số lượng hoặc tự thay thuốc gần tên. |
| Hiển thị giá và tồn kho thế nào? | Ghi rõ “Giá bán buôn dự kiến theo kê khai” và “Chưa có dữ liệu tồn kho” khi chưa kết nối kho thật. | Khách phân biệt được thông tin tham khảo với báo giá và khả năng cung ứng. |
| Khi nào chatbot được trả lời câu hỏi chuyên môn? | Chỉ dùng tài liệu đã được dược sĩ duyệt, còn hiệu lực và khớp sản phẩm trong đơn. Khi thiếu nguồn, thông báo giới hạn và chuyển câu hỏi cho dược sĩ theo quy trình được thống nhất. | Cần chỉ định người duyệt tài liệu và chốt cách tiếp nhận câu hỏi chưa trả lời được. |

## 3. Thay đổi trong luồng nghiệp vụ

### Bản demo đã kiểm thử

1. Người dùng tải, kéo thả, dán ảnh hoặc chụp bằng webcam. Hệ thống cũng nhận văn bản nhập trực tiếp.
2. Hệ thống đọc ảnh thành bản nháp gồm tên thuốc, hàm lượng, dạng bào chế, đường dùng, số lượng và đơn vị. Thông tin chưa chắc chắn được đánh dấu để kiểm tra.
3. Người dùng chỉnh sửa và xác nhận trước khi tra cứu cả danh sách. Số lượng chỉ được lấy khi có căn cứ trên cùng dòng thuốc. Ghi chú lịch uống được tách riêng khỏi số lượng cấp.
4. Hệ thống đối chiếu tên, hàm lượng, dạng bào chế, đường dùng và quy cách. Tên gần đúng chỉ xuất hiện dưới dạng gợi ý. Người dùng chọn sản phẩm để xem giá và hỏi tiếp.

### Website chính đã có mã tích hợp, chờ nghiệm thu

- **Khách hàng** gửi ảnh, theo dõi trạng thái và bổ sung ảnh khi có yêu cầu.
- **Dược sĩ** xem ảnh gốc, sửa bản nháp hoặc nhập thủ công, đối chiếu DAV rồi duyệt, từ chối hoặc yêu cầu bổ sung thông tin.
- **Hệ thống** kiểm tra quyền truy cập và phiên bản đơn. Luồng hỏi đáp theo đơn được thiết kế để giới hạn câu trả lời theo đơn đã duyệt và nguồn chuyên môn hợp lệ.

Bước người dùng xác nhận văn bản trên demo chỉ phục vụ tra cứu. Việc dược sĩ phê duyệt đơn trên website chính là bước nghiệp vụ riêng.

## 4. Thay đổi kiến trúc và dữ liệu

| Thành phần | Thay đổi so với ngày 24/12 | Ý nghĩa |
|---|---|---|
| Dữ liệu thuốc | Chuyển chat demo từ kho giả lập sang PostgreSQL chứa DAV. Nhập danh mục DAV lên Supabase cho website chính. | Tra cứu được sản phẩm và quy cách theo dữ liệu kê khai. Hai môi trường dùng cơ sở dữ liệu riêng. |
| Đọc ảnh | Kết hợp mô hình thị giác Qwen3-VL với RapidOCR để kiểm tra vị trí dòng và cột số lượng. | Giảm nhầm lẫn giữa hàm lượng, lịch uống và số lượng cấp. |
| Tìm kiếm thuốc | Kết hợp tên, từ khóa và tìm kiếm theo độ tương đồng bằng BGE-M3. Dùng RRF để tổng hợp thứ hạng rồi lọc theo thông tin thuốc. | Hỗ trợ tên đồng nghĩa và lỗi chính tả. Đã lập chỉ mục 15.373 tên khác nhau trên bản local. |
| Xử lý AI | Tách tác vụ đọc ảnh và tạo vector sang AI Worker trên máy Windows. Backend FastAPI trong Docker gọi worker qua API nội bộ có xác thực. | Tận dụng GPU local và tách xử lý mô hình khỏi nghiệp vụ đơn thuốc. Website chính phụ thuộc vào trạng thái worker khi chạy AI. |
| Hỏi đáp có nguồn (RAG) | Ưu tiên truy xuất kết hợp và trích nội dung từ tài liệu đã duyệt (Extractive). | Có thể đối chiếu câu trả lời với nguồn. Phạm vi trả lời phụ thuộc vào số tài liệu đã được duyệt. |
| Quản lý đơn (OMS) | Bổ sung giao diện theo vai trò, xác thực, quản lý phiên bản và các thao tác duyệt đơn. | Phân định trách nhiệm của khách hàng và dược sĩ. |

**Trạng thái dữ liệu.** Đã đối soát 88 đợt nhập trên Supabase, gồm 40.389 dòng giá gốc và 5.248 dòng OTC gốc. Chỉ 11 thuốc khớp duy nhất với danh sách thuốc không kê đơn (OTC) theo quy tắc hiện tại. 19.121 thuốc còn lại chưa xác định phân loại. Danh mục chưa đồng bộ định kỳ.

**Trạng thái triển khai.** Supabase đã được xác nhận nâng đến migration `0004_dav_catalog`. Cần xác minh `0005_main_ai` và kiểm tra lại kết nối sau sự cố DNS từng khiến API danh mục trả lỗi 503. Các thay đổi trong ngày còn ở workspace local, chưa ghi nhận commit mới ngày 25/12.

## 5. Kết quả đo và giới hạn

### Đọc ảnh đơn thuốc

So sánh trên cùng 110 trang phát triển với 265 dòng thuốc giả lập. Ba trường được chấm là tên thuốc, hàm lượng và dạng bào chế.

| Chỉ số | Bản cũ | Bản mới |
|---|---:|---:|
| Tên thuốc đúng | 219/265 | 227/265 (85,66%) |
| Hàm lượng đúng | 255/265 | 261/265 |
| Dạng bào chế đúng | 247/265 | 253/265 |
| Dòng đúng cả ba trường | 201/265 | 216/265 (81,51%) |
| Trang đúng cả ba trường ở mọi dòng | 68/110 | 75/110 |
| Thời gian trích xuất trung bình | 1,771 giây | 1,062 giây |
| Thời gian trích xuất P95 | 3,516 giây | 1,953 giây |

Thời gian trích xuất trung bình giảm khoảng **40%**. Phép đo chỉ tính thời gian mô hình đọc ảnh. Độ chính xác tên thuốc còn dưới mục tiêu 95%. Kết quả ba trường chưa phản ánh độ chính xác toàn đơn, đặc biệt là đường dùng và số lượng. Trên ảnh thu nhỏ, một số số lượng vẫn để trống.

### Tìm kiếm, hỏi đáp và kiểm thử giao diện

- **Bản demo DAV mới nhất** đạt 81 bài kiểm thử Python và 12 bài trình duyệt Edge. Các đợt hồi quy trước có bài trùng nhau nên không cộng dồn. Webcam mới được kiểm tra bằng mô phỏng.
- **Danh mục DAV** trả cùng 268 kết quả khi tìm “paracetamol” qua SQL, API và giao diện trong lần đối soát.
- **Hỏi đáp** đã so sánh ba phương án trên 30 câu mẫu. Hybrid RAG kết hợp Extractive ghi nhận tỷ lệ trả lời câu thông thường 90%, trích dẫn hợp lệ 100%, từ chối hoặc hỏi lại đúng 100% và từ chối thừa 10%. Tỷ lệ trả lời chưa thể hiện độ đúng chuyên môn. Cần đánh giá độc lập trên ít nhất 100 câu sau khi duyệt nguồn.
- **Nâng cấp mô hình** đã chuẩn bị kịch bản so sánh Qwen2.5-VL 7B với PaddleOCR + VietOCR + Qwen2.5 7B. Chưa có kết quả do môi trường còn thiếu mô hình và thư viện.

## 6. Kịch bản kiểm tra phiên bản ngày 25/12, trước khi tách luồng

| Tình huống | Kết quả mong đợi | Môi trường |
|---|---|---|
| Tải đơn giả lập có Paracetamol 250 mg, ghi đường dùng nhưng thiếu số lượng | Giữ đường dùng, để trống số lượng, cho phép tra cứu sau xác nhận. | Demo |
| Tra Panactol 500 mg khi chỉ có tên gần giống chứa thêm Codein | Báo chưa khớp, không tự chọn sản phẩm phối hợp. | Demo |
| Tra NaCl 0,9% dùng ngoài, quy cách 1 lọ | Hiển thị các quy cách phù hợp để đối chiếu, loại chai truyền tĩnh mạch. | Demo |
| Chọn sản phẩm có giá DAV nhưng chưa có dữ liệu kho | Hiển thị đúng loại giá và trạng thái tồn kho chưa xác định. | Demo |
| Khách gửi ảnh, dược sĩ yêu cầu bổ sung, khách gửi lại | Dược sĩ xem được ảnh mới và chỉ duyệt được phiên bản hiện hành. | Website chính, chờ kiểm thử |
| Khách hỏi trước khi duyệt hoặc truy cập đơn của người khác | Chặn hỏi đáp theo đơn chưa duyệt và ngăn truy cập trái quyền. | Website chính, chờ kiểm thử |
| Khách hỏi sau khi duyệt, thử cả trường hợp có và thiếu nguồn | Trả lời kèm nguồn hợp lệ khi đủ căn cứ, thông báo giới hạn khi thiếu nguồn. | Website chính, chờ kiểm thử |

## 7. Việc cần hoàn tất trước nghiệm thu

- [ ] PO xác nhận các quy tắc ở mục 2 và đầu mối duyệt tài liệu chuyên môn.
- [ ] Nhóm kỹ thuật xác minh migration, kết nối Supabase, AI Worker và kiểm thử toàn trình với hai vai trò.
- [ ] Dược sĩ rà soát nguồn theo từng sản phẩm và kiểm tra các trường hợp tên gần giống, khác hoạt chất hoặc đường dùng.
- [ ] Nhóm AI đánh giá độc lập khả năng đọc đơn và hỏi đáp, kiểm tra riêng số lượng trên ảnh nhỏ.
- [ ] Xác minh việc xử lý, che thông tin cá nhân và kiểm soát truy cập ảnh trước khi dùng đơn thật.

## Tài liệu đối chiếu

- Trên GitHub, xem [bản rà soát DB, VLM/OCR và RAG](https://github.com/olivercuongnguyen-ca/vnmed24/blob/4ac88abc3c1b5ef32d6a6d77a25b53bf5c7ac56c/docs/data-review.md) và [đối chiếu các tài liệu nghiệp vụ](vnmed24-review.md).
- Các số đo bên trên lấy từ bản làm việc local. Biên bản nằm trong `specs/004-demo-chat/results.md`, `specs/005-real-medicine-catalog/results.md`, `specs/008-hybrid-dav/results.md`, `specs/009-route-matching/results.md`, `specs/009-route-matching/vlm-quantity-fix.md` và `reports/architecture_benchmark.md`. Phạm vi website nằm trong `specs/010-main-ai/`. Các tệp này chưa có trên GitHub tại mốc `4ac88ab`.
