"""Render the five Adaptics slide strips beside this script at their print size."""

import os
from pathlib import Path
from tempfile import TemporaryDirectory

os.environ.setdefault("MPLCONFIGDIR", "/tmp/mplconfig")

import numpy as np
from matplotlib.backends.backend_agg import FigureCanvasAgg
from matplotlib.figure import Figure
from matplotlib.patches import Circle, FancyBboxPatch, Polygon
from PIL import Image

DPI = 300
SIZE = (11.88, 1.42)
WIDTH, HEIGHT = (v * 72 for v in SIZE)  # Layout coordinates are typographic points.
BG, CARD, EDGE = "#161618", "#202127", "#3E404A"
GOLD, GREEN, CORAL = "#E5A93C", "#2ECC71", "#E86A58"
INK, MUTED = "#F4F5F7", "#A6ACBA"
HAIRLINE = 1.2 * 72 / DPI


def panel(ax, x, y, w, h, *, fill=CARD, edge=EDGE, radius=4):
    ax.add_patch(FancyBboxPatch(
        (x, y), w, h, boxstyle=f"round,pad=0,rounding_size={radius}",
        facecolor=fill, edgecolor=edge, linewidth=HAIRLINE,
    ))


def label(ax, x, y, value, size, *, color=INK, bold=False, align="left"):
    ax.text(x, y, value, family="DejaVu Sans", fontsize=size,
            weight="bold" if bold else "normal", color=color, ha=align,
            va="center", linespacing=1.15, parse_math=False)


def rule(ax, x1, x2, y, color=EDGE, width=HAIRLINE):
    ax.plot([x1, x2], [y, y], color=color, lw=width, solid_capstyle="butt")


def tiles(ax):
    gap = 6
    w = (WIDTH - 8 - 3 * gap) / 4
    for i in range(4):
        left = 4 + i * (w + gap)
        panel(ax, left, 3, w, HEIGHT - 6)
        yield left, w


def problem(ax):
    # docs/01 §1, §3 and §4. Per 10,000 farmers: 1.2 pack-houses vs 8+
    # needed. Per 100,000: 3 reefers vs 15+. Normalize each independently.
    stats = [
        ("Farm size", "86%", "Small & marginal (<2 ha)", "Agricultural Census 2015–16"),
        ("Fruit & vegetables", "4.9–15.1%", "Post-harvest loss range", "NABCONS / MoFPI 2022"),
        ("Annual loss", "₹1.52 lakh crore", "Across agri commodities", "NABCONS / MoFPI 2022"),
        ("Cold-chain gap", "Severe deficit", "Pack-houses & reefers", "NCCD / MoA&FW"),
    ]
    for (left, _), (topic, value, metric, source) in zip(tiles(ax), stats):
        x = left + 12
        label(ax, x, 17, topic, 11.5, color=MUTED)
        label(ax, x, 43, value, 16 if len(value) > 15 else (19 if topic == "Annual loss" else 21), color=GOLD, bold=True)
        label(ax, x, 66, metric, 11.5)
        label(ax, x, 86, source, 10, color=MUTED)


def workflow(ax):
    # Adaption learns from verified past settlements. Dispatch remains human-approved.
    stages = [
        ("Intake", "Voice or photo", "Record crop and quantity"),
        ("Shelf life", "Q10 spoilage clock", "Estimate saleable kg"),
        ("Market choice", "NRV mandi\narbitrage", "Rank net returns"),
        ("Learning", "Adaption\nfeedback loop", "Use verified outcomes"),
        ("Dispatch", "Sell, cold-store\nor pool", "FPO confirms dispatch"),
    ]
    pitch = (WIDTH - 16) / len(stages)
    for i, (role, title, detail) in enumerate(stages):
        x = 3 + i * pitch
        tip = x + pitch + 9
        indent = 9 if i else 0
        outline = [(x, 4), (tip - 10, 4), (tip, HEIGHT / 2),
                   (tip - 10, HEIGHT - 4), (x, HEIGHT - 4), (x + indent, HEIGHT / 2)]
        ax.add_patch(Polygon(outline, facecolor=CARD, edgecolor=EDGE, lw=HAIRLINE))
        inset = x + 16
        accent = GREEN if i == 4 else GOLD
        label(ax, inset, 20, f"{i + 1}   {role}", 11, bold=True, color=accent)
        label(ax, inset, 51, title, 13.5, bold=True)
        label(ax, inset, 83, detail, 10.5, color=MUTED)


