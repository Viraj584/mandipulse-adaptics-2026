# MandiPulse — Master Technical Architecture Blueprint

**Event:** Adaptics 2026 — Open Innovation Hackathon (MnM × Adaption Labs)  
**Participant:** Viraj Abhay Bhagat (`virajb2005@gmail.com`) — Thakur Shyamnarayan Engineering College (B.E. 2029)  
**Problem Domain:** Agricultural Supply Chain Management  
**Source Specs Unified:** `docs/00-system-architecture.md` (`codex`), `docs/01-domain-research.md` (`hermes`), `docs/02-adaptive-ai-strategy.md` (`hermes`), `docs/03-spoilage-routing-math.md` (`hermes`), `docs/04-user-journey-and-ux.md` (`opencode`), `docs/05-impact-feasibility-risks.md` (`opencode`), `docs/06-innovation-and-competition.md` (`hermes`).

---

## 1. Executive Summary

India loses an estimated **₹1.52 lakh crore annually** to post-harvest wastage across agricultural commodities, with **4.9–15.05% losses in fruits and vegetables** (NABCONS / MoFPI 2022). Roughly **86% of Indian farmers** are small and marginal (<2 ha; Agricultural Census 2015–16) operating without pre-cooling, pack-houses, or reliable reefer logistics (NCCD / MoA&FW). Existing portals such as AGMARKNET and e-NAM surface historical mandi prices, yet ignore **thermodynamic transit spoilage**, **transport/commission deductions**, and **vernacular voice accessibility**.

**MandiPulse** is an adaptive perishable agricultural supply-chain intelligence platform that computes **Net Realizable Value (NRV)** across nearby mandis, cold-storage chambers, and pooled FPO trucks—combining:
1. **Deterministic Q10 / Arrhenius Spoilage Physics** (zero farm hardware needed on Day 1 via hyperlocal weather + smartphone photo maturity scoring),
2. **NRV Mandi Arbitrage & Shared-Truck Pooling** (`SELL_NOW`, `HOLD_IN_COLD_STORE`, or `DIVERT_TO_PROCESSING`), and
3. **Adaption Labs Closed-Loop Adaptive AI** (Adaptive Data Forge/Blueprint/Expand + AutoScientist LoRA tuning on verified post-sale settlements).

---

## 2. Five-Layer System Architecture

```mermaid
flowchart TD
    subgraph L1["Layer 1: Zero-Friction Channels"]
        WA["WhatsApp Voice / Photo\n(Marathi, Hindi, 2G-ready)"]
        IVR["Toll-Free IVR + SMS Fallback"]
        PWA["FPO Offline-First PWA\n(IndexedDB + Background Sync)"]
        IOT["Optional Phase-2 BLE/LoRa\nCold-Room Gateway"]
    end

    subgraph L2["Layer 2: Ingestion & Enrichment"]
        PRICE["AGMARKNET / e-NAM\nMandi Price Ingestor"]
        WX["Open-Meteo / IMD\n1km² Temp & RH Grid"]
        ROUT["OSRM Road Travel-Time\n& Distance Matrix"]
    end

    subgraph L3["Layer 3: Core Decision Engine (FastAPI)"]
        Q10["Q10 / Arrhenius\nSpoilage Clock"]
        NRV["NRV Mandi Arbitrage\nOptimizer"]
        POOL["FPO Shared-Truck &\nCold-Slot Pooler"]
    end

    subgraph L4["Layer 4: Adaption Labs Adaptive AI Layer"]
        FORGE["Adaptive Data: Forge\n(APMC PDFs + ICAR Guides)"]
        BLUE["Blueprint Guardrails\n(Confidence Bands, No Promises)"]
        EXP["Expand Your World\n(12+ Vernacular Dialects)"]
        AUTO["AutoScientist LoRA Loop\n(Weekly Settlement Retraining)"]
    end

    subgraph L5["Layer 5: Data, Privacy & Telemetry"]
        PG["PostgreSQL + PostGIS\n+ TimescaleDB"]
        REDIS["Redis Hot Cache\n(<50ms lookups)"]
        VAULT["DPDP 2023 Consent &\nPII Isolation Vault"]
        OBJ["S3 / MinIO\nVoice & Crate Photos"]
    end

    WA --> Q10
    IVR --> Q10
    PWA --> POOL
    IOT -.-> Q10
    PRICE --> NRV
    WX --> Q10
    ROUT --> NRV
    Q10 --> NRV --> POOL
    POOL --> WA & PWA
    FORGE --> BLUE --> EXP --> AUTO
    AUTO --> WA & Q10
    POOL --> PG
    PG --> AUTO
    PG --- REDIS
    PG --- VAULT
    WA --> OBJ
```

