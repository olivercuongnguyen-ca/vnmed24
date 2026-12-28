"""Offline extraction of DTQGVN II. Keep raw page text for audit."""
import hashlib
import json
from pathlib import Path
import re
import sys

import pypdfium2 as pdf


def extract(path, dest):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    with pdf.PdfDocument(str(path)) as doc, dest.open("w",encoding="utf8") as out:
        if len(doc)!=1668:
            raise ValueError("Expected the complete second edition")
        for n, page in enumerate(doc,1):
            tp=page.get_textpage()
            raw=tp.get_text_bounded()
            tp.close()
            page.close()
            lines=[s.strip() for s in raw.splitlines() if s.strip()]
            clean="\n".join(s for s in lines if not re.search(r"DTQGVN\s*2",s)
                            and s!=str(n))
            out.write(json.dumps(dict(n=n,sha=digest,raw=raw,body=clean),ensure_ascii=False)+"\n")


if __name__=="__main__":
    extract(Path(sys.argv[1]),Path(sys.argv[2]))
