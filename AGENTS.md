# ShipPhamacy

## Làm rõ yêu cầu trước khi viết code

Trao đổi bằng tiếng Việt, trừ khi người dùng yêu cầu ngôn ngữ khác.
Áp dụng quy trình sau cho mọi thay đổi mã nguồn, kể cả sửa lỗi và tái cấu trúc.

1. Đọc yêu cầu, tài liệu và phần mã liên quan. Tóm tắt mục tiêu, phạm vi và tiêu chí nghiệm thu. Với lỗi, xác định hành vi hiện tại và hành vi mong đợi.
2. Dùng Spec Kit để đặc tả và làm rõ tính năng (`speckit-specify`, `speckit-clarify`). Hỏi từng điểm còn mơ hồ có thể thay đổi nghiệp vụ, dữ liệu, phân quyền hoặc cách xử lý lỗi. Nêu lựa chọn, hệ quả và đề xuất khi hữu ích. Không hỏi lại điều đã rõ. Ghi quyết định vào đặc tả nếu có.
3. Trình bày phương án, phạm vi thay đổi, rủi ro và cách kiểm thử. Với tính năng mới, dùng `speckit-plan` và `speckit-tasks` để lập kế hoạch và chia việc. Với thay đổi nhỏ, có thể trình bày ngắn trong cuộc trò chuyện.
4. **Chờ người dùng duyệt phương án trước khi viết hoặc sửa code, kể cả code kiểm thử.** Trong lúc chờ, chỉ phân tích, kiểm tra hiện trạng và chuẩn bị tài liệu. Không coi im lặng là đồng ý. Nếu phương án đã được duyệt, triển khai ngay trong phạm vi đó.
5. Khi triển khai tính năng, dùng `speckit-implement` theo kế hoạch đã duyệt. Nếu phát sinh thay đổi đáng kể về phạm vi hoặc nghiệp vụ, dừng phần bị ảnh hưởng để làm rõ và xin duyệt lại. Sau khi hoàn tất, báo kết quả kiểm thử và các điểm chưa xác minh.
