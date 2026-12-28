"""Local structural graph. Run with graphifyy 0.9.130, optionally --watch."""

import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import time
from urllib.request import urlopen

from graphify.build import build_from_json
from graphify.cluster import cluster
from graphify.export import to_html, to_json
from graphify.extract import extract

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "graphify-out"
DIRS = (
    "backend/app",
    "backend/migrations",
    "frontend/src",
    "frontend/e2e",
    "scripts",
    "vlm",
    "backend/mock_migrations",
    "tests",
)
VIS = "https://unpkg.com/vis-network@9.1.6/standalone/umd/vis-network.min.js"
DIGEST = "Ux6phic9PEHJ38YtrijhkzyJ8yQlH8i/+buBR8s3mAZOJrP1gwyvAcIYl3GWtpX1"


def inputs():
    return sorted(
        p
        for d in DIRS
        for p in (ROOT / d).rglob("*")
        if p.suffix in {".py", ".ts", ".tsx", ".js", ".sql", ".ps1"}
        and p.is_file()
        and p.resolve().is_relative_to(ROOT)
        and not any(
            part.startswith(".") or part == "node_modules"
            for part in p.relative_to(ROOT).parts
        )
    )


def library():
    asset = OUT / "vis-network.min.js"
    if not asset.exists():
        with urlopen(VIS, timeout=25) as response:
            raw = response.read()
    else:
        raw = asset.read_bytes()
    if base64.b64encode(hashlib.sha384(raw).digest()).decode() != DIGEST:
        raise ValueError("Unexpected vis-network asset")
    if not asset.exists():
        asset.write_bytes(raw)
    return raw.decode()


def generate(files):
    if not files:
        raise ValueError("No code files")
    data = extract(files, root=ROOT, cache_root=ROOT, parallel=False)
    graph = build_from_json(data, root=ROOT, directed=True, dedup=False)
    if not len(graph):
        raise ValueError("Keep last graph: empty extraction")
    groups = cluster(graph)
    labels = {
        k: " / ".join(
            dict.fromkeys(
                Path(graph.nodes[n].get("source_file") or "code").stem
                for n in sorted(group, key=graph.degree, reverse=True)
            )
        )[:65]
        for k, group in groups.items()
    }
    js = library()
    with tempfile.TemporaryDirectory(dir=OUT) as temp:
        target = Path(temp)
        to_json(graph, groups, str(target / "graph.json"))
        html = target / "graph.html"
        to_html(graph, groups, str(html), community_labels=labels)
        page, n = re.subn(
            '<script src="' + re.escape(VIS) + '"[^>]*></script>',
            lambda _: "<script>" + js + "\n</script>",
            html.read_text(encoding="utf8"),
        )
        if n != 1:
            raise ValueError("Unexpected renderer template")
        html.write_text(page, encoding="utf8")
        manifest = {
            p.relative_to(ROOT).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in files
        }
        (target / "sources.json").write_text(
            json.dumps(manifest, indent=2), encoding="utf8"
        )
        for name in ["graph.html", "graph.json", "sources.json"]:
            os.replace(target / name, OUT / name)
    print(
        f"Graph ready: {len(files)} files, {len(graph)} nodes, {graph.size()} edges",
        flush=True,
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--watch", action="store_true")
    options = parser.parse_args()
    os.chdir(ROOT)
    OUT.mkdir(exist_ok=True)
    last = None
    while True:
        try:
            files = inputs()
            current = [(p, p.stat().st_mtime_ns, p.stat().st_size) for p in files]
            if current != last:
                generate(files)
                last = current
        except Exception as exc:
            if not options.watch:
                raise
            print(exc, file=sys.stderr, flush=True)
            time.sleep(10)
        if not options.watch:
            break
        time.sleep(3)


if __name__ == "__main__":
    main()
