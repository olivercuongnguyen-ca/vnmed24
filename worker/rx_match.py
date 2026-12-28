import re
from .catalog import fold, strength
from .dav_terms import SALT, SYNONYMS, same_amount

# Only peel a standalone dose at the end. Embedded brand numbers stay intact.
DOSE = re.compile(
    r"(?<!\w)\d+(?:[.,]\d+)?\s*(?:mcg|[µμu]g|mg|g|ml|iu|%)"
    r"(?:\s*/\s*(?:\d+(?:[.,]\d+)?\s*)?(?:ml|g|l))?(?!\w)",
    re.I,
)


def clean(value):
    return " ".join(value.split())


def dose_key(value):
    return strength(value).replace("µg", "mcg").replace("μg", "mcg")


def single_dose(text):
    """Collapse only whitespace-separated copies, never a combination or ratio."""
    parts = list(DOSE.finditer(text))
    if not parts or DOSE.sub("", text).strip():
        return None
    if len({dose_key(p.group()) for p in parts}) == 1:
        return parts[0].group().lower()
    return None


def separate(name, stated):
    name, stated = clean(name), clean(stated)
    stated = single_dose(stated) or stated
    parts = list(DOSE.finditer(name))
    if not parts or parts[-1].end() != len(name):
        return name, stated, False
    prefix = name[: parts[0].start()].rstrip()
    embedded = single_dose(name[parts[0].start() :])
    if not prefix or not embedded or prefix.endswith(("+", "/", ";", ",")):
        return name, stated, False
    if (
        stated
        and dose_key(embedded) != dose_key(stated)
        and not same_amount(embedded, stated, SYNONYMS.get(fold(prefix)) == SALT)
    ):
        return name, stated, True
    return prefix, stated or embedded, False
