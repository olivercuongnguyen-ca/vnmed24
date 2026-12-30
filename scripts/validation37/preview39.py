"""Read-only local consult preview. No session creation or review routes."""
from fastapi import Depends, FastAPI, Request
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from starlette.middleware.trustedhost import TrustedHostMiddleware
from app.api.v1.chat import router
from app.api.deps import require_role
from app.core.db import engine
from app.core.exceptions import register_exception_handlers

with engine.connect() as db:
    if db.scalar(text("show transaction_read_only"))!="on":
        raise RuntimeError("Preview requires a read-only connection")
app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None)
app.add_middleware(TrustedHostMiddleware,allowed_hosts=["127.0.0.1"])
register_exception_handlers(app)

@app.middleware("http")
async def local_only(request:Request,call_next):
    if request.method=="POST" and request.headers.get("origin")!="http://127.0.0.1:13039":
        return Response(status_code=403)
    response=await call_next(request)
    response.headers["Cache-Control"]="no-store"
    response.headers["X-Frame-Options"]="DENY"
    return response

app.include_router(router,prefix="/api/v1")
app.mount("/assets",StaticFiles(directory="/web39"),name="assets")

@app.get("/session")
def session(user=Depends(require_role("BUYER","PHARMACIST"))):
    return {"authenticated":True}

@app.get("/consult")
def consult():
    return FileResponse("/web39/index.html")
