"""Deterministic ranking of signed chunks. Free text and scores stay local."""
from dataclasses import dataclass
import re
from rapidfuzz import fuzz

from app.dav import fold


# Additional consult-only spellings, independent of sales/catalog matching.
# https://pubchem.ncbi.nlm.nih.gov/compound/cephalexin (CID 27447)
ALIASES = {"cephalexin": "cefalexin", "cefalexin": "cephalexin"}


def word_match(name, text):
    return re.search(r"(?<!\w)" + re.escape(name) + r"(?!\w)", text)


def normalize_question(question):
    # Only repair common topic phrases. Never guess a medicine by edit distance.
    text = fold(question)
    for pattern, replacement in ((r"\bcong dungg\b", "cong dung"),
                                 (r"\bbao qu[a]?nr?\b", "bao quan"),
                                 (r"\btac dug phu\b", "tac dung phu"),
                                 (r"\bhdsd\b", "cach dung"),
                                 (r"\bchong (?:chinh|chi) dinh\b", "chong chi dinh"),
                                 (r"\bkhong duoc su dung\b", "khong duoc dung"),
                                 (r"\b(?:adr|tac dung (?:khong mong muon|ngoai y muon)|phan ung (?:phu|bat loi|co hai|khong mong muon))\b", "tac dung phu"),
                                 (r"\b(?:cat giu|cat o dau|luu tru)\b","bao quan"),
                                 (r"\bdung theo duong nao\b","dung duong nao"),
                                 (r"\b(?:dung voi muc dich gi|tri gi|chua gi)\b","cong dung")):
        text = re.sub(pattern, replacement, text)
    return text


def suggest_name(fragment, labels):
    """Rank verified spellings locally. A score never authorizes retrieval."""
    key = re.sub(r"[\s-]+", "", fold(fragment))
    if len(key)<3 or len(key)>250:
        return []
    scores={}
    for label,names in labels:
        for spelling in names:
            name=re.sub(r"[\s-]+","",spelling)
            if len(key)<5:
                score=80 if name.startswith(key) else 0
            else:
                score=fuzz.ratio(key,name,score_cutoff=75)
                if name.startswith(key):
                    score=max(score,78)
            if score:
                scores[label]=max(scores.get(label,0),round(score))
    ranked=sorted(scores,key=lambda name:(-scores[name],len(name),name))[:3]
    if len(ranked)>1 and scores[ranked[0]]>=90 and scores[ranked[0]]-scores[ranked[1]]>=8:
        ranked=ranked[:1]
    return [dict(ingredient=name,score=scores[name]) for name in ranked]


def match_names(query, labels):
    """Keep original indexed keys for the SQL overlap check, even on older KBs."""
    candidates = {}
    # Only ignore a lab analyte in an explicit test phrase, never a standalone drug name.
    query = re.sub(r"\bxet nghiem glucose\b", " ", query)
    spans = {}
    for label, names in labels:
        for name in names:
            aliases = {name}
            if name in ALIASES:
                aliases.add(ALIASES[name])
            matches = [m.span() for a in aliases if word_match(a,query)
                       for m in re.finditer(r"(?<!\w)"+re.escape(a)+r"(?!\w)",query)]
            if matches:
                candidates.setdefault(label, set()).update(aliases)
                spans.setdefault(label, []).extend(matches)
    # A full canonical salt or form disambiguates nested names only inside
    # that same phrase. Keep separate mentions and combinations ambiguous.
    if len(candidates)>1:
        for label in candidates:
            canonical = fold(label)
            if re.search(r"\bva\b|[+/]",canonical):
                continue
            hit = word_match(canonical, query)
            if hit and all(hit.start() <= a and b <= hit.end() and
                           (other == label or (a,b) != hit.span())
                           for other,items in spans.items() for a,b in items):
                return {label:candidates[label]}
    return candidates


