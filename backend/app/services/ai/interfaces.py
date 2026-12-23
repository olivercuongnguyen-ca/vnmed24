"""Protocol interfaces decoupling backend workflows from AI model implementations."""
from typing import Protocol, runtime_checkable

from app.services.ai.contracts import (
    DrugQAInput,
    DrugQAResult,
    PartnerSuggestion,
    PrescriptionParseResult,
)


@runtime_checkable
class PrescriptionDocumentReader(Protocol):
    """Extract structured drug items from clear printed prescription images or PDFs."""

    def parse(self, content: bytes, mime_type: str) -> PrescriptionParseResult:
        ...


@runtime_checkable
class PartnerRecommender(Protocol):
    """Suggest nearby partner pharmacies when an internal medicine is out of stock."""

    def recommend(
        self,
        drug_name: str,
        *,
        lat: float | None = None,
        lng: float | None = None,
        limit: int = 3,
    ) -> list[PartnerSuggestion]:
        ...


@runtime_checkable
class DrugQARAGEngine(Protocol):
    """Answer general drug questions grounded in Dược Thư Quốc Gia Việt Nam."""

    def answer(self, payload: DrugQAInput) -> DrugQAResult:
        ...
