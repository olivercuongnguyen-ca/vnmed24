"""Windows-only loopback companion to the Docker API."""
import hmac
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from starlette.concurrency import run_in_threadpool
from app.demo import ROOT
from app.demo.photo import extract_page, gate, reader, LIMIT
from app.demo.model import encoder, _load, BGE, HASHES
from threading import Lock
import gc
from app.demo.dav_vectors import nearby
from app.demo.dav_terms import split_package
from vlm.local import LOCAL, MODEL, PROJECTOR

inference = Lock()
TOKEN = (ROOT / ".local/main/service_token").read_text().strip()


def authorize(x_service_token: str = Header("")):
    if not TOKEN or not hmac.compare_digest(TOKEN, x_service_token):
        raise HTTPException(401)


app = FastAPI(dependencies=[Depends(authorize)], docs_url=None, redoc_url=None, openapi_url=None)


@app.get("/ready")
def ready():
    files = [LOCAL / MODEL, LOCAL / PROJECTOR, LOCAL / "bin/llama-server.exe"]
    return {"vlm": all(f.is_file() for f in files), "embedding": all((BGE/f).is_file() for f in HASHES)}


@app.post("/embed")
def embed(items: list[str]):
    if not 1 <= len(items) <= 10 or any(len(x)>12000 for x in items):
        raise HTTPException(422)
    with inference:
        reader.close()
        return encoder().embed_batch(items).tolist()


@app.post("/nearby")
def names(items: list[str]):
    with inference:
        reader.close()
        return nearby(items[0])


def read(raw):
    with inference:
        _load.cache_clear()
        gc.collect()
        try:
            return extract_page(raw)
        except HTTPException as e:
            if e.status_code!=503:
                raise
            reader.close()
            return extract_page(raw)


@app.post("/extract")
async def parse(request: Request):
    if not gate.acquire(False):
        raise HTTPException(429)
    try:
        raw = await request.body()
        if len(raw)>LIMIT:
            raise HTTPException(413)
        rows = await run_in_threadpool(read, raw)
        result = []
        for i,r in enumerate(rows,1):
            _, qty, unit = split_package(r.get("package_count",""))
            result.append(dict(position=i,drug_name=r["drug_name"] or None,strength=r["strength"] or None,
                               dosage_form=r["form"] or None,route=r.get("route"),quantity=qty,
                               unit=unit or None,unreadable_fields=["verify"] if r["uncertain"] else []))
        return result
    finally:
        gate.release()

