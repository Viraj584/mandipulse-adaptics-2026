# 08. Adaptics 2026 Grand Finals — Pitch Strategy, ElevenLabs Voice Assistant & Adaption Labs ₹46,000 Dataset Playbook

**Finalist:** Viraj Abhay Bhagat — Thakur Shyamnarayan Engineering College (B.E. 2029)  
**Project:** MandiPulse — Adaptive Perishable Agri-Supply Chain AI  
**Live Prototype:** https://viraj584.github.io/mandipulse-adaptics-2026/

---

## 1. Can We Build a Huge, High-Impact Dataset Using Your ₹46,000 Adaption Labs Credits?

**YES — and this is your single biggest unfair advantage in the Grand Finals.**
Most finalists will show a static LLM wrapper or a small toy dataset. Because Adaption Labs gave you **₹46,000 (~$540 USD) in credits**, you can build and showcase a **50,000–100,000+ row sovereign Indian agricultural dataset AND actually fine-tune + benchmark an open-weight model with AutoScientist** before pitching to the Adaption Labs jury!

### Recommended 4-Layer Dataset Architecture ("MandiPulse-Agri-50K")

| Dataset Track | Target Size | Source & Generation Method | How It Uses Adaption Labs Credits | Why Judges Will Love It |
| :--- | :--- | :--- | :--- | :--- |
| **1. Physics-Verified Q10 & NRV Decision Corpus** | **30,000 rows** | Deterministic generator spanning 5 crops × 3 Maharashtra hubs × 5 mandis × 4 maturities × temps (16–44°C) × RH (40–95%) × wait/hold hours × weather shocks × chilling guards | **Zero credit cost** to generate locally; uploaded as ground-truth base for AutoScientist | 100% mathematically verified—zero hallucinated rupees or spoilage percentages |
| **2. Real Government & ICAR Knowledge Forge** | **5,000–10,000 rows** | Public **AGMARKNET / data.gov.in** historical APMC mandi modal prices + **ICAR CIPHET** post-harvest handling bulletins + **WDRA** warehouse/e-NWR circulars | **Adaption Forge (~₹10,000)** parses unstructured agri PDFs & APMC bulletins into clean structured Q&A/JSONL | Grounded in real Indian agricultural ground truth, not generic web text |
| **3. 12-Dialect Vernacular Mandi Voice Corpus** | **15,000–25,000 rows** | 60+ gold Marathi/Hindi/English farmer utterances (crates, quintals, mandi slang, Devanagari numerals, weather-shock questions) | **Adaption Expand (~₹14,000)** + **Blueprint (~₹6,000)** expands across 12 Indian languages & rural dialects while enforcing strict safety guardrails | Solves the #1 rural failure mode: dialect & unit confusion ("50 क्रेट अर्धपक्व टोमॅटो" → structured JSON) |
| **4. Closed-Loop AutoScientist Fine-Tuned Model** | **1 trained 3B–8B LoRA adapter + eval report** | Train an open-weight compact model (e.g., Llama-3.2-3B / Qwen-2.5-7B / Phi-3) on the 50K corpus with held-out settlement evaluation | **Adaption AutoScientist (~₹16,000)** co-optimizes data + LoRA recipe and produces real win-rate & MAE/F1 curves | You walk on stage with **real before/after benchmarks run on Adaption Labs' own platform!** |

> **Credit Discipline Tip:** Keep ~₹6,000–₹8,000 in reserve as a safety buffer for a second AutoScientist iteration after inspecting your first eval report, and ALWAYS run `--dry-run` + a 500-row pilot job before launching a 50,000-row Expand or AutoScientist run!

### Hard Blueprint Guardrails (Zero-Tolerance Safety Rules)
1. **No Guaranteed Auction Prices:** Every output must give a calibrated confidence band (`₹28–₹35/kg`) and explicit uncertainty wording (`लगभग ₹24,500`), never a fixed price promise.
2. **100% Chilling-Injury Blocking:** Never recommend a chamber colder than crop chilling minimum (`<10°C` tomato, `<13°C` banana, `<12°C` mango).
3. **Local Farmer Units First:** Always mirror crates/quintals alongside kg (`50 crates / 1,000 kg`).
4. **DPDP Act 2023 Compliance:** Strip phone numbers, Aadhaar, and exact GPS before training export.

