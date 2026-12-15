# MandiPulse — Adaptive Perishable Agri-Supply Chain AI

**Adaptics 2026 Open Innovation Hackathon (MnM × Adaption Labs)**  
**Participant:** Viraj Abhay Bhagat (`virajb2005@gmail.com`) — Thakur Shyamnarayan Engineering College (B.E. 2029)  
**Domain:** Agricultural Supply Chain Management

---

## Overview

**MandiPulse** helps India's smallholder farmers and Farmer Producer Organizations (FPOs) stop losing perishable produce to ambient heat and blind mandi pricing. Instead of showing static wholesale prices, MandiPulse computes **Net Realizable Value (NRV)** across nearby mandis, cold-storage rooms, and shared FPO trucks by uniting:

- **Q10 / Arrhenius Spoilage Physics:** Quantifies remaining shelf life from live weather (Open-Meteo/IMD) and crate photo maturity—requiring **zero farm hardware on Day 1**.
- **NRV Mandi Arbitrage & Pooling:** Ranks `SELL_NOW`, `HOLD_IN_COLD_STORE`, or `DIVERT_TO_PROCESSING` after spoilage loss, transport, APMC fees, cold rent, and price volatility.
- **Adaption Labs Adaptive AI Loop:** Uses Adaptive Data (Forge, Blueprint, Expand Your World) and AutoScientist weekly LoRA fine-tuning on verified post-sale settlements across Indian vernacular languages.
- **Zero-App Vernacular UX:** Works inside WhatsApp voice/photo and toll-free IVR with 2G SMS fallback and an offline-first FPO PWA.

---

## Repository Layout

```text
adaptics-2026-mandipulse/
├── assets/
│   └── ADAPTIX_2026_Round_1_PPT_Template.pptx   # Official Adaptics Round 1 template
├── deck/
│   ├── slides_content.json                      # Length-budgeted copy for Slides 1–8
│   ├── build_deck.py                            # Zero-dep OOXML PPTX generator
│   ├── MandiPulse_Adaptics_2026_Round1.pptx     # Final Round 1 submission deck (8 slides)
│   └── preview/                                 # LibreOffice PDF + per-slide PNG renders
├── diagrams/
│   ├── generate_diagrams.py                     # 300-DPI dark/gold matplotlib/PIL generator
│   └── slide{3..7}_*.png                        # 5 bespoke visual strips embedded in deck
├── docs/
│   ├── ARCHITECTURE_MASTER.md                   # Unified judge-ready Technical Blueprint
│   ├── SPEAKER_NOTES.md                         # 3-minute pitch script + Judge Q&A
│   ├── 00-system-architecture.md                # Chief Architect spec (Codex)
│   ├── 01-domain-research.md                    # Cited Indian agri-loss research (Hermes)
│   ├── 02-adaptive-ai-strategy.md               # Adaption Labs AI loop strategy (Hermes)
│   ├── 03-spoilage-routing-math.md              # Q10/Arrhenius & NRV equations (Hermes)
│   ├── 04-user-journey-and-ux.md                # Smallholder, FPO & cold-store UX (OpenCode)
│   ├── 05-impact-feasibility-risks.md           # KPIs, rollout & DPDP safeguards (OpenCode)
│   └── 06-innovation-and-competition.md         # Competitive matrix & moat (Hermes)
└── tests/
    └── validate_deck.py                         # Automated OOXML & placeholder validator
```

---

## Reproduce & Validate

```bash
# 1. Regenerate all 5 bespoke 300-DPI visual strips
python3 diagrams/generate_diagrams.py

# 2. Rebuild the official Round 1 PPTX deck
python3 deck/build_deck.py

# 3. Run automated pre-submission validation checks
python3 tests/validate_deck.py

# 4. Export PDF and per-slide PNGs for visual inspection
libreoffice -env:UserInstallation=file:///tmp/lo_profile --headless --convert-to pdf \
  --outdir deck/preview deck/MandiPulse_Adaptics_2026_Round1.pptx
pdftoppm -png -r 150 deck/preview/MandiPulse_Adaptics_2026_Round1.pdf deck/preview/slide
```