def comparison(ax):
    # Scope: farmer-facing features. Zero hardware means no new dedicated sensor.
    # Price display alone does not perform arbitrage. Transit estimates, local
    # language support and prediction are partial features in the competition brief.
    # Public baselines: pib.gov.in/PressReleasePage.aspx?PRID=2204750,
    # agrevolution.in/advisory-farmers-helpline-and-support, dehaat.in,
    # ninjacart.com/ninja-kisan/ and ninjacart.com/blog/algorithms-that-change-farmers-lives/.
    brands = ("MandiPulse", "e-NAM", "Agmarknet", "DeHaat", "Ninjacart")
    rows = [
        ("Spoilage physics", ("Yes", "No", "No", "Partial", "Partial")),
        ("NRV arbitrage", ("Yes", "No", "No", "Partial", "Partial")),
        ("Sensor-free day 1", ("Yes", "Yes", "Yes", "Yes", "Yes")),
        ("Vernacular voice", ("Yes", "Partial", "No", "Partial", "Partial")),
        ("Adaptive AI loop", ("Yes", "No", "No", "Partial", "Partial")),
    ]
    panel(ax, 3, 2, WIDTH - 6, HEIGHT - 4)
    label(ax, 14, 18, "Feature coverage", 13, bold=True)
    label(ax, 14, 38, "MandiPulse is proposed.", 10.5, color=MUTED)
    label(ax, 14, 62, "Partial = related feature", 10.5, color=MUTED)
    label(ax, 14, 80, "No = undocumented", 10.5, color=MUTED)
    ax.plot([154, 154], [10, HEIGHT - 10], lw=HAIRLINE, color=EDGE)
    label(ax, 166, 12, "Capability", 11, bold=True)
    centers = np.linspace(349, WIDTH - 58, len(brands))
    for x, brand in zip(centers, brands):
        label(ax, x, 12, brand, 11.5, align="center", bold=True,
              color=GOLD if brand == "MandiPulse" else INK)
    rule(ax, 165, WIDTH - 10, 22)
    colors = {"Yes": GREEN, "Partial": GOLD, "No": CORAL}
    for i, (name, statuses) in enumerate(rows):
        y = 31 + i * 15
        label(ax, 166, y, name, 11)
        for x, status in zip(centers, statuses):
            panel(ax, x - 24, y - 6.7, 48, 13.4, fill=BG, edge=colors[status], radius=4)
            label(ax, x, y, status, 10, color=colors[status], align="center")


