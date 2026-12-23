"""Factory resolving AI service providers based on AI_PROVIDER_MODE."""
from app.core.config import get_settings
from app.services.ai.interfaces import (
    DrugQARAGEngine,
    PartnerRecommender,
    PrescriptionDocumentReader,
)
from app.services.ai.mocks import (
    MockDrugQARAGEngine,
    MockPartnerRecommender,
    MockPrescriptionDocumentReader,
)


def get_prescription_reader() -> PrescriptionDocumentReader:
    mode = get_settings().ai_provider_mode
    if mode == "mock":
        return MockPrescriptionDocumentReader()
    raise NotImplementedError(f"AI_PROVIDER_MODE='{mode}' chưa có adapter PrescriptionDocumentReader thật.")


def get_partner_recommender() -> PartnerRecommender:
    mode = get_settings().ai_provider_mode
    if mode == "mock":
        return MockPartnerRecommender()
    raise NotImplementedError(f"AI_PROVIDER_MODE='{mode}' chưa có adapter PartnerRecommender thật.")


def get_drug_qa_engine() -> DrugQARAGEngine:
    mode = get_settings().ai_provider_mode
    if mode == "mock":
        return MockDrugQARAGEngine()
    raise NotImplementedError(f"AI_PROVIDER_MODE='{mode}' chưa có adapter DrugQARAGEngine thật.")
