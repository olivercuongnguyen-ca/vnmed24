"""Run against local synthetic input only. No payloads enter the report."""

import argparse
import concurrent.futures as cf
import json
import math
import time
from collections import Counter
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, build_opener, ProxyHandler

parser = argparse.ArgumentParser()
parser.add_argument("synthetic", type=Path)
parser.add_argument("--port", default=8045, type=int)
parser.add_argument("--count", type=int, default=24)
args = parser.parse_args()
token = (
    (Path(__file__).resolve().parents[1] / ".local/main/service_token")
    .read_text()
    .strip()
)
raw = args.synthetic.read_bytes()
paths = ("extract", "nearby", "embed")


def task(i):
    name = paths[i % 3]
    data = (
        raw
        if name == "extract"
        else json.dumps(
            ["Paracetamol"] * (1 + i % 2 if name == "embed" else 1)
        ).encode()
    )
    req = Request(
        f"http://127.0.0.1:{args.port}/{name}",
        data=data,
        headers={
            "X-Service-Token": token,
            "Content-Type": "application/octet-stream"
            if name == "extract"
            else "application/json",
        },
    )
    start = time.monotonic()
    try:
        with build_opener(ProxyHandler({})).open(
            req, timeout={"nearby": 8, "embed": 45, "extract": 120}[name]
        ) as r:
            value = json.load(r)
        if name == "embed":
            assert len(value) == 1 + i % 2 and all(len(row) == 1024 for row in value)
        elif name == "nearby":
            assert (
                isinstance(value, dict)
                and value
                and all(isinstance(v, float) for v in value.values())
            )
        else:
            assert value and all("drug_name" in row for row in value)
        status = "200"
    except HTTPError as exc:
        status = str(exc.code)
    except Exception as exc:
        status = type(exc).__name__
    return name, status, time.monotonic() - start


if __name__ == "__main__":
    print("|Đồng thời|Tác vụ|Kết quả|p50 s|p95 s|Tổng yêu cầu/s cả nhóm|")
    print("|---|---|---|---|---|---|")
    for n in (1, 2, 4, 8):
        start = time.monotonic()
        with cf.ThreadPoolExecutor(n) as pool:
            rows = list(pool.map(task, range(args.count)))
        rate = len(rows) / (time.monotonic() - start)
        for name in paths:
            counts = Counter(s for p, s, t in rows if p == name)
            times = sorted(t for p, s, t in rows if p == name and s == "200")

            def quantile(q):
                return round(times[math.ceil(len(times) * q) - 1], 3) if times else "—"

            print(
                f"|{n}|{name}|{dict(counts)}|{quantile(0.5)}|{quantile(0.95)}|{rate:.2f}|",
                flush=True,
            )
    print("\nRecovery", [task(i)[1] for i in range(3)])