def architecture(ax):
    half = WIDTH / 2
    panel(ax, 4, 3, half - 8, HEIGHT - 6)
    panel(ax, half + 4, 3, half - 8, HEIGHT - 6)
    label(ax, 16, 16, "System stack", 14, bold=True)
    rule(ax, 16, half - 16, 27)
    tiers = [
        ("Voice / PWA", "Marathi and Hindi lot intake"),
        ("Q10 + NRV engine", "Shelf life and net return by mandi"),
        ("Adaption Labs AI", "Learns from verified settlements"),
        ("PostGIS / FastAPI", "Lot data  •  Separate identity vault"),
    ]
    ys = np.linspace(40, 89, len(tiers))
    ax.plot([19, 19], [ys[0], ys[-1]], color=EDGE, lw=1.2)
    for y, (name, function) in zip(ys, tiers):
        ax.add_patch(Circle((19, y), 2.1, facecolor=GOLD, edgecolor="none", zorder=3))
        label(ax, 29, y, name, 11, bold=True)
        label(ax, 177, y, function, 11, color=MUTED)

    label(ax, half + 16, 16, "Delivery roadmap", 14, bold=True)
    rule(ax, half + 16, WIDTH - 16, 27)
    phases = [("Phase 0", "48-hour MVP", "Replay one harvest"),
              ("Phase 1", "90-day pilot", "Five FPOs"),
              ("Phase 2", "Multi-state scale", "After pilot targets")]
    phase_x = np.linspace(half + 17, WIDTH - 138, len(phases))
    rule(ax, phase_x[0], phase_x[-1], 38, width=1)
    for x, (phase, title, detail) in zip(phase_x, phases):
        ax.add_patch(Circle((x, 38), 2.4, facecolor=GREEN, edgecolor=CARD, zorder=3))
        label(ax, x, 51, phase, 10, color=GREEN)
        label(ax, x, 68, title, 12.5, bold=True)
        label(ax, x, 86, detail, 10.5, color=MUTED)


def impact(ax):
    # docs/05 §3. These are prospective pilot measurements.
    kpis = [
        ("20–35%", "Spoilage reduction", "Routed lots vs. matched controls"),
        ("8–15%", "Net income lift", "After transport costs"),
        ("<4 s", "Voice-to-decision time", "95th percentile of connected turns"),
        ("+15–25%", "Cold-store utilization", "Off-peak occupancy lift"),
    ]
    for i, ((left, w), (value, name, detail)) in enumerate(zip(tiles(ax), kpis)):
        x = left + 12
        accent = (GOLD, GREEN)[i % 2]
        rule(ax, x, left + w - 12, 6, accent, width=2)
        label(ax, x, 20, "Pilot target", 10.5, color=MUTED)
        label(ax, x, 45, value, 25, color=accent, bold=True)
        label(ax, x, 69, name, 13, bold=True)
        label(ax, x, 86, detail, 10.5, color=MUTED)


STRIPS = {
    "slide3_problem_stats.png": problem,
    "slide4_solution_flow.png": workflow,
    "slide5_diff_matrix.png": comparison,
    "slide6_architecture_roadmap.png": architecture,
    "slide7_impact_kpis.png": impact,
}


def render(path, draw):
    fig = Figure(figsize=SIZE, dpi=DPI, facecolor=BG)
    canvas = FigureCanvasAgg(fig)
    ax = fig.add_axes([0, 0, 1, 1], xlim=(0, WIDTH), ylim=(HEIGHT, 0))
    ax.set_axis_off()
    draw(ax)
    canvas.draw()
    renderer = canvas.get_renderer()
    bounds = []
    for item in ax.texts:
        box = item.get_window_extent(renderer)
        if not fig.bbox.contains(*box.min) or not fig.bbox.contains(*box.max):
            raise ValueError(f"{path.name}: clipped text {item.get_text()!r}")
        for other, other_box in bounds:
            if box.overlaps(other_box):
                raise ValueError(f"{path.name}: overlap between {item.get_text()!r} and {other!r}")
        bounds.append((item.get_text(), box))
    pixels = np.asarray(canvas.buffer_rgba())[:, :, :3]
    Image.fromarray(pixels).save(path, dpi=(DPI, DPI))
    with Image.open(path) as png:
        expected = tuple(round(v * DPI) for v in SIZE)
        if png.size != expected or not np.allclose(png.info["dpi"], DPI, atol=0.01):
            raise ValueError(f"{path.name}: unexpected print dimensions")
        png.verify()


def main():
    output = Path(__file__).resolve().parent
    # Render and check the entire set before replacing any previous strip.
    with TemporaryDirectory(dir=output) as staging:
        for name, draw in STRIPS.items():
            render(Path(staging) / name, draw)
        for name in STRIPS:
            (Path(staging) / name).replace(output / name)
            print(name)


if __name__ == "__main__":
    main()
