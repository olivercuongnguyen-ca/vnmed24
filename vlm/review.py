"""Static local review sheets, no external resources, scripts or automatic approval."""
from html import escape
import json
from .common import entries, read
from .infer import RESULTS
from .synthetic import BASE,PRIVATE


def sheet(split):
    html=['<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer">',
          """<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' file:; style-src 'unsafe-inline'">
          <style>body{background:#f5f7fa;color:#133349;font:16px system-ui;margin:3%}
          article{background:white;margin-bottom:2em;padding:1em;border-left:5px solid #157e83}
          img{max-width:48%;vertical-align:top} pre{white-space:pre-wrap} code{overflow-wrap:anywhere}
          </style>""","<h1>VNMED24 · Rà soát nội bộ · "+split+"</h1>",
          "<p>Chỉ dùng ảnh mô phỏng. Đối chiếu từng dòng, vùng nhạy cảm và số lượng. Không gửi ra ngoài.</p>"]
    for row in entries(BASE):
        if row["split"]!=split:
            continue
        key=row["id"]
        html.append(f'<article><h2>{escape(key)} · {escape(row["scenario"])}</h2>')
        html.append(f'<img loading="lazy" alt="Ảnh gốc" src="private/originals/{key}.png">')
        if split=="development":
            decision=RESULTS/"decisions"/(key+".json")
            if decision.exists():
                d=read(decision)
                if d["decision"]=="PENDING":
                    html.append(f'<img loading="lazy" alt="Ảnh đề xuất" src="results/review/{key}.png">')
                html.append('<p>'+escape(d["decision"])+' '+escape(", ".join(d["reasons"]))+'</p>')
                html.append('<code>'+escape(d.get("candidate_sha256",""))+'</code>')
        else:
            html.append("<details><summary>Khung và quyết định kỳ vọng</summary>")
            for kind in ["regions","decisions"]:
                html.append("<pre>"+escape(json.dumps(read(PRIVATE/kind/(key+".json")),ensure_ascii=False,indent=2))+"</pre>")
            html.append("</details>")
        for line in read(PRIVATE/"expected"/(key+".json"))["medications"]:
            html.append("<p>"+escape(" · ".join(str(line[field]) if line[field] is not None else "∅"
                        for field in ["line","drug_name","strength","form","quantity","unit","instructions"]))+"</p>")
        html.append("</article>")
    (BASE/(split+"-review.html")).write_text("\n".join(html),encoding="utf8")


if __name__=="__main__":
    for split in ["development","evaluation"]:
        sheet(split)
