"""Exercise the watcher against an isolated temporary tree."""

from pathlib import Path
import json
import shutil
import subprocess
import sys
import tempfile
import time


def check():
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        scripts = root / "scripts"
        scripts.mkdir()
        out = root / "graphify-out"
        out.mkdir()
        shutil.copyfile(Path(__file__).with_name("graph.py"), scripts / "graph.py")
        shutil.copyfile(
            Path(__file__).resolve().parents[1] / "graphify-out/vis-network.min.js",
            out / "vis-network.min.js",
        )
        f = scripts / "first.py"
        g = scripts / "second.py"
        child = subprocess.Popen(
            [sys.executable, str(scripts / "graph.py"), "--watch"], cwd=root
        )

        def wait(symbol, path):
            for _ in range(90):
                if (out / "sources.json").exists():
                    manifest = json.loads((out / "sources.json").read_text())
                    nodes = json.loads((out / "graph.json").read_text(encoding="utf8"))[
                        "nodes"
                    ]
                    names = [n["label"] for n in nodes]
                    if (
                        path is None
                        and len(manifest) == 1
                        and not any("canary_" in n for n in names)
                    ):
                        return
                    if (
                        path is not None
                        and len(manifest) == 2
                        and "scripts/" + path.name in manifest
                        and symbol in names
                    ):
                        return
                time.sleep(0.5)
            raise RuntimeError(f"Missing update {symbol}")

        try:
            wait("", None)
            f.write_text("def canary_alpha(): pass")
            wait("canary_alpha()", f)
            f.write_text("def canary_beta(): pass")
            wait("canary_beta()", f)
            f.rename(g)
            wait("canary_beta()", g)
            g.unlink()
            wait("", None)
            print("Graph watch passed: add, edit, rename, delete")
        finally:
            child.terminate()
            child.wait(timeout=10)


if __name__ == "__main__":
    check()
