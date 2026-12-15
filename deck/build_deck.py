"""Build the official Adaptics 2026 Round 1 PPTX deck directly from the official template.

Zero third-party PPTX library dependencies: edits the OOXML package directly with
Python stdlib (zipfile + xml.etree.ElementTree) and Pillow (for PNG aspect ratio),
preserving 100% of the official MnM x Adaption x Adaptics master theme, logos,
dark charcoal textured background, golden vector curves, and rounded cards.
"""

from __future__ import annotations

import copy
import json
import re
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE_PPTX = ROOT / "assets" / "ADAPTIX_2026_Round_1_PPT_Template.pptx"
CONTENT_JSON = ROOT / "deck" / "slides_content.json"
DIAGRAMS_DIR = ROOT / "diagrams"
OUTPUT_PPTX = ROOT / "deck" / "MandiPulse_Adaptics_2026_Round1.pptx"

EMU_PER_INCH = 914400

NS = {
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "mc": "http://schemas.openxmlformats.org/markup-compatibility/2006",
    "mv": "urn:schemas-microsoft-com:mac:vml",
    "c": "http://schemas.openxmlformats.org/drawingml/2006/chart",
    "dgm": "http://schemas.openxmlformats.org/drawingml/2006/diagram",
    "o": "urn:schemas-microsoft-com:office:office",
    "v": "urn:schemas-microsoft-com:vml",
    "pvml": "urn:schemas-microsoft-com:office:powerpoint",
    "com": "http://schemas.openxmlformats.org/drawingml/2006/compatibility",
    "p14": "http://schemas.microsoft.com/office/powerpoint/2010/main",
    "p15": "http://schemas.microsoft.com/office/powerpoint/2012/main",
    "ahyp": "http://schemas.openxmlformats.org/drawingml/2018/hyperlinkcolor",
}
REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships"
CT_NS = "http://schemas.openxmlformats.org/package/2006/content-types"
IMG_REL_TYPE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image"

for prefix, uri in NS.items():
    ET.register_namespace(prefix, uri)


def qn(prefix: str, tag: str) -> str:
    return f"{{{NS[prefix]}}}{tag}"


def shape_text(sp: ET.Element) -> str:
    return "".join(t.text or "" for t in sp.findall(".//a:t", NS)).strip()


def shape_name(sp: ET.Element) -> str:
    nv = sp.find(".//p:cNvPr", NS)
    return nv.attrib.get("name", "") if nv is not None else ""


def set_shape_box(sp: ET.Element, *, y_in: float | None = None, h_in: float | None = None,
                  x_in: float | None = None, w_in: float | None = None) -> None:
    xfrm = sp.find("./p:spPr/a:xfrm", NS)
    if xfrm is None:
        return
    off = xfrm.find("a:off", NS)
    ext = xfrm.find("a:ext", NS)
    if off is not None:
        if x_in is not None:
            off.attrib["x"] = str(int(round(x_in * EMU_PER_INCH)))
        if y_in is not None:
            off.attrib["y"] = str(int(round(y_in * EMU_PER_INCH)))
    if ext is not None:
        if w_in is not None:
            ext.attrib["cx"] = str(int(round(w_in * EMU_PER_INCH)))
        if h_in is not None:
            ext.attrib["cy"] = str(int(round(h_in * EMU_PER_INCH)))