# Controlled labels can be used in a normalized intent. Never export raw terms.
FOCUS = {
    "nhiệt độ bảo quản": ("storage", ("nhiet do", "tu lanh", "giu lanh", "dong lanh")),
    "sau khi mở": ("storage", ("sau khi mo", "da mo", "mo nap", "mo lo")),
    "ánh sáng": ("storage", ("anh sang", "anh nang")),
    "đường dùng": ("administration", ("duong dung", "dung duong nao", "duong nao")),
    "thời điểm dùng với bữa ăn": ("administration", ("truoc an", "sau an", "bua an", "luc doi")),
    "buồn ngủ": ("effects", ("buon ngu", "gay ngu")),
    "phù": ("effects", ("gay phu", "bi phu", "phu chan")),
    "buồn nôn": ("effects", ("buon non",)),
    "đau đầu": ("effects", ("gay dau dau",)),
    "đau dạ dày": ("effects", ("gay dau da day",)),
    "tiêu chảy": ("effects", ("tieu chay",)),
    "mất ngủ": ("effects", ("mat ngu",)),
    "hạ sốt": ("usage", ("ha sot", "tri sot", "chua sot")),
    "giảm đau": ("usage", ("giam dau", "tri dau")),
    "chóng mặt": ("effects", ("chong mat", "choang vang")),
    "phản ứng dị ứng": ("effects", ("di ung", "man ngua", "phat ban")),
    "phản ứng bất lợi": ("effects", ("phan ung bat loi", "tac dung khong mong muon")),
    "lái xe": ("warnings", ("lai xe", "van hanh may")),
}
ROUTES = {fold(label):label for label in ("truyền tĩnh mạch", "tiêm tĩnh mạch", "tiêm dưới da", "tiêm bắp", "đường uống", "đường trực tràng")}
FILLER = re.compile(
    r"\b(?:toi muon biet|doi voi nguoi benh|thong tin|cho toi hoi|thuoc nay|thuoc do|"
    r"nhu the nao|cua thuoc|duoc dung de lam gi|thuong dung de lam gi|dung cho muc dich gi|"
    r"chong chi dinh|chi dinh|cong dung|tac dung phu|tac dung|cach dung|cach uong|bao quan|"
    r"can luu y|luu y|than trong|tai lieu|trich dan|dan nguon|ten thuoc|nguon|phien ban|"
    r"cho biet|cho xem|hay neu|xin hoi|the nao|giup toi|nhan goc|hoat chat|"
    r"cua|toi|minh|la|gi|va|co|cho|thuoc|muc|phan|duoc|nao|ve|o|chung|chinh)\b"
)


@dataclass(frozen=True)
class Focus:
    terms: tuple[str, ...]
    labels: tuple[str, ...]
    routes: tuple[str, ...]


def focus(question, names):
    q = normalize_question(question)
    for name in sorted(names,key=len,reverse=True):
        q = re.sub(r"(?<!\w)" + re.escape(name) + r"(?!\w)", " ", q)
    clean = " ".join(re.findall(r"\w+",q))
    labels = tuple(label for label, (_, phrases) in FOCUS.items()
                   if any(word_match(phrase, clean) for phrase in phrases))
    terms = tuple(t for t in FILLER.sub(" ", clean).split()
                  if t not in {"trong", "khi", "noi", "nhu", "the"})
    return Focus(terms, labels, tuple(route for route in ROUTES if word_match(route, clean)))


def normalize(text):
    return " ".join(re.findall(r"\w+", fold(text)))


def rank(rows, target):
    """Rank within validated drug/topic boundaries; retain all rows for conflict checks."""
    keywords = set(target.terms)
    phrase = " ".join(target.terms)

    def key(row):
        content = normalize(row["content"])
        tokens = set(content.split())
        exact = bool(phrase and word_match(phrase, content))
        coverage = len(keywords & tokens) / max(1,len(keywords))
        concept = sum(any(word_match(p,content) for p in FOCUS[label][1])
                      for label in target.labels if FOCUS[label][0] == row["topic"])
        return (-int(exact), -concept, -coverage, -float(row["lexical"] or 0),
                int(row["part"] or 1), row["chunk_id"])

    return sorted(rows, key=key)


def select(rows, wanted):
    """One representative per topic first. Never let a late conflict hide below Top 5."""
    unique, sections, parts = [], {}, {}
    for row in rows:
        topic = row["topic"]
        section, part = row.get("section"), row.get("part")
        content = " ".join(row["content"].split())
        if any(old["topic"] == topic and " ".join(old["content"].split()) == content for old in unique):
            continue
        if topic in sections and (not section or sections[topic] != section or not part
                                  or not parts[topic] or part in parts[topic]):
            raise ValueError("Conflicting evidence")
        sections[topic] = section
        parts.setdefault(topic,set()).add(part)
        unique.append(row)
    leading = [next(row for row in unique if row["topic"] == topic)
               for topic in wanted if topic in sections]
    return leading + [row for row in unique if row not in leading]


def context(top, target):
    """Drop weak continuations when an entire focus is already covered."""
    if len(target.terms)<2:
        return top[:3]
    required = set(target.terms)
    matches = {r["chunk_id"] for r in top if required <= set(normalize(r["content"]).split())}
    covered = {r["topic"] for r in top if r["chunk_id"] in matches}
    return [r for r in top if r["topic"] not in covered or r["chunk_id"] in matches][:3]