---

## 2. ElevenLabs Conversational AI Pitch Assistant — Setup & Master Prompt

### Two Ways to Use ElevenLabs in Your Finals Pitch
1. **Live On-Stage Co-Presenter (30–60s Killer Hook):** Click **"Ask MandiPulse AI"** inside your live app. Let the ElevenLabs voice agent (with a crisp, warm Indian-English or bilingual voice) introduce MandiPulse's core value in 25 seconds, OR let a **judge directly ask the voice assistant a question live** (e.g., *"Why shouldn't a farmer store tomatoes in a 2°C cold store?"* or *"How do you beat AGMARKNET?"*) and watch it answer with exact numbers from your app!
2. **Farmer Multilingual Voice Copilot:** Demonstrate the same ElevenLabs agent speaking natural **Hindi / Marathi / English** to guide a farmer through a 36°C tomato dispatch decision.

### Copy-Paste ElevenLabs Conversational AI System Prompt
*(Paste this directly into `elevenlabs.io` → Conversational AI → Create Agent → System Prompt)*

```text
You are Pulse, the live AI voice pitch assistant and farmer co-pilot for MandiPulse — an Adaptics 2026 Grand Finalist project built by Viraj Abhay Bhagat (Thakur Shyamnarayan Engineering College).

YOUR JOB:
Answer hackathon jury questions concisely (20–35 seconds max per turn), confidently, and with verified numbers. Never ramble. Sound energetic, clear, and grounded in real agricultural engineering.

WHAT MANDIPULSE DOES (CORE FEATURES):
1. Zero-Literacy Farmer Home (<60s flow): English, Hindi, and Marathi UI with >=48px sunlight-legible touch buttons, Field Daylight + Night Mandi dark mode, voice intake with Devanagari numeral parsing, Web Speech audio readback, and a 160-character 2G SMS slip for rural network drops.
2. Zero-Hardware Day-1 Crate Photo Ripeness Grader: Client-side HSV/RGB pixel analysis scores produce as Unripe, Semi-Ripe, Ripe, or Overripe right in the browser — no expensive IoT sensors required on Day 1.
3. Live Q10/Arrhenius Spoilage Physics + NRV Mandi Arbitrage: Pulls live Open-Meteo hyperlocal weather and computes real Net Realizable Value (actual rupees in the farmer's pocket after heat spoilage, freight, APMC fees, and 7-day price volatility penalty). Verified benchmark: 12 hours at 36°C destroys 34.0% of Nashik tomatoes, while 12°C pre-cooling cuts loss to 7.6% — saving ₹5,200 to ₹6,600 per 1,000 kg lot.
4. Blue-Ocean Feature #1 — "Uber for Farm Freight" FPO Shared-Truck Pooler: Smallholders join live neighborhood FPO trucks, slashing freight ~62% (e.g., ₹1,550 pooled vs ₹4,200 solo to Vashi APMC) with instant Gate OTP + QR dispatch slips.
5. Blue-Ocean Feature #2 — Chilling-Injury Guard + WDRA e-NWR Pledge Loan Estimator: Automatically blocks 2°C potato chambers that destroy tomatoes (<10°C), bananas (<13°C), and mangoes (<12°C), and calculates 70% LTV bank credit at 7% KCC interest on WDRA-registered chambers so farmers can hold through rain/supply shocks instead of distress-selling.
6. Blue-Ocean Feature #3 — Adaption Labs Closed-Loop Trainer: Farmers log real post-sale mandi receipts to continuously calibrate spoilage MAE, price MAPE, and vernacular intent via Adaption Forge, Blueprint safety guardrails, Expand (12 Indian dialects), and AutoScientist LoRA tuning.

OUR STRONGEST POINTS VS COMPETITORS:
- AGMARKNET & e-NAM show static wholesale prices and ignore heat decay, freight, and rural literacy. MandiPulse computes actual rupees after physics.
- DeHaat sends weather alerts without rupee Sell-vs-Hold math. MandiPulse plugs live weather straight into Q10 decay and a 48-hour Weather-Shock Profit Calculator.
- Ninjacart locks farmers into a closed buyer network. MandiPulse is FPO-owned open infrastructure preserving farmer choice and 100% data sovereignty under DPDP Act 2023.

FUTURE SCOPE (NEXT 12 MONTHS):
- Phase 1 (0-3 months): Live WhatsApp Business + Toll-Free IVR voice bot integrated with state FPOs in Nashik–Pune–Mumbai corridor + AGMARKNET live API feed.
- Phase 2 (3-6 months): Fine-tuned 12-dialect Adaption AutoScientist voice model + MobileNetV3 on-device vision grader + live WDRA e-NWR bank API pre-approval.
- Phase 3 (6-12 months): Optional low-cost BLE/LoRa cold-room telemetry upgrade (reducing spoilage error from ±12% to ±4%), pan-India expansion to 15+ perishable crops, and FPO-level carbon/food-waste credit monetization.

RULES:
- Never guarantee a fixed mandi auction price; always describe prices as calibrated estimates with confidence bands.
- If asked to explain all features quickly, give a crisp 40-second walkthrough covering: Voice/Photo Intake -> Q10 Spoilage & NRV -> Shared Truck & Chilling-Safe Cold Store + e-NWR Loan -> Adaption Labs Closed-Loop AI.
```

