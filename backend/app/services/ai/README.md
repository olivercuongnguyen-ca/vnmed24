# VNMED24 AI Services (`app/services/ai/`)

Package này định nghĩa **hợp đồng (Protocol + DTO)** giữa luồng Backend/Frontend (Minh) và module VLM / RAG thật (Thắng).

## Cấu trúc
- `contracts.py`: Các DTO Pydantic v2 (`ExtractedDrugItem`, `PrescriptionParseResult`, `PartnerSuggestion`, `DrugQAInput`, `DrugQACitation`, `DrugQAResult`).
- `interfaces.py`: 3 `Protocol` có `@runtime_checkable`:
  - `PrescriptionDocumentReader`: đọc ảnh (`image/jpeg`, `image/png`, `image/webp`) và PDF (`application/pdf`) đơn thuốc in rõ nét.
  - `PartnerRecommender`: gợi ý đại lý đối tác gần khi kho nội bộ hết hàng.
  - `DrugQARAGEngine`: hỏi đáp thuốc từ kho *Dược Thư Quốc Gia Việt Nam* kèm guardrail (không kê đơn, không đổi liều).
- `mocks.py`: Mock đầy đủ cho cả 3 Protocol để FE/BE tích hợp ngay với `AI_PROVIDER_MODE=mock`.
- `factory.py`: Đọc `AI_PROVIDER_MODE` để trả implementation tương ứng.

## Cách cắm VLM / RAG thật
1. Tạo các class mới (ví dụ `vlm_reader.py`, `rag_engine.py`, `partner_geo.py`) tuân thủ đúng signature trong `interfaces.py` và kiểu trả về trong `contracts.py`.
2. Đăng ký branch mới trong `factory.py` (ví dụ `AI_PROVIDER_MODE=live`).
3. Không sửa chữ ký `contracts.py` hoặc `interfaces.py` nếu chưa thống nhất với nhóm Backend.

## Pipeline chunking & embedding `vector(1024)`
- Bảng RAG tách riêng khỏi kho bán hàng `medicines`:
  - `knowledge_documents`: lưu `title`, `active_ingredient`, `source_name` (mặc định `'Dược Thư Quốc Gia Việt Nam'`), `version`, `approved_at`, `withdrawn_at`.
  - `knowledge_chunks`: lưu `document_id`, `chunk_index` (`UNIQUE(document_id, chunk_index)`), `section_title`, `page_ref`, `content`, `metadata` (JSONB), `embedding vector(1024)`.
- Index HNSW đã được tạo sẵn với `vector_cosine_ops`.
- Chỉ tài liệu có `approved_at IS NOT NULL AND withdrawn_at IS NULL` mới được truy xuất qua `app.repositories.knowledge_repo.search_chunks_by_vector(conn, query_embedding, top_k=5)`.
- Guardrail bắt buộc cho `DrugQARAGEngine`:
  - Câu hỏi xin kê đơn, đổi liều, ngừng thuốc, hoặc tình huống cá nhân hóa → trả `outcome="REFER_PHARMACIST"`.
  - Không có chunk đạt ngưỡng độ tương đồng → trả `outcome="NO_EVIDENCE"`.
  - Luôn đính kèm `citations` và `disclaimer` khi trả `outcome="ANSWERED"`.
