"""Extract voters from the EC "ছবি ছাড়া" voter-list PDFs into CSV.

    .venv/bin/python -I extract.py <folder with the PDFs> <output folder>

Writes voters.csv, areas.csv and report.txt (validation + anything suspicious) to the output folder.
The output contains personal data: keep it inside the git-ignored data/ or scripts/import-voters/output/.
"""
import collections
import os
import csv
import glob
import os
import re
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # own modules (run with python -I)

from pdfglyphs import pages
from glyphmap import GLYPHS
from bangla import reorder

BN = "০১২৩৪৫৬৭৮৯"
TO_ASCII = str.maketrans(BN, "0123456789")
FNAME = re.compile(r"(\d{6})_com_(\d+)_(male|female)_without_photo_(\d+)_")
unknown = collections.Counter()
unknown_ctx = collections.defaultdict(list)


def line_text(gids):
    raw = []
    for g in gids:
        if g in GLYPHS:
            raw.append(GLYPHS[g])
        else:
            unknown[g] += 1
            raw.append(f"⟨{g}⟩")
    text = reorder("".join(raw))
    for g in {g for g in gids if g not in GLYPHS}:
        if len(unknown_ctx[g]) < 8:
            unknown_ctx[g].append(text)
    return re.sub(r"\s+", " ", text).strip()


def lines(glyphs):
    """Group upright glyphs (stream order) into text lines: [(y, x0, text)]."""
    out, cur, y0 = [], [], None
    for gid, x, y, size, upright in glyphs:
        if not upright:
            continue  # diagonal watermark
        if cur and abs(y - y0) > 3:
            out.append((y0, cur[0][1], line_text([g for g, _ in cur])))
            cur = []
        if not cur:
            y0 = y
        cur.append((gid, x))
    if cur:
        out.append((y0, cur[0][1], line_text([g for g, _ in cur])))
    return out


START = re.compile(rf"^([{BN}]+)\. ?নাম ?: ?(.*)$")
FIELD = re.compile(r"^(ভোটার নং|পিতা|মাতা|স্বামী|পেশা|ঠিকানা) ?: ?(.*)$")
JOB_DOB = re.compile(rf"^(.*?), ?জন্ম তারিখ ?: ?([{BN}]{{1,2}})/([{BN}]{{1,2}})/([{BN}]{{4}})\s*$")


