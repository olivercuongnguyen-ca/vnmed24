"""Aggregate API v1 router."""
from fastapi import APIRouter

from app.api.v1 import chat, health, orders, pharmacist, sessions, medicines, prescriptions, knowledge

v1_router = APIRouter(prefix="/api/v1")
v1_router.include_router(health.router)
v1_router.include_router(sessions.router)
v1_router.include_router(orders.router)
v1_router.include_router(pharmacist.router)
v1_router.include_router(chat.router)

v1_router.include_router(medicines.router)
v1_router.include_router(prescriptions.router)
v1_router.include_router(knowledge.router)
