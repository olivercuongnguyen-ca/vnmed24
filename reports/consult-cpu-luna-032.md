# Spec 032 · Kiểm thử review28 ngày 29/12/2026

## Vận hành

Demo tại http://127.0.0.1:13028/consult chạy Qwen 2.5 1.5B qua Ollama với num_gpu=0 cho phân loại và GPT-6 Luna cho câu trả lời. Để dựng lại trên máy đã có database review28, dùng `ollama pull qwen2.5:1.5b` rồi chạy `./scripts/start_review28.ps1` từ thư mục dự án. Cần khóa CONSULT_LUNA_KEY hoặc dòng OPENAI_API_KEY trong cấu hình đánh giá ngoài Git. Không in cấu hình chứa khóa. Không cần chạy lại SQL bổ sung lô cũ.

Chỉ gửi tên thuốc chuẩn, ý định chuẩn hóa và tối đa ba đoạn đủ quyền. Không gửi câu hỏi gốc, ảnh hoặc đơn. Qwen lỗi thì dùng quy tắc nhận diện nội bộ. Luna lỗi hoặc nguồn thiếu quyền thì không sinh nội dung thay thế. Nếu dẫn chứng sai định dạng hoặc không xác minh được, kiểm tra lại nguồn rồi thử Luna thêm tối đa một lần với yêu cầu ngắn hơn. Không thử lại tự động khi gặp 429. Không đặt hạn mức 20 lượt mỗi phút tại ứng dụng.

## Quyền gửi liên tục

Theo xác nhận bổ sung liên tục của người dùng, review28 bật CONSULT_SIGNED_DTQG_EXPORT=1. Đoạn Dược thư 2018 trong hàng chờ được cấp quyền trong cùng giao dịch ký. Nguồn khác và bản nháp không được tự cấp quyền. Lô 030 có 2.592 đoạn. Đã bổ sung 379 đoạn bằng metadata và quan sát 9 đoạn mới nhận quyền qua luồng ký. Tại lúc kiểm tra có 2.980 đoạn hoạt động, gồm 14 đoạn Insulin. Tắt cờ chỉ dừng cấp quyền mới. Việc thu hồi từng tài liệu loại tài liệu đó khỏi rag.active.

## Kết quả

- 35 kiểm thử đạt. Thử 21 lượt bằng model giả lập và xử lý 429. Không đo hạn mức thật của nhà cung cấp.
- Ollama báo 100% CPU cho model 1,1 GB. Đo riêng lần đầu 3,52 giây và chín lượt sau 0,46–0,69 giây. VRAM toàn máy trước và trong thử nghiệm lần lượt 1.286 và 1.323 MiB. Không đo VLM đọc ảnh đồng thời.
- Edge kiểm tra 7 lượt có trả lời bằng Luna, gồm hai câu Insulin, đổi thuốc, đa chủ đề, diễn đạt lại, mở nguồn và xóa ngữ cảnh. Câu gõ “các dùng của insulin” được định tuyến đến Cách dùng.
- Chạy scripts/eval_consult_luna.py trong tiến trình riêng của API với fixtures/rag_eval_100.json qua stdin và ba luồng. 31 câu trả lời đều có tham chiếu, 0 trích xuất thay thế, 66 NO_EVIDENCE và 3 REFER_PHARMACIST. Trên 67 câu độc lập kỳ vọng có trả lời, 30 câu có trả lời. Cả 18 câu theo đơn đều bị chặn. Trong 15 ca dự kiến từ chối, EV-099 có trả lời do nhãn giả định thiếu nguồn Azithromycin trong khi local có đoạn 532 và 533 ở trang PDF 228. Giữ nguyên nhãn để rà soát.
- 77 lượt phân loại trả nhãn hợp lệ, trung bình 0,948 giây gồm thời gian chờ. 40 lần gọi Luna, 28.466 token đầu vào và 13.656 đầu ra. Câu có trả lời dài trung bình 130,6 ký tự và mất 4,633 giây. Đây là kết quả đo chức năng trên kho đang duyệt, chưa đánh giá độc lập tính đúng y khoa hoặc độ chính xác của mọi nhãn.