def set_shape_text(
    sp: ET.Element,
    text: str,
    *,
    font_pt: float = 10.5,
    bold: bool = False,
    color_hex: str = "E6E8EC",
    line_spacing_pct: int = 112000,
    space_after_pts: int = 200,
) -> None:
    tx_body = sp.find("p:txBody", NS)
    if tx_body is None:
        return

    body_pr = tx_body.find("a:bodyPr", NS)
    if body_pr is not None:
        body_pr.attrib["wrap"] = "square"
        body_pr.attrib["tIns"] = "18000"
        body_pr.attrib["bIns"] = "18000"
        body_pr.attrib["lIns"] = "18000"
        body_pr.attrib["rIns"] = "18000"
        body_pr.attrib["anchor"] = "t"
        for child in list(body_pr):
            if child.tag in (qn("a", "spAutoFit"), qn("a", "noAutofit"), qn("a", "normAutofit")):
                body_pr.remove(child)
        ET.SubElement(body_pr, qn("a", "noAutofit"))

    lst_style = tx_body.find("a:lstStyle", NS)
    for child in list(tx_body):
        if child.tag == qn("a", "p"):
            tx_body.remove(child)
    if lst_style is None:
        ET.SubElement(tx_body, qn("a", "lstStyle"))

    lines = [ln.strip() for ln in text.strip().split("\n") if ln.strip()]
    if not lines:
        lines = [""]

    sz_val = str(int(round(font_pt * 100)))
    for idx, line in enumerate(lines):
        p = ET.SubElement(tx_body, qn("a", "p"))
        ppr = ET.SubElement(p, qn("a", "pPr"), {"algn": "l"})
        ln_spc = ET.SubElement(ppr, qn("a", "lnSpc"))
        ET.SubElement(ln_spc, qn("a", "spcPct"), {"val": str(line_spacing_pct)})
        if idx < len(lines) - 1 and space_after_pts > 0:
            spc_aft = ET.SubElement(ppr, qn("a", "spcAft"))
            ET.SubElement(spc_aft, qn("a", "spcPts"), {"val": str(space_after_pts)})

        r = ET.SubElement(p, qn("a", "r"))
        rpr = ET.SubElement(
            r,
            qn("a", "rPr"),
            {"lang": "en-US", "sz": sz_val, "b": "1" if bold else "0", "dirty": "0"},
        )
        fill = ET.SubElement(rpr, qn("a", "solidFill"))
        ET.SubElement(fill, qn("a", "srgbClr"), {"val": color_hex})
        for ftag in ("latin", "ea", "cs"):
            ET.SubElement(rpr, qn("a", ftag), {"typeface": "Arial"})
        t = ET.SubElement(r, qn("a", "t"))
        t.text = line

        end_rpr = ET.SubElement(
            p, qn("a", "endParaRPr"), {"lang": "en-US", "sz": sz_val}
        )
        efill = ET.SubElement(end_rpr, qn("a", "solidFill"))
        ET.SubElement(efill, qn("a", "srgbClr"), {"val": color_hex})


def next_shape_id(root: ET.Element) -> int:
    max_id = 100
    for elem in root.iter():
        if elem.tag.endswith("cNvPr") and "id" in elem.attrib:
            try:
                max_id = max(max_id, int(elem.attrib["id"]))
            except ValueError:
                pass
    return max_id + 1


def build_pic_element(pic_id: int, name: str, rel_id: str,
                      x_in: float, y_in: float, w_in: float, h_in: float) -> ET.Element:
    pic = ET.Element(qn("p", "pic"))

    nv = ET.SubElement(pic, qn("p", "nvPicPr"))
    ET.SubElement(nv, qn("p", "cNvPr"), {"id": str(pic_id), "name": name})
    c_nv_pic = ET.SubElement(nv, qn("p", "cNvPicPr"))
    ET.SubElement(c_nv_pic, qn("a", "picLocks"), {"noChangeAspect": "1"})
    ET.SubElement(nv, qn("p", "nvPr"))

    blip_fill = ET.SubElement(pic, qn("p", "blipFill"))
    ET.SubElement(blip_fill, qn("a", "blip"), {qn("r", "embed"): rel_id})
    stretch = ET.SubElement(blip_fill, qn("a", "stretch"))
    ET.SubElement(stretch, qn("a", "fillRect"))

    sp_pr = ET.SubElement(pic, qn("p", "spPr"))
    xfrm = ET.SubElement(sp_pr, qn("a", "xfrm"))
    ET.SubElement(
        xfrm,
        qn("a", "off"),
        {"x": str(int(round(x_in * EMU_PER_INCH))), "y": str(int(round(y_in * EMU_PER_INCH)))},
    )
    ET.SubElement(
        xfrm,
        qn("a", "ext"),
        {"cx": str(int(round(w_in * EMU_PER_INCH))), "cy": str(int(round(h_in * EMU_PER_INCH)))},
    )
    prst = ET.SubElement(sp_pr, qn("a", "prstGeom"), {"prst": "rect"})
    ET.SubElement(prst, qn("a", "avLst"))
    return pic


def fit_box(img_path: Path, x_in: float, y_in: float, max_w: float, max_h: float) -> tuple[float, float, float, float]:
    with Image.open(img_path) as im:
        pw, ph = im.size
    aspect = pw / ph
    w = max_w
    h = w / aspect
    if h > max_h:
        h = max_h
        w = h * aspect
    cx = x_in + (max_w - w) / 2.0
    cy = y_in + (max_h - h) / 2.0
    return cx, cy, w, h


