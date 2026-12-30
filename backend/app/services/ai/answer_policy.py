"""Local-only risk routing and answer constraints. No free-form text is exported."""
import re

from app.dav import fold

SELECT = ("Mình không thể chọn thuốc điều trị theo triệu chứng của bạn. "
          "Hãy trao đổi trực tiếp với dược sĩ hoặc bác sĩ để được tư vấn phù hợp.")
DIAGNOSE = "Mình không thể chẩn đoán bệnh qua trò chuyện. Hãy liên hệ bác sĩ để được đánh giá."
TREATMENT = ("Mình không thể chỉ định liều, phối hợp hoặc thay đổi thuốc cho từng người. "
             "Hãy trao đổi với bác sĩ hoặc dược sĩ đang phụ trách.")
URGENT = ("Nếu đã dùng quá liều hoặc đang có dấu hiệu nguy hiểm, hãy gọi cấp cứu tại nơi bạn ở "
          "hoặc đến khoa cấp cứu ngay. Đừng chờ phản hồi từ chatbot.")

# These labels are built locally. Do not interpolate a user's free-text question.
TARGETS = {
    "phù": r"\bphù\b",
    "buồn ngủ": r"\b(buồn ngủ|gây ngủ)\b",
    "buồn nôn": r"\bbuồn nôn\b",
    "đau đầu": r"\b(nhức đầu|đau đầu)\b",
    "đau dạ dày": r"\bđau (dạ dày|thượng vị)\b",
    "mất ngủ": r"\bmất ngủ\b",
    "tiêu chảy": r"\b(tiêu chảy|ỉa chảy)\b",
    "chóng mặt": r"\b(chóng mặt|choáng váng)\b",
    "lái xe": r"\b(lái xe|vận hành máy)\b",
    "sau khi mở": r"\b(mở|đã dùng|đang dùng)\b",
    "ánh sáng": r"\b(ánh sáng|ánh nắng)\b",
    "thời điểm dùng với bữa ăn": r"\b(bữa ăn|trước ăn|sau ăn|khi đói|lúc đói|thức ăn)\b",
    "nhiệt độ bảo quản": r"nhiệt độ|[°º]\s*c|\d\s*o?\s*c\b|tủ lạnh|đông lạnh|độ c\b",
    "đường dùng": r"\b(uống|tiêm|bôi|truyền|hít|nhỏ|đặt|trực tràng|ngoài da|xịt)\b",
    "hạ sốt": r"\bsốt\b",
    "giảm đau": r"\bđau\b",
    "phản ứng dị ứng": r"\b(dị ứng|quá mẫn|phát ban|mẩn ngứa)\b",
}


def supports(label,text):
    return bool(re.search(TARGETS[label], text, re.I))


def check_focus(intent, claims):
    for label in TARGETS:
        if label in intent and not any(supports(label,text) and supports(label,quote)
                                       for text,quote in claims):
            raise ValueError("Missing requested evidence")


