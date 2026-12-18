"""Turn glyphs in visual order into logical-order Unicode Bangla."""
import re
import unicodedata
from glyphmap import GLYPHS, REPH

PRE = "িেৈ"  # vowel signs drawn before their consonant cluster
CONS = "কখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহৎ"  # ড়/ঢ়/য় are base + nukta after NFC
# one consonant cluster: C (+nukta) ( ্ C )*  optionally followed by ya/ba-phala (already "্য"/"্ব")
CLUSTER = re.compile(f"[{CONS}]়?(?:্[{CONS}]়?)*")


class Unknown(Exception):
    pass


def glyphs_to_text(gids):
    out = []
    for g in gids:
        if g not in GLYPHS:
            raise Unknown(g)
        out.append(GLYPHS[g])
    return reorder("".join(out))


def _cluster_start(s, end):
    """Index where the consonant cluster ending at `end` (exclusive) starts."""
    j = end
    while True:
        if j > 0 and s[j - 1] == "়":
            j -= 1
        if j > 0 and s[j - 1] in CONS:
            j -= 1
        else:
            return end if j == end else j
        if j > 1 and s[j - 1] == "্" and s[j - 2] in CONS + "়":
            j -= 1
            continue
        return j


def reorder(s):
    s = unicodedata.normalize("NFC", s)
    # 1. reph is drawn after its base cluster: move it in front of that cluster
    while REPH in s:
        i = s.index(REPH)
        j = _cluster_start(s, i)
        s = s[:j] + "র্" + s[j:i] + s[i + 1:]
    # 2. pre-base vowel signs: move after the cluster that follows them
    out, i = [], 0
    while i < len(s):
        ch = s[i]
        if ch in PRE:
            m = CLUSTER.match(s, i + 1)
            if m:
                cluster = m.group(0)
                # reph moved in step 1 sits in front of the cluster already ("র্" + C...)
                out.append(cluster)
                i = m.end()
                nxt = s[i] if i < len(s) else ""
                if ch == "ে" and nxt == "া":
                    out.append("ো"); i += 1
                elif ch == "ে" and nxt == "ৗ":
                    out.append("ৌ"); i += 1
                else:
                    out.append(ch)
                continue
        out.append(ch)
        i += 1
    s = "".join(out)
    s = s.replace("্র্র", "্র")  # doubled ra-phala typo in the source
    # precomposed ড় ঢ় য় → canonical (NFC keeps them decomposed: base + nukta)
    return unicodedata.normalize("NFC", s)
