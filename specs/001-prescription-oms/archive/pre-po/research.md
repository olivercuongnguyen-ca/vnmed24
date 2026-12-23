# Cơ sở lựa chọn giải pháp

Ngày 23/12/2026 · Quyết định đề xuất cho demo tại Việt Nam. Người dùng đã xác nhận phạm vi đồ án mô phỏng.

| Chủ đề | Lựa chọn và lý do | Phương án đã cân nhắc |
|---|---|---|
| Phạm vi | Dữ liệu tổng hợp, chỉ chạy nội bộ, không tạo vận đơn thật. Khoản 17 Điều 6 [Luật Dược hợp nhất](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/3/76-vbhn-vpqh.pdf#page=11) giới hạn bán lẻ thuốc kê đơn qua thương mại điện tử, có ngoại lệ hẹp về cách ly y tế với bệnh truyền nhiễm nhóm A. | Không suy diễn rằng dược sĩ duyệt sẽ cho phép bán trực tuyến. Nếu vận hành thật, chặn luồng đặt thuốc kê đơn và chuyển liên hệ trực tiếp nhà thuốc cho đến khi thẩm định pháp lý từng trường hợp. |
| Dữ liệu | Chỉ nhận ảnh tổng hợp đã chuẩn bị cho buổi demo trong môi trường giới hạn người thử. Xóa ảnh theo FR-10. Trước dữ liệu thật phải rà soát mục đích xử lý, quyền truy cập, lưu trữ, nhà cung cấp và nghĩa vụ theo [Luật Bảo vệ dữ liệu cá nhân](https://vanban.chinhphu.vn/?docid=214590&pageid=27160). | Chưa dùng dịch vụ bên ngoài với ảnh bệnh nhân. Không coi việc xóa tên là đủ để thử trên hồ sơ thật. |
| Đọc ảnh | Thử VLM đa phương thức qua một bộ kết nối có đầu ra cấu trúc. Chọn ứng viên sau khi đo SC-01, độ trễ, chi phí/ảnh trên cùng tập. Lưu phiên bản mô hình và chỉ dẫn. | Dùng OCR và quy tắc tách dòng làm mốc so sánh. Không coi điểm tự tin là quyền duyệt. Nếu VLM không đạt, ghi kết quả và tiếp tục luồng thủ công, không tuyên bố đạt SC-01. |
| Khớp kho | Chuẩn hóa khoảng trắng, hoa thường và bí danh do dược sĩ quản lý. Ưu tiên khớp đầy đủ. Gần giống chỉ dùng xếp hạng để người duyệt xem. | Tìm kiếm ngữ nghĩa chưa cần cho danh mục nhỏ. Không tự chốt ứng viên gần nhất. |
| Giao dịch | Dùng [khóa dòng](https://www.postgresql.org/docs/current/explicit-locking.html) và [ràng buộc duy nhất, kiểm tra số lượng](https://www.postgresql.org/docs/current/ddl-constraints.html) theo data-model.md. | Giữ hàng khi mới báo giá dễ làm cạn tồn khả dụng do người mua bỏ dở. |
| Giao hàng | Mô phỏng sự kiện có mã duy nhất, kiểm tra cảnh báo mỗi phút, giao diện lấy trạng thái mỗi 5 giây. | GPS, tích hợp hãng vận chuyển và đẩy thời gian thực tăng phụ thuộc trong khi mục tiêu demo là theo dõi mốc và phát hiện ngoại lệ. |

Chưa có cơ sở dữ liệu hiện hữu trong kho mã. Nếu có kho ngoài, cần mẫu danh mục, bảng giá, đơn vị bán và cơ chế giữ hàng nguyên tử trước khi thay kho mẫu.

## Lựa chọn RAG và cách kiểm chứng

**Mục tiêu.** Trả lời được câu hỏi theo dòng thuốc với nguồn khách có thể kiểm tra. Dùng [mô hình RAG](https://learn.microsoft.com/en-us/azure/ai-foundry/concepts/retrieval-augmented-generation) kết hợp truy vấn dữ liệu nghiệp vụ có quyền. [WHO lưu ý về nguy cơ thông tin sai và thiếu từ mô hình AI](https://www.who.int/news/item/18-01-2024-who-releases-ai-ethics-and-governance-guidance-for-large-multi-modal-models/). Dược sĩ rà soát tài liệu và đánh giá câu trả lời mẫu.

| Hạng mục | Đề xuất | Cách quyết định |
|---|---|---|
| Kho tri thức | Tờ hướng dẫn sử dụng đúng sản phẩm, có nguồn và quyền dùng. Có thể dùng tài liệu hoàn toàn giả lập ghi rõ là minh họa. | Không nhập tài liệu chưa xác định phiên bản hoặc không gắn được mã hàng. Tài liệu giả lập không dùng để đánh giá độ chính xác y khoa. |
| Chỉ mục | PostgreSQL và pgvector, thử BGE-M3 cho tiếng Việt. Đặt lớp kết nối riêng để đổi mô hình. | So sánh truy vấn từ khóa, vector và kết hợp trên cùng dữ liệu. Tập nhỏ có thể chọn từ khóa nếu đạt cùng chất lượng với chi phí thấp hơn. |
| Xếp hạng | Sau lọc mã hàng, hợp nhất hai danh sách theo tổng 1/(60 + hạng), tính từ hạng 1. | Xem Recall@5, số câu trả lời có nguồn đúng, độ trễ và chi phí. Không dùng hạng để vượt qua điều kiện khớp sản phẩm. |
| Sinh câu trả lời | Dùng mẫu trả lời ngắn, danh sách mã nguồn hợp lệ, không cấp quyền ghi. | Đối chiếu mô hình không truy xuất, vector và kết hợp trên tập câu hỏi giữ riêng. Chỉ chạy phương án không truy xuất ngoại tuyến để so sánh. |
| Quyền riêng tư | Tách phiên cá nhân khỏi tài liệu chung. Chỉ chuyển câu hỏi tối thiểu cho dược sĩ khi khách đồng ý. | Thử đổi người mua, giả mã dòng, nội dung tài liệu có chỉ dẫn đánh lừa, thu hồi nguồn giữa lượt và kiểm tra log. |

Chưa chọn nhà cung cấp cuối cùng. Cần ghi mô hình, chi phí, phiên bản kho và thiết bị khi đo. Không xem các mốc nghiệm thu là kết quả thực nghiệm.