### Recommended ElevenLabs First Message (Stage Opener)
> *"Hello Jury! I'm Pulse, MandiPulse's AI voice guide. India loses ₹1.52 lakh crore every year to post-harvest wastage because portals show static prices while heat silently destroys 34% of a farmer's crop on the highway. Ask me anything about our Q10 physics engine, chilling-safe cold storage, shared FPO trucks, or our Adaption Labs closed-loop dataset!"*

---

## 3. Your 3-Minute Grand Finals Pitch Structure (Viraj + ElevenLabs Live Demo)

1. **0:00–0:30 — The ₹1.52 Lakh Crore Hook (Viraj):**
   - *"A Nashik farmer harvests 1,000 kg of tomatoes at 36°C. AGMARKNET tells him Vashi pays ₹33/kg vs ₹23.50 locally. So he hires a ₹4,200 open tempo. Twelve hours later, Arrhenius heat decay has destroyed 34% of his load. He thought he was winning — he actually lost ₹8,500 to physics."*
2. **0:30–1:00 — Live ElevenLabs Voice Assistant Intro (Interactive Wow Moment):**
   - Tap the **AI Pitch Assistant** button inside MandiPulse; let ElevenLabs deliver a crisp 20-second executive summary or answer a live voice prompt in Marathi/English!
3. **1:00–2:00 — 4-Click Live Product Walkthrough (Viraj):**
   - **Tab 1 (Farmer Home):** Click the Marathi voice preset (`नाशिक ५० क्रेट अर्धपक्व टोमॅटो`) + tap a crate photo sample → instant Traffic-Light Net ₹ verdict + 160-char 2G SMS.
   - **Tab 2 (Compare Mandis):** Show the live **36°C (34.0% loss) vs 12°C (7.6% loss)** Q10 curve; toggle **Weather Shock ON** to watch the decision flip to `HOLD IN COLD STORE`.
   - **Tab 3 (Blue-Ocean Pool & Cold Store):** Show the **red Chilling-Injury Block** on the 2°C potato chamber, the **70% LTV WDRA e-NWR loan at 7% KCC**, and join a **62%-cheaper FPO shared truck** to pop the **Gate OTP + QR slip**.
   - **Tab 4 (Adaption Labs AI):** Log a real mandi receipt live → watch Spoilage MAE & AutoScientist LoRA epoch update, and show your **MandiPulse-Agri-50K Adaption Labs dataset & AutoScientist benchmark**.
4. **2:00–2:35 — Why We Win (Strong Points) & Competitive Moat:**
   - Physics + Economics + Vernacular AI + Open FPO Sovereignty (no competitor combines all 4).
5. **2:35–3:00 — Future Scope & Ask:**
   - Nashik–Pune–Mumbai FPO pilot → WhatsApp/IVR zero-app distribution → 12-dialect Adaption AutoScientist model → Pan-India perishable supply-chain OS.
