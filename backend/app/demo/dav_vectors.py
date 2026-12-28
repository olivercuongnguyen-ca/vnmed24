"""Local dense index of published DAV names. Never index conversations or image data."""
import logging
from functools import lru_cache

import numpy as np

from . import LOCAL
from .model import REV, encoder

INDEX = LOCAL / "dav-names.npz"
log = logging.getLogger(__name__)


def build():
    from .catalog import catalog
    model = encoder()
    names = sorted({r["name"] for r in catalog()}, key=lambda v: (len(v), v))
    batches = []
    for i in range(0, len(names), 32):
        batches.append(model.embed_batch(names[i:i+32]))
        if i % 1024 == 0:
            print(i, len(names), flush=True)
    tmp = INDEX.with_suffix(".tmp.npz")
    np.savez(tmp, revision=REV, names=names, vectors=np.vstack(batches).astype(np.float16))
    tmp.replace(INDEX)
    print("Indexed", len(names), flush=True)


@lru_cache(maxsize=1)
def load():
    with np.load(INDEX, allow_pickle=False) as data:
        if data["revision"].item() != REV:
            raise ValueError("Rebuild DAV index for this encoder")
        return data["names"].tolist(), data["vectors"].astype(np.float32)


def nearby(text):
    if not INDEX.exists():
        return {}
    try:
        names, vectors = load()
        scores = vectors @ np.asarray(encoder().embed(text), dtype=np.float32)
        return {names[i]: float(scores[i]) for i in scores.argsort()[:-41:-1]}
    except Exception as exc:
        log.warning("DAV vector search unavailable: %s", type(exc).__name__)
        return {}


if __name__ == "__main__":
    build()