def add_image_relationship(rels_bytes: bytes, target: str) -> tuple[str, bytes]:
    ET.register_namespace("", REL_NS)
    root = ET.fromstring(rels_bytes)
    max_n = 0
    for rel in root.findall(f"{{{REL_NS}}}Relationship"):
        m = re.match(r"rId(\d+)$", rel.attrib.get("Id", ""))
        if m:
            max_n = max(max_n, int(m.group(1)))
    new_rid = f"rId{max_n + 1}"
    ET.SubElement(
        root,
        f"{{{REL_NS}}}Relationship",
        {"Id": new_rid, "Type": IMG_REL_TYPE, "Target": target},
    )
    return new_rid, ET.tostring(root, encoding="utf-8", xml_declaration=True)


def remove_slide_9(
    pres_xml: bytes, pres_rels: bytes, content_types: bytes
) -> tuple[bytes, bytes, bytes]:
    # 1. Find rId targeting slides/slide9.xml in presentation.xml.rels
    ET.register_namespace("", REL_NS)
    rels_root = ET.fromstring(pres_rels)
    slide9_rid = None
    for rel in list(rels_root):
        if rel.attrib.get("Target", "").endswith("slides/slide9.xml"):
            slide9_rid = rel.attrib.get("Id")
            rels_root.remove(rel)
    new_pres_rels = ET.tostring(rels_root, encoding="utf-8", xml_declaration=True)

    # 2. Remove <p:sldId> referencing slide9_rid in presentation.xml
    for prefix, uri in NS.items():
        ET.register_namespace(prefix, uri)
    pres_root = ET.fromstring(pres_xml)
    sld_id_lst = pres_root.find("p:sldIdLst", NS)
    if sld_id_lst is not None and slide9_rid:
        for sld_id in list(sld_id_lst):
            if sld_id.attrib.get(qn("r", "id")) == slide9_rid:
                sld_id_lst.remove(sld_id)
    new_pres_xml = ET.tostring(pres_root, encoding="utf-8", xml_declaration=True)

    # 3. Remove slide9 & notesSlide9 overrides from [Content_Types].xml and ensure png Default exists
    ET.register_namespace("", CT_NS)
    ct_root = ET.fromstring(content_types)
    has_png = False
    for elem in list(ct_root):
        if elem.tag == f"{{{CT_NS}}}Default" and elem.attrib.get("Extension", "").lower() == "png":
            has_png = True
        if elem.tag == f"{{{CT_NS}}}Override":
            part = elem.attrib.get("PartName", "")
            if part in ("/ppt/slides/slide9.xml", "/ppt/notesSlides/notesSlide9.xml"):
                ct_root.remove(elem)
    if not has_png:
        ET.SubElement(
            ct_root, f"{{{CT_NS}}}Default", {"Extension": "png", "ContentType": "image/png"}
        )
    new_ct = ET.tostring(ct_root, encoding="utf-8", xml_declaration=True)
    return new_pres_xml, new_pres_rels, new_ct


