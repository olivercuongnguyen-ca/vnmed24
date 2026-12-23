"""FastAPI application entrypoint for VNMED24 v2."""
from fastapi import FastAPI

from app.api.v1.router import v1_router
from app.core.exceptions import register_exception_handlers

app = FastAPI(title="VNMED24", version="2.0.0")
register_exception_handlers(app)
app.include_router(v1_router)
