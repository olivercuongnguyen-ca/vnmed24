import os
from pathlib import Path
import httpx


def service_token():
    file = os.getenv("INTERNAL_SERVICE_TOKEN_FILE")
    return Path(file).read_text().strip() if file else os.getenv("INTERNAL_SERVICE_TOKEN","")


def call(path, *, data=None, items=None, timeout=20):
    url = os.getenv("LOCAL_AI_URL", "http://127.0.0.1:8045")
    if url not in {"http://127.0.0.1:8045","http://host.docker.internal:8045"}:
        raise ValueError("Only the local AI worker is supported")
    headers = {"X-Service-Token": service_token()}
    with httpx.Client(timeout=timeout, trust_env=False) as client:
        response = client.request("GET" if path=="ready" else "POST", url+"/"+path,
                                  headers=headers, content=data, json=items)
        response.raise_for_status()
        return response.json()


class LocalEncoder:
    model_name = "BAAI/bge-m3:5617a9f6"

    def embed(self, text):
        return call("embed",items=[text])[0]


def nearby(text):
    try:
        return call("nearby",items=[text])
    except (httpx.HTTPError,OSError,ValueError):
        return {}

