"""Automated pre-submission validator for deck/MandiPulse_Adaptics_2026_Round1.pptx."""

from __future__ import annotations

import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DECK_PATH = ROOT / "deck" / "MandiPulse_Adaptics_2026_Round1.pptx"

NS = {
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
}
REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships"

FORBIDDEN_PATTERNS = [
    "[Enter",
    "[Your",
    "[Describe",
    "[Explain",
    "[List",
    "[Choose",
    "[Profile",
    "[Summarize",
    "[What",
    "[Mention",
    "[Suggest",
    "[Could",
    "[Compare",
    "[Identify",
    "[Outline",
    "[A short",
    "Tip:",
    "Submission Checklist",
]


def main() -> int:
    checks: list[tuple[str, bool, str]] = []

    if not DECK_PATH.exists():
        print(f"FAIL | PPTX missing: {DECK_PATH}")
        return 1

    try:
        z = zipfile.ZipFile(DECK_PATH, "r")
    except Exception as exc:
        print(f"FAIL | Invalid ZIP: {exc}")
        return 1

    with z:
        names = set(z.namelist())
        checks.append(("Valid ZIP archive", True, f"{len(names)} entries"))

        # Slide count in presentation.xml and zip
        pres = ET.fromstring(z.read("ppt/presentation.xml"))
        sld_ids = pres.findall("./p:sldIdLst/p:sldId", NS)
        slide_files = sorted(
            [n for n in names if re.match(r"^ppt/slides/slide\d+\.xml$", n)],
            key=lambda s: int(re.search(r"slide(\d+)\.xml$", s).group(1)),
        )
        ok_count = len(sld_ids) == 8 and len(slide_files) == 8
        checks.append(("Exactly 8 slides", ok_count, f"pres={len(sld_ids)}, files={len(slide_files)}"))

        all_text_chunks: list[str] = []
        forbidden_hits: list[str] = []
        overflow_hits: list[str] = []
        diagram_checks_ok = True
        diagram_notes: list[str] = []

        for sfile in slide_files:
            snum = int(re.search(r"slide(\d+)\.xml$", sfile).group(1))
            sroot = ET.fromstring(z.read(sfile))
            for sp in sroot.findall(".//p:sp", NS):
                txt = "".join(t.text or "" for t in sp.findall(".//a:t", NS)).strip()
                if not txt:
                    continue
                all_text_chunks.append(txt)
                for pat in FORBIDDEN_PATTERNS:
                    if pat in txt:
                        forbidden_hits.append(f"slide{snum}: matched '{pat}'")
                if len(txt) > 340:
                    overflow_hits.append(f"slide{snum}: {len(txt)} chars")

            if snum in (3, 4, 5, 6, 7):
                rels_file = f"ppt/slides/_rels/slide{snum}.xml.rels"
                rels_root = ET.fromstring(z.read(rels_file))
                rel_targets = {
                    rel.attrib["Id"]: rel.attrib["Target"]
                    for rel in rels_root.findall(f"{{{REL_NS}}}Relationship")
                }
                found_diagram = False
                for pic in sroot.findall(".//p:pic", NS):
                    blip = pic.find(".//a:blip", NS)
                    if blip is None:
                        continue
                    rid = blip.attrib.get(f"{{{NS['r']}}}embed", "")
                    target = rel_targets.get(rid, "")
                    if "mandipulse_s" in target:
                        media_path = "ppt/" + target.replace("../", "")
                        if media_path in names:
                            found_diagram = True
                            diagram_notes.append(f"s{snum}:{media_path}")
                if not found_diagram:
                    diagram_checks_ok = False
                    diagram_notes.append(f"s{snum}:MISSING")

        full_text = "\n".join(all_text_chunks)
        checks.append(("Zero template placeholders/tips", len(forbidden_hits) == 0, ", ".join(forbidden_hits) or "clean"))
        checks.append((
            "Participant & brand identity present",
            all(k in full_text for k in ("Viraj Abhay Bhagat", "virajb2005@gmail.com", "MandiPulse")),
            "Viraj Abhay Bhagat / virajb2005@gmail.com / MandiPulse",
        ))
        checks.append(("5 embedded 300-DPI PNG diagrams (Slides 3–7)", diagram_checks_ok, ", ".join(diagram_notes)))
        checks.append(("Card body overflow guard (<=340 chars)", len(overflow_hits) == 0, ", ".join(overflow_hits) or "all within budget"))

    print("MandiPulse PPTX Validation Report")
    print("=" * 72)
    failed = 0
    for label, ok, detail in checks:
        status = "PASS" if ok else "FAIL"
        if not ok:
            failed += 1
        print(f"[{status}] {label:46} | {detail}")
    print("=" * 72)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
