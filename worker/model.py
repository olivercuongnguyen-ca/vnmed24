"""Pinned BGE-M3 dense inference, CPU only. Only setup() uses the network."""

import hashlib
import subprocess
import sys
from functools import lru_cache
from threading import Lock

import numpy as np

from . import LOCAL

BGE = LOCAL / "bge"
REV = "5617a9f61b028005a4858fdac845db406aefb181"
HASHES = {
    "Constant_7_attr__value": "cdf16f72c5d07b36484056e601ed9687f78477e5d85cee85a34f2406b7fb5906",
    "tokenizer.json": "6710678b12670bc442b99edc952c4d996ae309a7020c1fa0096dd245c2faf790",
    "model.onnx": "f84251230831afb359ab26d9fd37d5936d4d9bb5d1d5410e66442f630f24435b",
    "model.onnx_data": "1eebfb28493f67bba03ce0ef64bfdc7fc5a3bd9d7493f818bb1d78cd798416b4",
}


def verify(download=False):
    for name, expected in HASHES.items():
        path = BGE / name
        if download and not path.exists():
            BGE.mkdir(exist_ok=True, parents=True)
            subprocess.run(
                [
                    "curl.exe",
                    "-fsSL",
                    "--retry",
                    "4",
                    "-o",
                    str(path),
                    f"https://huggingface.co/BAAI/bge-m3/resolve/{REV}/onnx/{name}",
                ],
                check=True,
            )
        with path.open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != expected:
                raise ValueError(f"Invalid model asset: {name}")


class Dense:
    model_name = "BAAI/bge-m3"

    def __init__(self):
        import onnxruntime as ort
        from tokenizers import Tokenizer

        verify()
        self.tokens = Tokenizer.from_file(str(BGE / "tokenizer.json"))
        self.tokens.enable_truncation(max_length=512)
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = 4
        self.session = ort.InferenceSession(
            str(BGE / "model.onnx"), opts, providers=["CPUExecutionProvider"]
        )

    def embed_batch(self, texts):
        tokens = self.tokens.encode_batch(texts)
        width = max(len(t.ids) for t in tokens)
        fields = {
            "input_ids": "ids",
            "attention_mask": "attention_mask",
            "token_type_ids": "type_ids",
        }
        inputs = {}
        for spec in self.session.get_inputs():
            inputs[spec.name] = np.array(
                [
                    getattr(t, fields[spec.name]) + [0] * (width - len(t.ids))
                    for t in tokens
                ],
                dtype=np.int64,
            )
        output = self.session.run(None, inputs)[0]
        vectors = output[:, 0] if output.ndim == 3 else output
        norms = np.linalg.norm(vectors, axis=1, keepdims=True)
        if (
            vectors.shape != (len(tokens), 1024)
            or not np.isfinite(vectors).all()
            or not norms.all()
        ):
            raise ValueError("Invalid dense output")
        return vectors / norms

    def embed(self, text):
        return self.embed_batch([text])[0].tolist()


_lock = Lock()
_load = lru_cache(maxsize=1)(Dense)


def encoder():
    with _lock:
        return _load()


if __name__ == "__main__":
    if "--setup" in sys.argv:
        verify(download=True)
    print("BGE-M3 dimensions:", len(encoder().embed("Tra cứu thông tin thuốc")))
