# 07. Competitor Feature Benchmark & Blue-Ocean Advantage Matrix

**Prepared for:** Adaptics 2026 Round 2 Prototype Build  
**Research Date:** 2026-12-16

---

## 1. Competitor Features We Beat

| Competitor | What They Do Well | Critical Limitation for Smallholders | How MandiPulse Beats It |
| :--- | :--- | :--- | :--- |
| **AGMARKNET 2.0** | Broad APMC daily modal price & arrival portal | Static historical prices only; ignores transit decay, transport cost, and literacy barriers | Converts mandi prices into **Net Realizable Value (NRV)** in actual ₹ in pocket after Q10 heat spoilage, freight, APMC fees, and volatility risk |
| **e-NAM** | Pan-India online bidding & electronic payments across linked APMCs | Bureaucratic assaying/dispatch lag hurts perishables; complex web UX for smallholders | Instant **<60s zero-literacy flow** in Marathi/Hindi/English with live spoilage countdown and immediate dispatch/hold recommendation |
| **DeHaat** | End-to-end inputs, satellite crop advisory & weather stress alerts | Weather alerts don't translate into financial post-harvest Sell vs. Hold rupee math | Live **Open-Meteo hyperlocal weather** plugged directly into Q10 shelf-life math + **Weather-Shock Sell-vs-Hold Profit Calculator** |
| **Ninjacart / Ninja Kisan** | Direct farm-to-retail B2B logistics & daily mandi price feed | Closed B2B buyer network; farmers cannot independently pool freight or compare local cold stores | Open **FPO-owned decision engine** preserving farmer choice across all nearby mandis, shared trucks, and independent cold rooms |

---

## 2. Four Blue-Ocean Features Competitors Don't Have (Built into Round 2 Prototype)

1. **Chilling-Safe Cold-Storage Matcher + WDRA e-NWR Pledge-Loan Estimator**
   - Most Indian cold stores are 2–4°C potato chambers that cause **chilling injury** to tomatoes (<10°C) and bananas (<13°C).
   - MandiPulse automatically filters nearby chambers by **crop-safe temperature compatibility**, displays live free crate capacity & ₹/kg/day tariff, and calculates **WDRA e-NWR bank pledge-loan eligibility (~70% LTV at 7% KCC interest)** so cash-strapped farmers can hold safely instead of distress-selling.
2. **"Uber for Farm Freight" — One-Tap FPO Shared-Truck Load Pooler**
   - Smallholders (<2 ha) cannot afford a full ₹4,200 tempo to distant high-price mandis like Vashi APMC.
   - MandiPulse lets farmers join live neighborhood FPO shared-truck pools (showing live tonnage fill bar & neighbor count), slashing per-farmer transport cost by **~62%** and generating a **verifiable OTP + QR dispatch slip**.
3. **Zero-Hardware Day-1 Voice + Client-Side Crate Photo Ripeness Grader + 160-Char 2G SMS Slip**
   - Browser Web Speech API voice capture (plus instant 1-tap Marathi/Hindi voice presets for testing) + **real speech synthesis audio readback** + **client-side pixel HSV crate photo ripeness analyzer** (with manual override) + copyable **160-char 2G SMS receipt** for rural network drops.
4. **Adaption Labs Closed-Loop Settlement Trainer (Adaptive Data + AutoScientist)**
   - Farmers/FPOs log real post-sale mandi receipt prices and arrival spoilage; the prototype transparently shows **Adaptive Data (Forge / Blueprint / Expand)** and **AutoScientist weekly LoRA calibration** reducing spoilage MAE and improving regional vernacular intent accuracy over time.
