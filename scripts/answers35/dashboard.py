"""Read-only playback, no DB credentials, model keys or generation endpoint."""
import json
from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import FileResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware
from metrics import compare

app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None)
app.add_middleware(TrustedHostMiddleware,allowed_hosts=["127.0.0.1","localhost"])
root=Path("/data")


@app.get("/")
def page():
    return FileResponse(Path(__file__).with_name("index.html"))


@app.get("/results")
def data():
    result=compare(root)
    records={}
    for version in ("before","after"):
        rows=json.loads((root/f"answers-{version}35.json").read_bytes())["rows"]
        for r in rows:
            record=records.setdefault(r["id"],dict(id=r["id"],kind=r["kind"],query=r["query"],
                                                    previous=r.get("previous_subject")))
            record[version]={k:r.get(k) for k in ("outcome","answer","refs","aligned","blocked_test","seconds")}
    return {**result,"cases":list(records.values())}
