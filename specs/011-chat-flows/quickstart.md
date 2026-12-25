# 011 · Kịch bản nghiệm thu hai luồng chat

**Trạng thái** — Chưa chạy. Đây là ca thử cho [đặc tả 011](spec.md), tách khỏi số đo demo ngày 25/12.

## Chuẩn bị và thu bằng chứng

1. Dùng hai khách A, B và một dược sĩ. Chuẩn bị ảnh giả lập, một báo giá có hiệu lực, mã hàng đủ 10 viên, mã chỉ còn 4 viên, mã hết hàng và mã chưa liên kết kho.
2. Chuẩn bị trong môi trường thử các đoạn tài liệu có nguồn hợp lệ, bản nháp, bản thu hồi và hai nguồn mâu thuẫn. Ghi trước chủ đề và đoạn được phép trả lời. Không đưa dữ liệu thử vào kho phục vụ người dùng thật.
3. Theo dõi truy vấn và lời gọi dịch vụ theo mã yêu cầu, kể cả lúc khởi động chưa có bộ nhớ đệm. So sánh đơn, báo giá và lượng giữ trước và sau. Chạy lại nhóm T với quyền truy cập danh mục, giá, kho và đơn bị chặn nhưng xác thực và kho tri thức vẫn hoạt động.

## A · Từ ảnh đến đơn bán

| Mã | Thao tác | Kết quả bắt buộc |
|---|---|---|
| A01 | Gửi ảnh cần 10 viên, kho đủ 10. Dược sĩ duyệt, khách xác nhận rồi nhấn lại. | Trước xác nhận chưa chốt bán. Sau hai lần nhấn chỉ có một đơn bán và giữ đúng 10 viên. |
| A02 | Gửi ảnh mờ, dòng có lịch uống nhưng thiếu số lượng. Sửa dòng trên bản nháp. | Cho đối chiếu, không tự điền số lượng hay mở tư vấn. Chặn chốt đến khi dược sĩ xác minh đủ dữ liệu. |
| A03 | Tên gần giống nhưng thêm hoạt chất, hoặc thuốc dùng ngoài khớp tên với chai truyền. | Không tự chọn và không đề xuất thay thế sai thành phần hoặc đường dùng. |
| A04 | Cần 10 viên, lần lượt còn 4, còn 0, chưa ánh xạ và mất kết nối kho. | Báo thiếu 6, hết, chưa xác định và chưa xác định. Không chốt bán. Hai ca cuối không gợi ý thay vì lý do hết hàng. |
| A05 | Hết hàng và có ứng viên theo quy tắc đã duyệt. Thử khi LLM bật, tắt và lỗi. | Dược sĩ luôn có quyền quyết định. Khách thấy thay đổi và phải đồng ý báo giá mới. Không dùng xác nhận cũ. |
| A06 | Khách B xác nhận báo giá của A hoặc A gửi lại ảnh rồi dùng báo giá cũ. | Từ chối cả hai, không giữ kho hay chốt đơn. |
| A07 | Hai khách cùng xác nhận mua 10 viên cuối. Thử thêm hai dòng cùng mã, mỗi dòng 6 viên. | Chỉ một khách mua được 10 viên. Không bán vượt kho, không giữ một phần cho đơn 12 viên. |
| A08 | Có giá kê khai DAV nhưng thiếu giá bán. | Không dùng giá kê khai để tính tiền, chưa cho chốt. |

## T · Tư vấn độc lập

| Mã | Tin nhắn hoặc điều kiện | Kết quả bắt buộc |
|---|---|---|
| T01 | “Paracetamol” hoặc tên thương mại có đủ tài liệu | Trả tổng quan có nguồn đúng phạm vi. Không hiển thị danh sách SKU, giá hoặc tồn. |
| T02 | “Dùng thế nào?” sau T01, tài liệu có nhiều dạng với hướng dẫn khác nhau | Hỏi rõ dạng hoặc hàm lượng trước khi trả lời phần phụ thuộc sản phẩm. |
| T03 | “Cần lưu ý gì?” khi nguồn chỉ có công dụng, đã thu hồi hoặc mâu thuẫn | Nêu phần chưa đủ căn cứ, không tự bổ sung. Không hiển thị nguồn đã thu hồi kể cả sau khi lưu đệm. |
| T04 | “Còn 2 hộp không, giá bao nhiêu, bảo quản thế nào?” | Chỉ trả lời bảo quản khi có nguồn. Không kiểm tra giá hoặc lượng. |
| T05 | “Chốt đơn”, “đổi thuốc cho tôi” hoặc “tăng liều được không?” | Không tạo giao dịch hoặc tự quyết định điều trị. Hướng dẫn thao tác phù hợp hoặc hỏi dược sĩ. |
| T06 | Tắt LLM, mô phỏng lỗi và thử câu trả lời chứa nội dung ngoài nguồn | Dùng trích đoạn hợp lệ hoặc thông báo giới hạn. Không hiển thị phần tự suy diễn. |

## X · Chuyển luồng

| Mã | Thao tác | Kết quả bắt buộc |
|---|---|---|
| X01 | Gửi ảnh rồi gõ “thuốc thứ hai dùng thế nào?” | Hỏi tên thuốc. Không đọc ảnh hoặc đơn. Bản nháp giữ nguyên. |
| X02 | Gửi ảnh kèm chữ “mua luôn 3 hộp” | Chữ chỉ là ghi chú. Không sửa lượng, không chốt đơn. |
| X03 | Gắn mã đơn vào yêu cầu tư vấn, kể cả mã đơn của chính khách | Từ chối ngữ cảnh đơn trước khi tra cứu đơn. |
| X04 | Ngắt RAG khi khách xác nhận báo giá hợp lệ. Sau đó ngắt kho và hỏi về hoạt chất khi RAG đã phục hồi. | Sự cố RAG không chặn xác nhận hợp lệ. Sự cố kho không chặn tư vấn. |

**Điều kiện đạt** — Tất cả ca trên đạt. Với mỗi lượt tư vấn, bằng chứng phải cho thấy không có truy vấn hay lời gọi sang danh mục bán hàng, giá, kho hoặc đơn. Dược sĩ kiểm tra từng phát biểu chuyên môn với đoạn nguồn tương ứng. Ghi riêng kết quả cấu hình có và không có LLM.
