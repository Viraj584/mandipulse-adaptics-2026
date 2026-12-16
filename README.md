# MandiPulse — Adaptive Perishable Agri-Supply Chain AI

**Adaptics 2026 Open Innovation Hackathon (Makers Need More / MnM × Adaption Labs)**  
**Participant:** Viraj Abhay Bhagat (`virajb2005@gmail.com`) — Thakur Shyamnarayan Engineering College (B.E. 2029)  
**Domain:** Agricultural Supply Chain Management

- **Live Deployed Prototype:** https://viraj584.github.io/mandipulse-adaptics-2026/
- **GitHub Repository:** https://github.com/Viraj584/mandipulse-adaptics-2026
- **Round 1 Pitch Deck:** [`deck/MandiPulse_Adaptics_2026_Round1.pptx`](deck/MandiPulse_Adaptics_2026_Round1.pptx)
- **Master Architecture Blueprint:** [`docs/ARCHITECTURE_MASTER.md`](docs/ARCHITECTURE_MASTER.md)

---

## Why MandiPulse Exists

India loses **~₹1.52 lakh crore annually** to post-harvest wastage, with **4.9–15.05% losses in fruits & vegetables** (NABCONS / MoFPI 2022), hitting the **86% of farmers** who cultivate under 2 hectares (Agricultural Census 2015–16). Existing portals (AGMARKNET, e-NAM, Ninja Kisan) display static wholesale prices while ignoring **heat-accelerated spoilage**, **freight splitting**, **chilling-injury hazards**, and **vernacular accessibility**.

---

## Working Prototype Highlights (Round 2)

Built with a **farmer-first, sunlight-legible UI** (English / हिंदी / मराठी switcher, ≥48px touch targets, Field Daylight + Night Mandi dark mode, mobile thumb dock):

1. **Farmer Home (3-Step Zero-Literacy Flow)**
   - **Vernacular Voice Input & Presets:** Real Web Speech API parsing + 1-tap Marathi/Hindi/English examples + Web Speech Synthesis audio readback.
   - **Client-Side Crate Photo Ripeness Grader:** Upload any crate photo (or test sample swatches) to classify Unripe / Semi-Ripe / Ripe / Overripe via HSV pixel ratios—zero farm hardware on Day 1.
   - **Big Traffic-Light Decision & 160-Char 2G SMS Fallback:** Instant Net ₹ in Pocket verdict (`SELL_NOW`, `POOL_TRUCK`, `HOLD_COLD_STORE`, `DIVERT_LOCAL`) with copyable 2G SMS slip.
2. **Compare Mandis (Live Q10 Spoilage Clock & NRV Arbitrage)**
   - Live **Open-Meteo hyperlocal weather** sync (with graceful offline fallback).
   - Interactive hourly **Q10/Arrhenius spoilage curve** comparing Open Truck ambient heat vs. 12°C Pre-Cooled transit (validated: 12h Nashik tomatoes at 36°C = **34.0% loss** vs. 12°C = **7.6% loss**).
   - **Weather-Shock Sell-vs-Hold Simulator** modeling 48h rain/supply price spikes vs. storage costs.
3. **Blue-Ocean Features Competitors Lack — Shared FPO Trucks & Chilling-Safe Cold Storage**
   - **"Uber for Farm Freight" Load Pooler:** Join live neighborhood FPO shared trucks (cutting freight ~62%) with instant **Gate OTP + QR Confirmation**.
   - **Chilling-Injury Guard + WDRA e-NWR Pledge Loan Estimator:** Automatically blocks 2°C potato chambers for chilling-sensitive tomatoes (<10°C), bananas (<13°C), and mangoes (<12°C), while estimating **70% LTV bank credit at 7% KCC interest** on WDRA-registered chambers.
4. **Adaption Labs Closed-Loop Trainer**
   - Log real post-sale mandi settlement receipts to watch **Adaptive Data (Forge / Blueprint / Expand)** and **AutoScientist LoRA** calibration metrics (`Spoilage MAE`, `Price MAPE`, `Vernacular Intent Accuracy`) update live, alongside an inspectable Q10 physics calculation trace.

---

## Run & Verify Locally

```bash
# 1. Run the working React + TypeScript prototype
cd app
npm install
npm run typecheck
npm run test       # 15 Vitest unit tests (Q10 math, chilling guard, NRV, e-NWR, Marathi/Hindi parser)
npm run dev        # Local dev server
npm run build      # Production static bundle in app/dist/

# 2. Regenerate & validate the Round 1 PPTX deck (optional)
cd ..
python3 diagrams/generate_diagrams.py
python3 deck/build_deck.py
python3 tests/validate_deck.py
```

---

## Repository Layout

```text
mandipulse-adaptics-2026/
├── app/                         # Working Round 2 React 19 + Vite + TypeScript + Tailwind v4 prototype
│   ├── src/data/corridorData.ts # Verified Maharashtra mandi, cold-store, crop & FPO pool dataset
│   ├── src/lib/physicsEngine.ts # Q10 spoilage clock, NRV optimizer, chilling guard, e-NWR & HSV grader
│   ├── src/lib/i18n.ts          # Full English, Hindi (हिंदी), and Marathi (मराठी) farmer translations
│   ├── src/lib/weatherService.ts# Live Open-Meteo weather fetcher with offline fallback
│   ├── src/lib/voiceAndSms.ts   # Multilingual voice parser, TTS audio readback & 160-char 2G SMS
│   └── src/components/          # FarmerHomeTab, CompareMandisTab, PoolAndColdStoreTab, AdaptionAITab
├── .github/workflows/           # Automated GitHub Actions CI + GitHub Pages deployment
├── design-contract.md & DESIGN.md # Locked UI Forge SW-146 design system & preflight-verified contract
├── docs/                        # Master Architecture Blueprint, research, math spec & speaker notes
├── diagrams/ & deck/            # Official Adaptics Round 1 PPTX, 300-DPI diagrams & slide previews
└── tests/                       # Automated PPTX validator
```
