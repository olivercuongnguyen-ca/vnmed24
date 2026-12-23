"""Deterministic mock implementations of AI interfaces for parallel FE/BE development."""
from app.services.ai.contracts import (
    DrugQACitation,
    DrugQAInput,
    DrugQAResult,
    ExtractedDrugItem,
    PartnerSuggestion,
    PrescriptionParseResult,
)

_REFER_KEYWORDS = (
    "kê đơn",
    "đổi liều",
    "tăng liều",
    "giảm liều",
    "thay thuốc",
    "tự ngưng",
    "dừng thuốc",
    "phụ nữ mang thai",
    "cho con bú",
)

_DEFAULT_DISCLAIMER = (
    "Thông tin chỉ mang tính tham khảo từ Dược Thư Quốc Gia Việt Nam (dữ liệu mô phỏng), "
    "không thay thế chẩn đoán hoặc chỉ định của bác sĩ/dược sĩ."
)


class MockPrescriptionDocumentReader:
    def parse(self, content: bytes, mime_type: str) -> PrescriptionParseResult:
        return PrescriptionParseResult(
            items=[
                ExtractedDrugItem(
                    drug_name="Paracetamol 500mg",
                    dosage="500mg",
                    quantity=10,
                    unit="viên",
                    confidence=0.98,
                    raw_text="Paracetamol 500mg - SL: 10 viên",
                ),
                ExtractedDrugItem(
                    drug_name="Vitamin C 500mg",
                    dosage="500mg",
                    quantity=10,
                    unit="viên",
                    confidence=0.95,
                    raw_text="Vitamin C 500mg - SL: 10 viên",
                ),
            ],
            warnings=["Mock parser đang bật (AI_PROVIDER_MODE=mock)."],
            raw_metadata={"mime_type": mime_type, "byte_size": len(content), "provider": "mock"},
        )


class MockPartnerRecommender:
    def recommend(
        self,
        drug_name: str,
        *,
        lat: float | None = None,
        lng: float | None = None,
        limit: int = 3,
    ) -> list[PartnerSuggestion]:
        suggestions = [
            PartnerSuggestion(
                partner_id=1,
                name="Nhà thuốc Đối tác Minh Châu",
                phone="028-3822-0001",
                address="12 Nguyễn Huệ",
                district="Quận 1",
                distance_km=1.2,
            ),
            PartnerSuggestion(
                partner_id=2,
                name="Nhà thuốc Đối tác An Khang Mẫu",
                phone="028-3822-0002",
                address="45 Lê Văn Sỹ",
                district="Quận 3",
                distance_km=2.5,
            ),
            PartnerSuggestion(
                partner_id=3,
                name="Nhà thuốc Đối tác Bình An",
                phone="028-3822-0003",
                address="88 Phan Xích Long",
                district="Phú Nhuận",
                distance_km=3.4,
            ),
        ]
        return suggestions[: max(0, limit)]


class MockDrugQARAGEngine:
    def answer(self, payload: DrugQAInput) -> DrugQAResult:
        lowered = payload.query.strip().lower()
        if any(keyword in lowered for keyword in _REFER_KEYWORDS):
            return DrugQAResult(
                outcome="REFER_PHARMACIST",
                answer=(
                    "Câu hỏi liên quan đến kê đơn hoặc điều chỉnh liều dùng cá nhân hóa. "
                    "Hệ thống không được phép tự ý tư vấn; vui lòng liên hệ dược sĩ VNMED24."
                ),
                citations=[],
                disclaimer=_DEFAULT_DISCLAIMER,
            )

        if any(term in lowered for term in ("paracetamol", "vitamin c", "bảo quản", "công dụng")):
            return DrugQAResult(
                outcome="ANSWERED",
                answer=(
                    "Đây là câu trả lời mô phỏng dựa trên mục thông tin chung từ "
                    "Dược Thư Quốc Gia Việt Nam. Bảo quản thuốc ở nơi khô ráo, thoáng mát, "
                    "tránh ánh sáng trực tiếp và để xa tầm tay trẻ em."
                ),
                citations=[
                    DrugQACitation(
                        chunk_id=1,
                        document_title="Dược Thư QG - Tài liệu mô phỏng",
                        section_title="Bảo quản & Thông tin chung",
                        page_ref="tr. 12",
                        similarity_score=0.91,
                    )
                ],
                disclaimer=_DEFAULT_DISCLAIMER,
            )

        return DrugQAResult(
            outcome="NO_EVIDENCE",
            answer=(
                "Chưa tìm thấy bằng chứng phù hợp trong kho tài liệu Dược Thư Quốc Gia Việt Nam "
                "đã được duyệt để trả lời câu hỏi này."
            ),
            citations=[],
            disclaimer=_DEFAULT_DISCLAIMER,
        )
