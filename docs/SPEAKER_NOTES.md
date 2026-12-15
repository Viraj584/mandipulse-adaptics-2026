# MandiPulse — 3-Minute Pitch Script & Judge Q&A Cheat Sheet

**Presenter:** Viraj Abhay Bhagat — Thakur Shyamnarayan Engineering College  
**Format:** Adaptics 2026 Open Innovation Hackathon (Round 1 / Round 2 Pitch)

---

## 3-Minute Slide-by-Slide Script (~20–25s per slide)

- **Slide 1 — Title (15s):**  
  "Hi, I'm Viraj Abhay Bhagat from Thakur Shyamnarayan Engineering College, presenting **MandiPulse**—an adaptive perishable agricultural supply-chain AI built for India's smallholder farmers."
- **Slide 2 — Overview (15s):**  
  "MandiPulse sits in Agricultural Supply Chain Management, combining predictive spoilage physics, net-return mandi arbitrage, vernacular WhatsApp voice, and Adaption Labs' closed-loop adaptive AI."
- **Slide 3 — The Problem (25s):**  
  "India loses ₹1.52 lakh crore a year to post-harvest wastage, with up to 15.1% loss in fruits and vegetables—hitting the 86% of farmers who own under two hectares. Right now, portals like AGMARKNET show yesterday's price, not what happens to tomatoes sitting for 12 hours in 36°C heat—where a third of the crop's value evaporates before auction."
- **Slide 4 — Proposed Solution (25s):**  
  "MandiPulse flips price lookup into **Net Realizable Value** routing. A farmer sends a Marathi or Hindi voice note and crate photo on WhatsApp. Our Q10 spoilage clock uses live weather to predict remaining shelf life, ranks nearby mandis and cold stores by *net rupees earned after spoilage, transport, and fees*, and books shared FPO transport in one tap."
- **Slide 5 — Innovation & Differentiation (25s):**  
  "Three things separate us: zero hardware or app download on Day 1, deterministic Q10 decay physics instead of guesswork, and an Adaption Labs feedback loop where real mandi receipts retrain our compact vernacular models every week. On a single 1,000 kg Nashik tomato lot in summer heat, that prevents ₹5,200–₹6,600 in avoidable spoilage loss."
- **Slide 6 — Implementation & Feasibility (25s):**  
  "We're realistic about scope. In 48 hours we build the working core—FastAPI + PostGIS, AGMARKNET and Open-Meteo feeds, the Q10 + NRV engine, Marathi/Hindi voice demo, and an offline-first FPO PWA. Next comes a 90-day pilot across 5 Maharashtra FPOs, then optional ₹800 BLE cold-room loggers and multi-state scale."
- **Slide 7 — Expected Impact (25s):**  
  "Our conservative pilot targets are 20–35% lower spoilage on routed lots, 8–15% higher net farmer income after transport, sub-4-second voice recommendations, and 15–25% higher off-peak cold-store occupancy—all protected by India DPDP Act 2023 consent vaults and transparent price confidence bands."
- **Slide 8 — Summary (20s):**  
  "MandiPulse isn't a static price board or a generic chatbot—it pairs real cold-chain physics with adaptive vernacular AI so smallholders earn more rupees on their very first harvest lot. Thank you."

---

## Top 8 Tough Judge Q&A Answers

1. **Why won't farmers ignore an AI recommendation and stick with their local commission agent?**  
   We onboard through trusted **FPO collection centers** and WhatsApp voice (zero new app), show transparent rupee math side-by-side (local mandi vs. alternative), and never force blind trust—FPO managers approve pooled dispatches.
2. **How accurate is spoilage prediction without IoT sensors on Day 1?**  
   Q10 kinetics driven by Open-Meteo 1 km² ambient temperature/RH forecasts plus smartphone maturity scoring (with manual dropdown override) captures the dominant thermal decay signal (±12% variance), good enough to catch catastrophic 34%-loss delays immediately; Phase 2 adds ₹800 BLE loggers for FPO cold rooms.
3. **Why do you actually need Adaption Labs instead of calling GPT/Gemini APIs directly?**  
   Static frontier APIs are expensive per rural voice turn, weak on district-level Marathi/Hindi mandi slang, and drift across monsoon/summer crop cycles. Adaption's Adaptive Data (Forge/Blueprint/Expand) and AutoScientist LoRA tuning let us run compact, fast, FPO-owned open-weight models that retrain weekly on verified settlement receipts.
4. **Isn't AGMARKNET data delayed by 12–24 hours?**  
   Yes—and we explicitly model that lag! We combine historical AGMARKNET modal prices with 7-day rolling volatility (`σ_m` risk penalty), intraday FPO-submitted gate arrivals, and calibrated price bands instead of false point promises.
5. **What if a farmer only has a 2G connection or feature phone?**  
   WhatsApp sessions are budgeted under 50 KB, voice/IVR handles non-literate users, and an automated 160-character vernacular SMS fallback delivers the top recommendation whenever data drops.
6. **What stops a large trader from spoofing fake prices to divert farmers?**  
   Price updates are weighted by official AGMARKNET feeds and verified FPO settlement receipts (`verified_by_fpo`), with anomaly clipping and rate limits so unverified crowd inputs cannot skew NRV rankings.
7. **Cold storage is already full of potatoes in India—where do tomatoes go?**  
   Our `HOLD_IN_COLD_STORE` action only triggers when a verified nearby multi-commodity chamber reports open slots above 10°C (avoiding tomato chilling injury); otherwise the optimizer routes to the best immediate `SELL_NOW` mandi or nearby processing/FPO aggregation hub.
8. **What will you realistically demo in Round 2 (48 hours)?**  
   A live end-to-end Nashik–Pune–Mumbai perishable dispatch simulator: live Open-Meteo weather + real AGMARKNET dataset + working Q10 & NRV FastAPI engine + Marathi/Hindi voice intake + offline-capable FPO cockpit + Adaption-style Blueprint/AutoScientist evaluation script.