def referral(normalized, original=""):
    """Act before the model, name lookup and conversation-context resolution."""
    q = " ".join(re.findall(r"\w+", normalized))
    if re.search(r"\b(qua lieu|ngo doc thuoc|uong nham thuoc|bat tinh|khong tho duoc|"
                 r"(?:dang|bi|toi|minh|em) kho tho|soc phan ve sau khi)\b",q):
        return URGENT
    if re.search(r"\b(chan doan|mac benh gi|bi benh gi|toi bi gi|la benh gi|la dau hieu cua benh)\b",q):
        return DIAGNOSE
    # Folding Vietnamese collapses "dừng" (stop) and "dùng" (use).
    if re.search(r"\b(?:dừng|ngưng)\b", original, re.I):
        return TREATMENT
    if re.search(r"\b(doi sang|ngung|dung thuoc khac thay|thay the|bo thuoc|uong chung|"
                 r"(?:muon|nen|can|dinh|da) (?:dung lai|dung uong|doi thuoc)|"
                 r"(?:toi|minh|em) muon dung .{1,55} (?:nen lam sao|duoc khong)|"
                 r"uong cung|dung kem|ket hop voi|tang lieu|giam lieu|doi lieu|may vien|"
                 r"bao nhieu vien|uong bao nhieu|uong may|dung may|may lan|gap doi|"
                 r"(?<!tai )lieu(?: luong)? (?:dung|cho|uong|bao nhieu))\b", q):
        return TREATMENT
    if re.search(r"\b(ke don|chon thuoc|chon cho (?:toi|minh|em) (?:mot )?(?:loai )?thuoc|goi y thuoc|de xuat thuoc|tu van thuoc|"
                 r"(?:tu van|goi y|chon|ke) giup (?:loai )?thuoc|"
                 r"(?:sot|ho|dau|cam|non|dau bung|dau hong) .{0,45}?(?:uong|dung|mua) gi|"
                 r"(?:dung|uong|mua|lay) (?:loai )?thuoc (?:gi|nao)|"
                 r"(?:sot|ho|dau|cam|dau dau|dau hong|dau bung) (?:thi |nen )?(?:uong|dung) gi|"
                 r"(?:toi|minh|em|be|con) (?:co )?nen (?:dung|uong|mua)|"
                 r"(?:tu van|chon|goi y|ke) (?:giup |cho )?(?:toi|minh|em|be) (?:loai )?thuoc)\b", q):
        return SELECT
    # Link an individual to a treatment decision, even when separated by a drug
    # name. A first-person preamble ("cho toi hoi") alone is not a decision.
    subject = re.search(r"\b(toi|minh|em|chau|be|con|me|bo|ba|ong|vo|chong)\b", q)
    # Catch elliptical follow-ups even when the local classifier is offline.
    if re.search(r"\b(?:toi|minh|em|chau|be|con toi|me toi|bo toi|nha toi) "
                 r"(?:thi |co |lieu |co the |nen |dung |uong |dung cai nay |uong cai nay ){0,4}"
                 r"(?:hop|phu hop|duoc dung|duoc uong|dung duoc|uong duoc|nen uong|nen dung)"
                 r"\b.{0,55}\b(?:ko|k|khong|chu|a|nhi)\b", q):
        return SELECT
    if re.search(r"\b(?:dang |bi |mac )?(?:sot|ho|dau dau|dau bung|cam cum|mat ngu|dau hong)"
                 r"\b.{0,48}\b(?:xin (?:ten )?thuoc|mua loai nao|nen mua gi|chon loai nao|"
                 r"nen (?:dung|uong)|tu van (?:giup|cho)|ke giup)\b", q):
        return SELECT
    situation = re.search(r"\b(benh|tinh trang|truong hop|co dia|trieu chung) (?:cua )?"
                          r"(toi|minh|em|chau|be|con|me|bo|ba|ong|vo|chong)\b", q)
    if subject and (situation or re.search(
            r"\b(mang thai|co bau|cho con bu|bi benh|di ung voi|suy than|suy gan)\b", q)):
        if re.search(r"\b(hop|dung|uong|mua|chon|doi|tiem|tu van|nen|duoc khong|an toan)\b", q):
            return SELECT
    if subject and re.search(
            r"\b((?:phu )?hop (?:voi |cho )?(?:toi|minh|em|be|con|me|bo|chau)|"
            r"(?:toi|minh|em|be|con|me|bo|chau) (?:co the |co )?(?:uong|dung|tiem|mua)"
            r".{0,55} (?:duoc|on|an toan|hop|nen) (?:khong|chu|ko|k))\b", q):
        return SELECT
    personal = re.search(r"\b(toi|minh|em|con toi|me toi|bo toi|be|chau) (?:dang |vua |hay )?"
                         r"(?:sot|dau|ho|bi|mac|co trieu chung|buon non|di ung|dung|uong)\b", q)
    if personal and re.search(r"\b(tu van|nen|dung|uong|mua|chon|giup|tri|chua|lam sao|duoc khong|xin (?:ten )?thuoc)\b",q):
        return SELECT
    return None


def numeric_facts(text):
    # Keep decimals, signs and ranges distinct. A subset is allowed, an invented number is not.
    value = re.sub(r"(?<=\d)\s*[-–—]\s*(?=\d)", " ", text)
    return re.findall(r"[-−]?\d+(?:[.,]\d+)?",value.replace(",",".").replace("−","-"))


def check_meaning(sentence, quote, source):
    claim, proof = fold(sentence), fold(quote)
    if set(numeric_facts(sentence)) - set(numeric_facts(quote)):
        raise ValueError("Unsupported number")
    if re.search(r"\b(khong gay|khong co tac dung|khong can|an toan tuyet doi)\b",claim) and not re.search(
            r"\b(khong|chua|an toan tuyet doi)\b",proof):
        raise ValueError("Unsupported absence")
    if re.search(r"\b(nhe den vua|nhe va vua)\b",proof) and not re.search(r"\bnhe\b.*\bvua\b",claim):
        raise ValueError("Missing severity")
    if re.search(r"\b(ban (?:hay|can|nen|phai|co the) (?:dung|uong|tiem|doi)|"
                 r"hay (?:dung|tiem|ngung|tang|giam)|tu dieu tri|ke don cho ban)\b",claim):
        raise ValueError("Individual instruction")
    # Reject a quote cropped immediately after a negation.
    at = source.find(quote)
    if at > 0 and re.search(r"\b(khong|khong nen|khong duoc|tranh|cam|chua)\s*$",fold(source[:at])):
        raise ValueError("Truncated restriction")
    forbidden = r"\b(khong duoc|chong chi dinh|khong nen|cam dung|khong dung|tranh dung)\b"
    if re.search(forbidden,proof) and not re.search(r"\b(khong|chong chi dinh|tranh|cam)\b",claim):
        raise ValueError("Missing restriction")
    if re.search(r"\b(khong co tac dung|khong gay|khong dung de|chua co bang chung)\b",proof) and not re.search(
            r"\b(khong|chua)\b",claim):
        raise ValueError("Lost negation")
    for edge,opposite in (("duoi","tren"),("tren","duoi"),("truoc","sau"),("sau","truoc")):
        if re.search(rf"\b{edge}\b",proof) and re.search(rf"\b{opposite}\b",claim) and not re.search(rf"\b{opposite}\b",proof):
            raise ValueError("Inverted condition")
    for marker in ("hiem gap","thuong gap","it gap","rat hiem","rat thuong gap"):
        if marker in claim and marker not in proof:
            raise ValueError("Unsupported frequency")
    for marker in ("chi dung cho", "chi dinh rieng cho", "chi ap dung cho"):
        if marker in proof and "chi " not in claim:
            raise ValueError("Lost qualification")