def parse_file(path, report):
    m = FNAME.search(os.path.basename(path))
    area6, count, gender = m.group(1), int(m.group(2)), m.group(3)
    area = {"code": area6[-4:], "upazila_code": area6[:2], "gender": gender, "expected": count, "file": os.path.basename(path)}
    voters, rec, field = [], None, None

    def close():
        if rec:
            voters.append(rec)

    for no, glyphs in pages(path):
        ls = lines(glyphs)
        text = " | ".join(t for _, _, t in ls)
        # A box never continues on the next page: without this the next page's header line
        # (জেলা: … ভোটার এলাকার নাম: …) was glued onto the address of each page's last voter.
        field = None
        if no == 1 or not ls:
            continue  # cover (same data as the page-3 header) / blank page
        if no == 3:  # header cells of one row arrive joined without spaces
            flat = text.replace(" | ", " ")
            for key, rx in {
                "area_name": r"ভোটার এলাকার নাম ?: ?(.+?) ?ভোটার এলাকার নম্বর",
                "area_no": rf"ভোটার এলাকার নম্বর ?: ?([{BN}]+)",
                "ward": rf"ওয়ার্ড নম্বর \(ইউনিয়ন পরিষদের জন্য\) ?: ?([{BN}]+)",
                "union": r"ক্যাঃ বোঃ ?: ?(\S+)",
                "upazila": r"উপজেলা/থানা ?: ?(\S+)",
                "district": r"জেলা ?: ?(.+?) ?উপজেলা",
                "post_office": r"ডাকঘর ?: ?(.+?) ?পোষ্টকোড",
                "post_code": rf"পোষ্টকোড ?: ?([{BN}]+)",
                "published": rf"প্রকাশের তারিখ ?: ?([{BN}/]+)",
            }.items():
                mm = re.search(rx, flat)
                area[key] = mm.group(1).strip() if mm else None
                if not mm:
                    report.append(f"{area['file']}: header field {key} not found")
            for key in ("ward", "area_no", "post_code"):
                if area[key]:
                    area[key] = area[key].translate(TO_ASCII)
            if area["area_no"] and area["area_no"] != area["code"]:
                report.append(f"{area['file']}: header area {area['area_no']} != filename {area['code']}")
        for y, x, t in ls:
            s = START.match(t)
            if s:
                close()
                rec = {"serial": int(s.group(1).translate(TO_ASCII)), "name": s.group(2).strip(), "_page": no}
                field = "name"
                continue
            if rec is None:
                continue  # page header
            if re.match(rf"^[{BN}]+\.(\s|$)", t):
                # empty box of a removed voter: "২২৩৭." or "২২৬. মাইগ্রেট হয়েছে" / "… কর্তন করা হয়েছে"
                # (several in a row arrive as one line); not part of the previous voter's address
                field = None
                continue
            f = FIELD.match(t)
            if f:
                field = f.group(1)
                if field in rec:
                    report.append(f"{area['file']} p{no}: field {field} twice in #{rec['serial']}")
                rec[field] = f.group(2).strip()
                continue
            if re.fullmatch(rf"[{BN}]+", t) or "অফিসার" in t:
                continue  # page number / signature line
            if field:  # wrapped line
                rec[field] = (rec[field] + " " + t).strip()
    close()

    out = []
    for r in voters:
        v = {"area_code": area["code"], "gender": gender, "serial": r["serial"], "name": r.get("name", ""),
             "voter_no": "", "father": r.get("পিতা", ""), "mother": r.get("মাতা", ""), "husband": r.get("স্বামী", ""),
             "occupation": "", "dob": "", "address": r.get("ঠিকানা", "").lstrip("-, "), "page": r["_page"]}
        vn = r.get("ভোটার নং", "").replace(" ", "")
        if re.fullmatch(rf"[{BN}]{{12}}", vn):
            v["voter_no"] = vn.translate(TO_ASCII)
        else:
            report.append(f"{area['file']} #{r['serial']}: bad voter no {vn!r}")
        jd = JOB_DOB.match(r.get("পেশা", ""))
        if jd:
            v["occupation"] = jd.group(1).strip()
            d, mo, yr = (int(jd.group(i).translate(TO_ASCII)) for i in (2, 3, 4))
            v["dob"] = f"{yr:04d}-{mo:02d}-{d:02d}"
        else:
            report.append(f"{area['file']} #{r['serial']}: bad occupation/dob {r.get('পেশা')!r}")
        for k in ("name", "father", "mother", "address"):
            if k == "father" and not v["father"] and v["husband"]:
                continue
            if not v[k]:
                report.append(f"{area['file']} #{r['serial']}: empty {k}")
        out.append(v)

    # validation
    if len(out) != count:
        report.append(f"{area['file']}: {len(out)} voters, filename says {count}")
    serials = [v["serial"] for v in out]
    # gaps are normal (removed voters keep their numbers); duplicates or going backwards are not
    if any(b <= a for a, b in zip(serials, serials[1:])):
        report.append(f"{area['file']}: serials not increasing")
    area["serial_gaps"] = serials[-1] - len(serials) if serials else 0
    odd = re.compile(r"(?:^|[\s,(])[িেৈ]|[\uE000]|্(?![কখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহ])|⟨")
    for v in out:
        for k in ("name", "father", "mother", "husband", "occupation", "address"):
            if odd.search(v[k]):
                report.append(f"{area['file']} #{v['serial']}: odd text in {k}: {v[k]}")
    for v in out:
        if v["voter_no"] and not v["voter_no"].startswith(area6):
            report.append(f"{area['file']} #{v['serial']}: voter no {v['voter_no']} not in area {area6}")
    return area, out


def main(src, dst):
    os.makedirs(dst, exist_ok=True)
    report, areas, voters = [], [], []
    for path in sorted(glob.glob(os.path.join(src, "**", "*.pdf"), recursive=True)):
        a, vs = parse_file(path, report)
        areas.append(a)
        voters.extend(vs)
        print(f"{a['file']}: {len(vs)}/{a['expected']}", file=sys.stderr)

    seen = collections.Counter(v["voter_no"] for v in voters)
    report += [f"duplicate voter no {k} ×{n}" for k, n in seen.items() if k and n > 1]

    with open(os.path.join(dst, "voters.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(voters[0].keys()))
        w.writeheader()
        w.writerows(voters)
    keys = sorted({k for a in areas for k in a})
    with open(os.path.join(dst, "areas.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=keys)
        w.writeheader()
        w.writerows(areas)
    with open(os.path.join(dst, "report.txt"), "w", encoding="utf-8") as fh:
        fh.write(f"voters: {len(voters)}  files: {len(areas)}  issues: {len(report)}\n")
        fh.write("unknown glyphs: " + ", ".join(f"{g}×{n}" for g, n in unknown.most_common()) + "\n")
        for g, ctx in sorted(unknown_ctx.items()):
            fh.write(f"\n⟨{g}⟩:\n" + "\n".join("   " + c for c in ctx) + "\n")
        fh.write("\n" + "\n".join(report) + "\n")
    print(f"{len(voters)} voters, {len(report)} issues, unknown glyphs {dict(unknown)}", file=sys.stderr)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