---

## 3. Physics-Driven Spoilage Clock & NRV Arbitrage Engine

### 3.1 Q10 / Arrhenius Remaining Shelf-Life Model
For crop $c$, harvest maturity $m \in \{0,1,2,3\}$ (unripe → overripe), ambient temperature $T(t)$, and relative humidity $RH(t)$:
$$\lambda(c, m, T, RH) = \lambda_0(c) \cdot (1 + 0.5m) \cdot Q_{10}^{(T - T_{\text{ref}})/10} \cdot \left(1 + 0.3 \max\left(0, \frac{RH - 60}{40}\right)\right)$$
$$S_{\text{spoil}}(\tau) = 1 - \exp\left(-\int_0^\tau \lambda(c, m, T(t), RH(t))\,dt\right)$$

**Verified Worked Example — Nashik Tomatoes in 36°C Summer Heat:**
- Lot: 1,000 kg semiripe (`m=1`) tomatoes, $\lambda_0 = 0.085\,\text{day}^{-1}$, $Q_{10} = 2.0$, $T_{\text{ref}} = 10^\circ\text{C}$, $RH = 70\%$ ($g_{RH}=1.075$).
- **12h uncooled ambient wait + transit at 36°C** ($2^{2.6} = 6.06$): $\lambda_{\text{cum}} = 0.415 \implies \mathbf{34.0\%}$ marketable loss (₹8,500 lost on a ₹25/kg lot).
- **12h pre-cooled FPO reefer at 12°C** ($2^{0.2} = 1.15$): $\lambda_{\text{cum}} = 0.079 \implies \mathbf{7.6\%}$ loss—preserving **₹6,600 per lot**.
- **6h chilling-safe cold hold at 10°C** (avoiding <10°C tomato chilling injury): $\mathbf{3.4\%}$ loss.

### 3.2 Net Realizable Value (NRV) Optimization
$$\text{NRV}(m, t_{\text{hold}}) = \hat{P}(m, t_{\text{arrive}}) \cdot Q \cdot (1 - S_{\text{spoil}}) - C_{\text{transport}}(d_m, Q) - C_{\text{commission}}(m) - C_{\text{coldstore}}(t_{\text{hold}}) - \text{Risk}(\sigma_m)$$
- **Decision Policy:** `SELL_NOW` (highest NRV mandi), `HOLD_IN_COLD_STORE` (when expected price lift > storage tariff ₹0.35–0.60/kg/day + marginal decay), or `DIVERT_TO_PROCESSING` (when remaining shelf life < minimum transit time).

---

## 4. Adaption Labs Adaptive AI Integration

Rather than relying on static, brittle frontier LLM prompts, MandiPulse maps directly onto Adaption Labs' three pillars:
1. **Adaptive Data — Forge, Blueprint & Expand Your World:**
   - *Forge* converts unstructured APMC market circulars, ICAR post-harvest bulletins, and FPO dispatch logs into clean JSONL training datasets.
   - *Blueprint* enforces strict agricultural safety constraints: never promise fixed auction prices, always output calibrated confidence ranges, express quantities in local units (crates/quintals), and escalate anomalies to FPO staff.
   - *Expand Your World* synthesizes dialect-authentic training coverage across Marathi, Hindi, Telugu, Tamil, Kannada, Gujarati, and Punjabi mandi vernacular.