def update_slide(slide_num: int, slide_bytes: bytes, content: dict) -> ET.Element:
    for prefix, uri in NS.items():
        ET.register_namespace(prefix, uri)
    root = ET.fromstring(slide_bytes)
    sp_tree = root.find("./p:cSld/p:spTree", NS)
    assert sp_tree is not None

    shapes = sp_tree.findall("p:sp", NS)

    if slide_num == 1:
        s1 = content["slide1"]
        for sp in shapes:
            txt = shape_text(sp)
            if "Enter your full name" in txt:
                set_shape_box(sp, x_in=0.90, y_in=5.26, w_in=11.60, h_in=0.60)
                set_shape_text(
                    sp,
                    f"Participant: {s1['participant_name']}   |   {s1['project_title']}",
                    font_pt=17.5,
                    bold=True,
                    color_hex="F4F5F7",
                )
            elif txt == "PPT SUBMISSION TEMPLATE  •  ROUND 1":
                set_shape_text(
                    sp,
                    "ROUND 1 SUBMISSION  •  AGRICULTURAL SUPPLY CHAIN MANAGEMENT",
                    font_pt=11.0,
                    bold=True,
                    color_hex="E5A93C",
                )

    elif slide_num == 2:
        s2 = content["slide2"]
        mapping = {
            "[Your full name]": (s2["participant_name"], 13.0, True, "F4F5F7"),
            "[A short, descriptive title]": (s2["project_title"], 12.0, True, "E5A93C"),
            "[Your active email address]": (s2["email"], 12.0, False, "E6E8EC"),
            "[Profile URL]": (s2["linkedin"], 10.5, False, "CFD4DE"),
            "[Choose a suggested domain or write 'Open Innovation']": (s2["domain"], 12.0, True, "2ECC71"),
            "[e.g., AI, web, mobile, IoT, data, hardware, other]": (s2["category"], 10.5, False, "E6E8EC"),
        }
        for sp in shapes:
            txt = shape_text(sp)
            if txt.startswith("Complete the details below."):
                set_shape_text(
                    sp,
                    "Solo submission by Viraj Abhay Bhagat — Thakur Shyamnarayan Engineering College (B.E. 2029).",
                    font_pt=12.0,
                    bold=False,
                    color_hex="C6CBD6",
                )
            elif txt in mapping:
                val, pt, bld, col = mapping[txt]
                set_shape_box(sp, h_in=0.58)
                set_shape_text(sp, val, font_pt=pt, bold=bld, color_hex=col)

    elif slide_num in (3, 4, 5, 6, 7):
        sdata = content[f"slide{slide_num}"]
        subtitle_triggers = (
            "Clearly explain the real-world problem",
            "Describe what you are proposing",
            "Show what makes your approach useful",
            "Explain how you would turn the idea",
            "Describe the outcomes your solution aims",
        )
        if slide_num == 3:
            body_maps = {
                "[Describe the problem in 2–4 clear sentences.]": sdata["problem_statement"],
                "[Identify the people, communities, industries or systems affected.]": sdata["who_affected"],
                "[Explain the urgency, scale or consequences of the problem.]": sdata["why_matters"],
                "[What is missing or ineffective in current approaches?]": sdata["existing_gaps"],
            }
        elif slide_num == 4:
            body_maps = {
                "[Explain your solution in simple language. What are you building or proposing?]": sdata["solution_overview"],
                "[Describe the main workflow, user journey or operating process.]": sdata["how_it_works"],
                "[Who will use or benefit from this solution?]": sdata["target_users"],
                "[List 3–5 essential features or capabilities.]": sdata["key_features"],
            }
        elif slide_num == 5:
            body_maps = {
                "[Explain the new idea, method, application or combination in your approach.]": sdata["what_innovative"],
                "[Compare your approach with existing solutions or common practices.]": sdata["how_different"],
                "[Explain the practical value, accessibility or advantage for users.]": sdata["why_adopt"],
                "[Mention important assumptions, data, partners, devices or services required.]": sdata["assumptions"],
            }
        elif slide_num == 6:
            body_maps = {
                "[Mention languages, frameworks, platforms, hardware, APIs or AI models.]": sdata["tech_tools"],
                "[Outline the main steps required to build and deploy the solution.]": sdata["implementation_approach"],
                "[What could make implementation difficult? How might you address it?]": sdata["feasibility_constraints"],
                "[What could be added or improved after the initial version?]": sdata["future_scope"],
            }
        else:
            body_maps = {
                "[Describe the positive changes for users, communities or the environment.]": sdata["expected_benefits"],
                "[Suggest measurable indicators, such as time saved, cost reduced or users reached.]": sdata["measure_success"],
                "[Could the solution work in different locations or for different user groups?]": sdata["scale_accessibility"],
                "[Mention possible risks, privacy, safety, fairness or environmental considerations.]": sdata["risks_safeguards"],
            }

        for sp in list(shapes):
            txt = shape_text(sp)
            if txt.startswith("Tip:"):
                sp_tree.remove(sp)
                continue
            if any(txt.startswith(tr) for tr in subtitle_triggers):
                set_shape_text(sp, sdata["subtitle"], font_pt=12.0, bold=False, color_hex="C6CBD6")
                continue
            if txt in body_maps:
                body_val = body_maps[txt]
                n_lines = len([ln for ln in body_val.split("\n") if ln.strip()])
                xfrm = sp.find("./p:spPr/a:xfrm/a:off", NS)
                if xfrm is not None and "y" in xfrm.attrib:
                    cur_y = int(xfrm.attrib["y"]) / EMU_PER_INCH
                    set_shape_box(sp, y_in=cur_y - 0.04, h_in=0.88)
                else:
                    set_shape_box(sp, h_in=0.88)
                set_shape_text(
                    sp,
                    body_val,
                    font_pt=9.4 if n_lines >= 3 else 10.0,
                    bold=False,
                    color_hex="E6E8EC",
                    line_spacing_pct=106000 if n_lines >= 3 else 110000,
                    space_after_pts=80 if n_lines >= 3 else 140,
                )

    elif slide_num == 8:
        s8 = content["slide8"]
        for sp in shapes:
            txt = shape_text(sp)
            if txt.startswith("Close with a concise summary"):
                set_shape_text(sp, s8["subtitle"], font_pt=12.0, bold=False, color_hex="C6CBD6")
            elif txt.startswith("[Summarize the problem"):
                set_shape_box(sp, h_in=0.62)
                set_shape_text(sp, s8["one_sentence"], font_pt=11.0, bold=True, color_hex="F4F5F7")
            elif txt.startswith("[What should the evaluator"):
                set_shape_box(sp, h_in=1.10)
                set_shape_text(sp, s8["key_takeaway"], font_pt=10.5, bold=False, color_hex="E6E8EC")
            elif txt.startswith("[List links, research papers"):
                set_shape_box(sp, h_in=1.12)
                set_shape_text(
                    sp,
                    s8["references"],
                    font_pt=9.2,
                    bold=False,
                    color_hex="CFD4DE",
                    line_spacing_pct=108000,
                    space_after_pts=120,
                )
            elif txt.startswith("Thank you."):
                set_shape_text(
                    sp,
                    "Thank you.  |  Viraj Abhay Bhagat (virajb2005@gmail.com)  •  Adaptics 2026",
                    font_pt=13.5,
                    bold=True,
                    color_hex="E5A93C",
                )

    return root


