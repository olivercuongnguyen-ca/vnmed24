"""Run in the repo root. No provider key or live database is used."""
import json
from pathlib import Path
import subprocess
import sys

COMPOSE = ["docker", "compose", "-f", "compose.retrieval35.yaml"]
RUN = ["run", "--rm", "-T", "--no-deps", "preview", "python"]


def job(script,*args,data=None,baseline=False):
    command = COMPOSE.copy()
    if baseline:
        command += ["-f","-"]
        data = b"services:\n  preview:\n    image: vnmed24-retrieval35-baseline:93fc3d3\n    pull_policy: never\n"
    return json.loads(subprocess.check_output(command + RUN + ["/lab/"+script,*args], input=data))


if __name__ == "__main__":
    saved = Path(".local/baseline35.json")
    if saved.exists() and "--fresh" not in sys.argv:
        before = json.loads(saved.read_bytes())
    else:
        before = job("evaluate.py","--baseline",baseline=True)
        saved.parent.mkdir(exist_ok=True)
        saved.write_text(json.dumps(before),encoding="ascii")
    after = job("evaluate.py","--replay",data=json.dumps(before).encode())
    report = job("score.py", data=json.dumps([before,after]).encode())
    Path(__file__).with_name("results.json").write_text(json.dumps(report,indent=1)+"\n",encoding="ascii")
    print(json.dumps(report["scores"],indent=2))