2. **AutoScientist Automated LoRA Loop:**
   - Compact open-weight 3B–8B models handle vernacular intent parsing and dispatch explanation at <4s p95 latency and low compute cost.
   - Every verified post-sale mandi receipt and arrival-grade check feeds a **weekly AutoScientist fine-tuning cycle**, automatically correcting monsoon/heatwave spoilage drift and regional price shifts.
3. **100% FPO & State Data Ownership:**
   - Open weights + isolated tenant adapters ensure FPO cooperatives retain full control over proprietary mandi and cold-chain intelligence.

---

## 5. Vernacular UX & Offline-First Workflow (<60 Seconds)

1. **Intake (0–15s):** Farmer sends a Marathi/Hindi WhatsApp voice note ("20 crates semi-ripe tomatoes, Nashik") + 1 crate photo (or calls toll-free IVR).
2. **Analysis (15–19s):** On-device/edge classifier scores maturity (with manual dropdown override); Q10 clock + NRV optimizer scores nearby mandis, cold stores, and FPO pooled trucks (<4s p95).
3. **Explainable Recommendation Card (20–40s):** Visual traffic-light shelf-life badge + audio readback showing **net rupees earned** for top 3 options (plus 2G SMS fallback under 160 chars).
4. **Booking & Closed Loop (40–60s):** One-tap OTP/QR booking into an FPO shared truck or cold chamber; farmer snaps the mandi sale patti (receipt) after sale to calibrate the next AutoScientist cycle.

---

## 6. Core Data Schema & API Surface

### Core Tables (PostgreSQL + PostGIS + TimescaleDB)
- `farmers(farmer_id, consent_token_id, district, preferred_lang, fpo_id)` *(PII isolated in DPDP vault)*
- `harvest_lots(lot_id, farmer_id, crop_code, qty_kg, maturity_stage, harvested_at, origin_geom, photo_uri)`
- `mandi_prices(mandi_id, crop_code, ts, modal_price, min_price, max_price, arrivals_mt, rolling_cv_7d)` *(hypertable)*
- `cold_stores(store_id, geom, temp_c, free_crates, tariff_per_kg_day, verified_fpo_id)`
- `dispatch_recommendations(rec_id, lot_id, action, target_id, est_spoilage_pct, est_nrv_inr, confidence_band, created_at)`
- `outcome_feedback(feedback_id, rec_id, realized_price_inr, actual_spoilage_pct, receipt_uri, verified_by_fpo)`

### Core REST Endpoints (FastAPI `/v1`)
- `POST /v1/lots/intake` — Parse vernacular voice/photo/form payload into a structured `harvest_lot`.
- `POST /v1/lots/{id}/optimize` — Run Q10 spoilage clock + NRV optimizer; return ranked action cards + audio URI.
- `GET /v1/mandis/nrv-matrix` — Return spatial NRV heatmap across candidate mandis for a crop & origin.
- `POST /v1/fpo/pool-dispatch` — Batch 15–40 smallholder lots into shared mini-truck/reefer loads.
- `POST /v1/feedback/outcome` — Ingest verified mandi settlement receipts into the Adaption Labs training queue.

---

## 7. Security, DPDP Act 2023 Safeguards & 48-Hour Round 2 Sprint Plan

- **Privacy & Trust:** Explicit voice/WhatsApp consent under India's DPDP Act 2023; PII separated from analytics tables; human-in-the-loop FPO sign-off on cold-store bookings; anti-cartel rate limits preventing large traders from manipulating recommended routes.
- **48-Hour Hackathon MVP Scope (Realistic & Verifiable):**
  - *Hours 0–12:* FastAPI core + PostGIS/SQLite schema + AGMARKNET historical/live price ingestor + Open-Meteo 1km² weather connector.
  - *Hours 12–24:* Deterministic Q10 Spoilage Clock + NRV Mandi Arbitrage engine + unit-tested Nashik–Pune–Mumbai routing simulation.
  - *Hours 24–36:* Marathi/Hindi voice-to-recommendation Web/WhatsApp demo + Offline-first FPO PWA cockpit + synthetic Adaption Blueprint/AutoScientist eval dataset.
  - *Hours 36–48:* End-to-end replay demo, latency & accuracy benchmarks, and live pitch packaging.
