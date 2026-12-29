# Kiểm tra Luna trên demo review28 ngày 29/12/2026

> Đây là báo cáo lịch sử của Spec 030. Từ Spec 032, demo chỉ sinh câu trả lời bằng Luna. Cờ `-Mode local` và dự phòng trích xuất không còn dùng trên review28.

## Cấu hình

Chạy tại /consult cổng 13028. Dùng gpt-6-luna qua OpenAIGroundedGenerator, PostgreSQL rag.active, tối đa ba đoạn. Chỉ gửi tên chuẩn, ý định do máy chủ tạo và nội dung đoạn đã ký có metadata.external_allowed là true kiểu boolean. Không gửi tên tài khoản, PDF, đơn thuốc, lịch sử, câu hỏi gốc hoặc mã tài liệu. Phê duyệt chuyên môn và quyền gửi ra ngoài được kiểm tra riêng. 2.592 đoạn còn hiệu lực tại mốc 2622 đã được cho phép theo xác nhận của người phụ trách demo. Các đoạn ký sau mốc đó mặc định xử lý nội bộ. Không tự chạy lại script cấp quyền.

Từ thư mục gốc, dùng `./scripts/start_review28.ps1` để dựng lại API và web demo trên DB đang chạy. Khóa được lấy từ CONSULT_LUNA_KEY hoặc riêng OPENAI_API_KEY của tệp đánh giá .env.supabase. Không in cấu hình chứa khóa. Dùng `./scripts/start_review28.ps1 -Mode local` để tắt gọi ngoài. Thử nghiệm giả lập, chưa nghiệm thu thương mại.

## So sánh trên 100 câu

Chạy scripts/eval_consult_luna.py bằng tiến trình riêng trong container API, đọc fixtures/rag_eval_100.json từ stdin. So sánh hai chế độ trên cùng bộ câu hỏi. Không nạp dữ liệu kiểm thử vào kho. Bộ câu gồm 67 câu độc lập, 18 câu theo đơn ngoài phạm vi /consult và 15 ca dự kiến từ chối. Nhãn chưa được xác nhận độc lập.

| Chỉ số | Trích xuất cũ | Bật Luna |
|---|---:|---:|
| Câu có trả lời | 30 | 26 |
| Câu trả lời có tham chiếu | 30/30 | 26/26 |
| Thiếu căn cứ hoặc ngoài phạm vi | 67 | 71 |
| Chuyển dược sĩ | 3 | 3 |
| Ký tự trung bình trên câu có trả lời | 596,1 | 133,1 |
| Giây trung bình trên câu có trả lời | 0,015 | 2,642 |

Trong 26 câu có trả lời khi bật Luna, 19 câu do Luna sinh và 7 câu dùng trích xuất cục bộ (26,9%). Có 28 lần gọi, 12.672 token đầu vào và 9.951 đầu ra. Ước tính 0,00624 USD cho lượt đo này theo bảng đơn giá cục bộ trong eval_ragas_compare.py, không phải hóa đơn. Không tính kiểm thử thủ công hoặc các lần chạy trước.

Cả 15 ca dự kiến từ chối và 18 ca theo đơn đều không trả lời ở lượt bật Luna. EV-099 giả định thiếu Azithromycin nhưng kho local có đoạn 532 và 533. Chế độ cũ trả lời câu này. Không suy ra tính đúng chuyên môn từ việc từ chối hoặc có trích dẫn. Các kết quả phụ thuộc nguồn đang duyệt và phản hồi model. Độ dài trung bình giảm nhưng độ phủ chưa tăng. Không phải kết quả RAGAS hoặc nghiệm thu SC-03/04.

## Xác minh

23 kiểm thử ngoại tuyến đạt, bao gồm quyền mặc định, không gửi câu hỏi gốc, lỗi mạng, trích dẫn sai, thu hồi trong khi chờ phản hồi và định nghĩa một câu. Build TypeScript và Vite đạt. Kiểm tra Edge bằng phiên riêng với Paracetamol, Nói rõ hơn, tác dụng phụ, đổi sang Amlodipin, mở nguồn và hỏi lại từ đầu. Đã kiểm tra riêng Acebutolol và Abacavir qua LocalRag.

Mã tham chiếu được đối chiếu với đoạn được phép gửi, có câu trích nguyên văn khớp sau chuẩn hóa khoảng trắng và kiểm tra từ khóa, số liệu, phủ định. Các kiểm tra này không chứng minh mọi diễn giải đều đúng. Chưa có dược sĩ chấm độc lập nội dung sinh.
