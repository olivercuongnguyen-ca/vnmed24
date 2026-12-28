"""Create private review material only. Never approve or publish OCR output."""
import hashlib
import json
import os
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

os.environ["OMP_THREAD_LIMIT"] = "1"
ROOT = Path(__file__).resolve().parents[1]
LOCAL = ROOT
OUT = ROOT / ".local" / "dtqg"
import PIL.Image
import tesserocr
import pypdfium2 as pdf


def init(files):
    global docs, ocr
    docs = [pdf.PdfDocument(p) for p in files]
    ocr = tesserocr.PyTessBaseAPI(path=str(LOCAL / ".local/vlm"), lang="vie", psm=6)


def recognize(image):
    ocr.SetImage(image)
    return ocr.GetUTF8Text().strip()


def process(task):
    vol, num, digest = task
    dest = OUT / f"{vol}-{num:04}.json"
    if dest.exists() and json.loads(dest.read_text(encoding="utf8"))["sha256"] == digest:
        return
    page = docs[vol - 1][num - 1]
    im = page.render(scale=1480 / page.get_width()).to_pil().convert("L")
    page.close()
    w, h = im.size
    header = recognize(im.crop((0, 0, w, int(h * .055))))
    columns = [recognize(im.crop((x, int(h * .052), y, h))) for x,y in ((0,w//2),(w//2,w))]
    tmp = dest.with_suffix(".tmp")
    tmp.write_text(json.dumps(dict(volume=vol, page=num, sha256=digest, header=header,
                                   columns=columns), ensure_ascii=False), encoding="utf8")
    tmp.replace(dest)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    files = sorted((LOCAL / "dataset").glob("Duoc-thu-quoc-gia-viet-nam-2022-quyen-*.pdf"))
    if len(files) != 2:
        raise ValueError("Expected both volumes")
    tasks = []
    for v, p in enumerate(files,1):
        with p.open("rb") as src:
            digest = hashlib.file_digest(src,"sha256").hexdigest()
        doc = pdf.PdfDocument(p)
        tasks.extend((v,n,digest) for n in range(1,len(doc)+1))
        doc.close()
    tasks.sort(key=lambda t:(t[1],t[0]))
    with ProcessPoolExecutor(max_workers=9,initializer=init,initargs=(files,)) as pool:
        for i,_ in enumerate(pool.map(process,tasks),1):
            if i%100==0 or i==len(tasks):
                print(i,len(tasks),flush=True)
