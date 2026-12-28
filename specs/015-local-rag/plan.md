# Thiết kế P4

OCR tiếng Việt hai cột cho các trang quét, ghi lại quyển và trang PDF, tách riêng bản nháp
openFDA. Dược sĩ chọn đoạn, sửa lỗi, xác nhận đúng hoạt chất, phạm vi và quyền sử dụng.
Lưu từng đoạn đã duyệt trong knowledge_documents và knowledge_chunks. Thu hồi ngay khi nguồn thay đổi.
Tìm theo từ khóa và BGE-M3 1024 qua pgvector, kết hợp thứ hạng RRF. Mặc định trích nguyên đoạn
đã duyệt. LLM nhỏ tùy chọn chỉ sắp xếp đoạn có nguồn, không phát sinh chỉ dẫn mới.
Kiểm thử câu thiếu căn cứ, quyền, nguồn bị rút, lỗi mô hình, truy vấn độc lập và trình duyệt.