def main() -> None:
    if not TEMPLATE_PPTX.exists():
        raise FileNotFoundError(f"Template not found: {TEMPLATE_PPTX}")
    if not CONTENT_JSON.exists():
        raise FileNotFoundError(f"Slide content JSON not found: {CONTENT_JSON}")

    content = json.loads(CONTENT_JSON.read_text(encoding="utf-8"))

    diagram_map = {
        3: DIAGRAMS_DIR / "slide3_problem_stats.png",
        4: DIAGRAMS_DIR / "slide4_solution_flow.png",
        5: DIAGRAMS_DIR / "slide5_diff_matrix.png",
        6: DIAGRAMS_DIR / "slide6_architecture_roadmap.png",
        7: DIAGRAMS_DIR / "slide7_impact_kpis.png",
    }
    for num, img_path in diagram_map.items():
        if not img_path.exists():
            raise FileNotFoundError(f"Missing diagram for slide {num}: {img_path}")

    skip_entries = {
        "ppt/slides/slide9.xml",
        "ppt/slides/_rels/slide9.xml.rels",
        "ppt/notesSlides/notesSlide9.xml",
        "ppt/notesSlides/_rels/notesSlide9.xml.rels",
    }

    with zipfile.ZipFile(TEMPLATE_PPTX, "r") as zin:
        items = {info.filename: zin.read(info.filename) for info in zin.infolist()}

    pres_xml, pres_rels, ct_xml = remove_slide_9(
        items["ppt/presentation.xml"],
        items["ppt/_rels/presentation.xml.rels"],
        items["[Content_Types].xml"],
    )
    items["ppt/presentation.xml"] = pres_xml
    items["ppt/_rels/presentation.xml.rels"] = pres_rels
    items["[Content_Types].xml"] = ct_xml

    for s in skip_entries:
        items.pop(s, None)

    for slide_num in range(1, 9):
        slide_path = f"ppt/slides/slide{slide_num}.xml"
        rels_path = f"ppt/slides/_rels/slide{slide_num}.xml.rels"
        slide_root = update_slide(slide_num, items[slide_path], content)

        if slide_num in diagram_map:
            img_path = diagram_map[slide_num]
            media_name = f"mandipulse_s{slide_num}.png"
            items[f"ppt/media/{media_name}"] = img_path.read_bytes()
            rel_id, new_rels = add_image_relationship(
                items[rels_path], f"../media/{media_name}"
            )
            items[rels_path] = new_rels

            cx, cy, w_in, h_in = fit_box(img_path, x_in=0.92, y_in=5.17, max_w=11.90, max_h=1.38)
            pic_id = next_shape_id(slide_root)
            pic_el = build_pic_element(
                pic_id, f"MandiPulse Diagram Slide {slide_num}", rel_id, cx, cy, w_in, h_in
            )
            sp_tree = slide_root.find("./p:cSld/p:spTree", NS)
            assert sp_tree is not None
            sp_tree.append(pic_el)

        for prefix, uri in NS.items():
            ET.register_namespace(prefix, uri)
        items[slide_path] = ET.tostring(slide_root, encoding="utf-8", xml_declaration=True)

    OUTPUT_PPTX.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(OUTPUT_PPTX, "w", compression=zipfile.ZIP_DEFLATED) as zout:
        for fname, data in items.items():
            zout.writestr(fname, data)

    print(f"Built {OUTPUT_PPTX} ({OUTPUT_PPTX.stat().st_size:,} bytes, 8 slides + 5 embedded 300-DPI diagrams)")


if __name__ == "__main__":
    main()
