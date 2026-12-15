# 05. Impact, Feasibility & Risk Safeguards
## MandiPulse — Implementation Feasibility, Expected Impact, KPIs, Scale, and Risk Controls

**Document Version:** 1.0  
**Purpose:** Feasibility, impact, KPI, scale, and risk-safeguard specification for Adaptics 2026 Round 1 submission  
**Status:** Judge-ready with conservative, defensible targets  
**Last Updated:** 2026-12-15  
**Scope boundary:** docs/05 only. Companion documents: docs/00-system-architecture.md (system boundary, non-functional targets), docs/01-domain-research.md (sourced domain statistics), docs/03-spoilage-routing-math.md (Q10 spoilage engine + NRV router), docs/04-user-journey-and-ux.md (vernacular interface contract).

---

## Executive Summary

MandiPulse closes the gap between India's **INR 1.52 lakh crore (~$18B) annual post-harvest loss** (NABCONS 2022, MoFPI) and its underused cold-chain capacity (**45-60% peak-season utilization**, NCCD 2023) by giving smallholder FPOs a vernacular, offline-capable decision layer: Q10 spoilage-aware NRV routing over live mandi prices, with a human-in-the-loop FPO sign-off before any truck moves.

Every target below is **conservative, instrumented, and bounded**:

| Target | Value | Basis |
|--------|-------|-------|
| Transit/pre-sale spoilage reduction (routed lots vs control) | 20-35% | Q10 engine: 34.0% ambient tomato loss vs 7.6% pre-cooled (doc 03); FAO India pre-consumer loss 15-25% (doc 01) |
| Net farmer realization lift after transport | 8-15% | Near-mandi NRV ₹17,331 vs distant ₹13,970 on same lot (doc 00) ≈ 24% on distant NRV; conservative real-world band after pooling overhead |
| Voice-to-decision latency (p95) | <4 s | Non-functional acceptance target (doc 00 §6), language-specific |
| Off-peak cold-store utilization lift | +15-25% | HOLD_IN_COLD_STORE fills headroom below 45-60% peak utilization (NCCD 2023) |
| Avoided CO2e | formula-driven, pilot-instrumented | Spoilage avoided × crop emission factor (FAO food-loss GHG linkage, doc 01) |

All monetary figures in INR; weights in kg; timestamps include time zone. Nothing here is a guaranteed outcome — Phase 1 instruments each KPI against a control group before Phase 2 spend.

---

## 1. Phased Rollout

### Phase 0 — 48-Hour Hackathon MVP (weeks 0-0.5)

**Goal:** Demonstrate a closed, replayable loop — farmer voice intake → spoilage-aware NRV recommendation → vernacular explanation → synthetic settlement — with no external data licenses.

| Layer | MVP choice (doc 00 delivery boundary) |
|-------|----------------------------------------|
| Channels | Offline-first FPO PWA (IndexedDB outbox) + Marathi/Hindi voice-to-card web demo; WhatsApp/IVR sandbox only |
| Inputs/compute | Python/FastAPI modular monolith; scheduled import; **AGMARKNET feed with mocked-live fallback**; Open-Meteo weather; two dated mandi quotes; recorded weather + OSRM route snapshots for a Nashik tomato replay |
| State | PostgreSQL/PostGIS, MinIO snapshots, DB-backed jobs; in-process cache for hot snapshots |
| Decision/learning | Deterministic Q10 spoilage + NRV router (doc 03); one truck, two whole lots; capture one synthetic settlement → training example → template speech → eval gate |

**Scope in / out:**
- **In:** AGMARKNET/mocked price feed, Open-Meteo hourly forecast, Q10 spoilage engine, NRV router with 3-action policy (SELL_NOW/HOLD/DIVERT), Marathi + Hindi voice-to-card, synthetic dataset & eval loop (Adaption-style: synthetic paraphrases for crops, dialects, unit confusion; synthetic rows kept out of evaluation), deterministic replay with frozen clock.
- **Out:** Real IoT sensors, licensed feeds, multi-stop routing, AutoScientist LoRA training, cross-FPO pooling at scale, production DPDP vault (Phase 0 stores consent minimally; full vault in Phase 1).

**Entry criteria:** AGMARKNET endpoint reachable or mocked feed committed; Open-Meteo grid covers Nashik/Pune/Mumbai; Q10 engine unit-tested (doc 03 §7).  
**Exit criteria (demo gate):** identical ranking and paise-rounded totals on replay; voice p95 <4 s on connected turns; 24 h offline PWA test passes (25 intakes at 50 kbit/s / 800 ms RTT, zero duplicates); one synthetic lot confirmed twice with one idempotency key yields one allocation.

### Phase 1 — 90-Day 5-FPO Nashik-Pune-Mumbai Pilot (days 1-90)

**Goal:** Prove economic impact on real lots with a control group, before any multi-state commitment.

| Element | Specification |
|---------|---------------|
| Geography | 5 FPOs: Nashik (aggregation/harvest), Pune (cold storage/processing), Mumbai (terminal APMC mandi) |
| Crops | Tomato, onion, leafy greens (high perishability); banana/mango in season |
| Volume | Conservative: ~20-40 routed lots/FPO/month at pilot start; scale only after exit criteria |
| Feeds | Real AGMARKNET/e-NAM modal prices (staleness policy: >48 h stale, >72 h excluded), Open-Meteo + IMD weather, OSRM road durations |
| Sensing | Sensor-free Day-1 (Open-Meteo + smartphone ripeness photo, ±12% spoilage error vs ±4% IoT per doc 03); optional BLE/LoRa only at FPO cold rooms |
| Governance | **100% human-in-the-loop:** FPO dispatcher sign-off before every dispatch; DPDP consent captured per farmer; no auto-dispatch |
| Evaluation | Routed lots vs same-FPO/same-week control (neighboring mandi, farmer's usual practice); track spoilage %, realized net vs forecast, latency, utilization |

**Exit criteria (go/no-go to Phase 2):**
1. ≥20% spoilage reduction on routed lots vs control (statistically comparable lots, ≥30 lot pairs)
2. ≥8% net farmer realization lift after transport
3. Voice p95 <4 s across ≥200 connected turns per demo language
4. Zero PII in learning exports; 100% DPDP withdrawal/erasure requests honored within SLA
5. ≥90% of dispatches have recorded FPO sign-off

### Phase 2 — Multi-State FPO & Cold-Chain Network (months 4-12+)

**Goal:** Scale the pilot economics across the e-NAM footprint (1,027 mandis, 26 states) with measured calibration.

| Element | Specification |
|---------|---------------|
| Geography | Maharashtra + Karnataka, Gujarat, Madhya Pradesh, Telangana (states with contiguous FPO clusters and e-NAM mandis) |
| Network | FPO mini-cold stores, shared reefer pooling, ripening chambers; village pack-houses where NCCD gap is 8x (doc 01) |
| Sensing | IoT upgrade: BLE DS18B20 loggers (-10 to +50°C, 2 yr battery), LoRaWAN SHT31 RH sensors, FPO cold-room hubs (ESP32 + GSM, solar + LiFePO4) |
| Routing | Multi-stop routing with time windows; measured crop/route calibration; pooled freight split proportional to loaded kg |
| AI | AutoScientist LoRA fine-tune on FPO/time-split real examples; shadow evaluation → canary → rollback; synthetic rows excluded from eval |
| Sustainability | Instrumented CO2e avoided and food-waste tonnage reporting per FPO per quarter |

---

## 2. Expected Impact (Conservative, Defensible)

Impact claims are anchored to sourced statistics (docs 01/03) and worked math, then deliberately discounted for real-world friction (aggregation overhead, commission, cold rent, quote staleness).

### 2.1 Spoilage reduction — 20-35% on routed lots

The Q10 engine (doc 03 §1) shows why this is achievable:

- 1,000 kg semiripe tomato, Nashik → Mumbai, 12 h at 36°C / 70% RH ambient: **34.0% marketable loss** (₹8,500 lost on a ₹25/kg lot).
- Same lot pre-cooled/routed to 12°C transit: **7.6% loss**.
- Near mandi at 4 h: 12.9% loss and wins by **₹3,361.21** despite a ₹3/kg lower offer (doc 00 §5 reference comparison).

Routing to the nearer/cooler option therefore avoids roughly **20-30 percentage points** of grade loss on exposed lots. Banding to **20-35%** accounts for lots already partially cooled, mixed maturity grades, and residual handling loss outside the truck. FAO places India's pre-consumer food loss at 15-25% (doc 01 §6), so a 20-35% relative reduction on routed lots is plausible but not guaranteed — Phase 1 measures it directly.

### 2.2 Net farmer realization lift — 8-15% after transport

The NRV formula (doc 03 §2) subtracts transport, commission (~2%), cold rent (₹0.35-0.60/kg/day), and a volatility penalty before comparing mandis. Realized lift after all costs is lower than gross price dispersion (15-35% inter-mandi, doc 01 §5):

- Worked reference: near mandi NRV ₹17,331.53 vs distant ₹13,970.32 on identical 1,000 kg lot → **+24% on the worse option**.
- After pooling overhead, partial adoption, and off-season price compression, the defensible farmer-level band is **8-15%**, measured as `accepted_kg × actual ₹/kg − paid costs` vs the farmer's counterfactual local-mandi sale (doc 00 §2 dispatch policy §5).

### 2.3 Cold-store utilization — +15-25% off-peak

NCCD 2023 reports 45-60% peak-season utilization with large off-peak headroom (doc 01 §4). HOLD_IN_COLD_STORE decisions (doc 03 §3) route maturing lots into available cold capacity when marginal price appreciation exceeds cold rent + decay cost. Each kg-day of hold is measurable utilization; Phase 1 targets **+15-25% off-peak kg-days** against each participating FPO's baseline.

### 2.4 Avoided CO2e (formula-driven, not asserted)

Avoided emissions = tonnes of spoilage avoided × crop-specific embedded emission factor (production + transport + avoided decomposition). FAO links food-loss reduction to GHG mitigation (doc 01 §6: up to 40% potential with full cold chain). Because crop factors and grid/transport emissions vary, Phase 1 reports an **illustrative** figure only:

```
avoided_tCO2e = Σ over routed lots (spoilage_avoided_kg × crop_ef_kgco2e_per_kg) / 1000
```

with `crop_ef` sourced per crop from FAO/secondary LCA data and flagged as an estimate. No national CO2e claim is made in this document.

### Slide-Ready Fact Bank

| Claim | Value | Source |
|-------|-------|--------|
| India post-harvest loss (F&V) | 4.9-15.05% | NABCONS 2022, MoFPI (doc 01) |
| Annual post-harvest economic loss | INR 1.52 lakh crore (~$18B) | NABCONS 2022, MoFPI (doc 01) |
| Tomato loss, 12 h at 36°C ambient | 34.0% | Q10 worked example (doc 03 §1.4) |
| Tomato loss, 12 h pre-cooled at 12°C | 7.6% | Q10 worked example (doc 03 §1.4) |
| NRV advantage of near mandi | +₹3,361 on identical lot | doc 00 §5 reference comparison |
| Cold-storage peak utilization | 45-60% | NCCD 2023, MoFPI (doc 01) |
| Inter-mandi price dispersion | 15-35% | e-NAM Market Analysis 2023 (doc 01) |
| India pre-consumer food loss | 15-25% | FAO 2021 (doc 01) |

---

## 3. Target KPIs

All KPIs are measured per FPO per month, with a same-FPO/same-week control group where feasible. "Baseline" is the pilot's first 30 days before routing is applied to new intakes.

| # | KPI | Definition | Baseline | Phase 1 target | Phase 2 target | Measurement method |
|---|-----|------------|----------|----------------|----------------|--------------------|
| K1 | Transit/pre-sale spoilage reduction | `(control_spoilage% − routed_spoilage%) / control_spoilage%` on matched lots | 15-25% loss (FAO India) | **20-35%** | Sustain ≥20% | Harvest weighment vs saleable kg at settlement (outcome_feedback.accepted_kg vs intake quantity_kg) |
| K2 | Net farmer realization lift | `(realized_net_routed − realized_net_control) / realized_net_control`, after transport & all costs | Farmer's usual local mandi sale | **8-15%** | Sustain ≥8% | outcome_feedback realized net vs counterfactual local sale price from AGMARKNET same-day modal |
| K3 | Voice-to-decision latency (p95) | End of user speech → first meaningful audible answer | n/a (new channel) | **<4 s** | <4 s, all supported dialects | 200 connected turns per language; count timeouts as misses (doc 00 §6 budget: 0.9 ASR / 0.6 optimize / 0.4 render / 1.6 TTS) |
| K4 | Off-peak cold-store utilization | Utilized kg-days / available kg-days, off-peak weeks | FPO-specific (cold_stores.available_kg history) | **+15-25%** | Sustain +15% | TimescaleDB room telemetry + cold_store assignments |
| K5 | Avoided CO2e | Formula in §2.4, reported per quarter | n/a | **Instrument only** (illustrative tCO2e) | Reported per FPO/quarter | Spoilage avoided (K1) × crop emission factor; labeled estimate |
| K6 | DPDP consent capture | Lots with valid consent/withdrawal record / total lots | n/a | **100%** | 100% | Identity vault audit (doc 00 §6) |
| K7 | FPO sign-off coverage | Dispatches with recorded FPO approval / total dispatches | n/a | **≥90%** | 100% | dispatch_recommendations + pool-dispatch confirm records |
| K8 | Data freshness compliance | Quotes used within 48 h; none >72 h | n/a | **100%** | 100% | mandi_prices.known_at vs decided_at (doc 00 freshness policy) |

**Measurement hygiene:** K1/K2 use outcome_feedback only after FPO verification against a settlement record (verification_status); unchosen routes carry no observed sale label (doc 00 §2 §5). Realized net = `accepted_kg × price_inr_kg − paid_costs_inr`.

---

## 4. Constraints & Exact Mitigations

| Constraint | Severity | Exact mitigation |
|------------|----------|------------------|
| **Mandi arrival lag** — AGMARKNET/e-NAM prices lag 1-3 days (doc 01 §5); stale quotes distort NRV | High | Freshness policy: label quotes >48 h stale, exclude >72 h (doc 00 §1); use latest matching grade/variety quote as baseline arrival-price estimate; flag inadequate price history with documented fallback CV; display as-of time, expiry, and reason on voice + PWA; operator-confirmed quotes override feed |
| **Rural 2G connectivity** — intermittent, high latency; WhatsApp/web may fail mid-turn | High | Offline-first PWA with IndexedDB outbox; pre-cache form + language pack; persist confirmed intake locally before ack; idempotency-keyed replay on reconnect (200 ms-ish RTT tolerated); 24 h disconnected test across browser restart; cache decisions with expiry; require server ack for truck confirmation; WhatsApp provider delivery delay tracked separately (doc 00 §6) |
| **Farmer trust** — 86% small+marginal <2 ha (Ag Census 2021), verbal transactions, fear of losing produce to tech | High | Vernacular Marathi/Hindi voice with read-back of quantity/units; transparent per-term NRV breakdown persisted per lot; **no auto-dispatch — FPO as trusted intermediary signs off every pool**; accessible grievance channel; option explanations in local dialect; pilot limited to FPO-member farmers with existing relationships |
| **Sensor cost** — BLE/LoRa IoT ≈ $15/kg batch (doc 03 §4.2); not affordable at MVP | High | Sensor-free Day-1 mode: Open-Meteo forecast + smartphone ripeness photo (+ farmer maturity dropdown), ±12% spoilage error vs ±4% IoT (doc 03 §4.3); IoT upgrade deferred to FPO cold rooms post-MVP, solar + LiFePO4 hubs; photo classifier trained on labeled ripeness data, evaluated separately |
| **Cold capacity & vehicle availability** — village pack-house gap 8x (NCCD 2023); reefer scarcity | Medium | HOLD only where a crop-safe room has available capacity (doc 00 dispatch policy §3); DIVERT_TO_PROCESSING with confirmed processor bid at diversion limit; greedy whole-lot pooling within payload; pool kept only if every lot meets deadline and earns ≥ solo NRV |
| **Price volatility / gaming risk** — collusion or coordinated lot-splitting to manipulate pooling | Medium | Deterministic NRV ranking (ties: earlier arrival, then destination ID); freight split proportional to loaded kg, rounding remainder deterministic by lot ID; pool only when every lot earns ≥ solo NRV (no cross-subsidization); max 20 destination IDs per request; rate limits and input-size bounds (SE-API); full decision snapshot audit log |

---

## 5. Risk Safeguards

### 5.1 India DPDP Act 2023 — consent & data minimization

| Control | Mechanism | Verification |
|---------|-----------|--------------|
| Separate identity vault | Phone, contact details, notice version, processing purpose, consent/withdrawal record stored separately, keyed; re-identification restricted to channel/rights service | Denied cross-FPO and trainer access tests; withdrawal stops future training export |
| Pseudonymous operations | Opaque farmer IDs in operations; tenant-scoped reads/writes via PostgreSQL RLS | Trace a lot to farmer only through the rights service |
| Granular consent | Separate choices for service contact vs optional training use; vernacular notice; accessible withdrawal + grievance channel | Consent/withdrawal record per lot; training exports exclude non-consenting farmers |
| Data minimization in learning exports | Remove joinable IDs, exact coordinates, precise times, audio, free text; suppress rare combinations | Export inspection; no re-identifiable fields in /exports |
| Erasure & retention | Traced erasure request across vault, queues, exports, backup expiry, subject to applicable retention duties | Erasure test: record gone from all tiers within SLA; backup expiry enforced |
| Encryption | Traffic, storage, and identity mapping with separately scoped keys | Key-scope audit at rollout; verify DPDP commencement dates applicable at rollout (doc 00 §6) |

### 5.2 Human-in-the-loop FPO sign-off

| Control | Mechanism | Verification |
|---------|-----------|--------------|
| No auto-dispatch | Dispatch confirm requires FPO quote ID + affected farmers' recorded approvals; quote reserves zero capacity | Pool-dispatch API returns 409 on expired quote, changed membership, occupied slot, settled lot |
| Recorded farmer approval | Every lot in a pool has farmer approval before confirm | Approval audit per dispatch_id |
| Settlement verification gates learning | outcome_feedback.verification_status = pending until FPO verifies against settlement record; conflicting second settlement → 409 | Verified-at timestamps; no learning from unverified lots |
| Operator review | No feasible buyer → reason returned for operator review, never a silent fallback | Decision reasons persisted (reason_codes) |

### 5.3 Transparent price confidence bands

| Control | Mechanism | Verification |
|---------|-----------|--------------|
| Full NRV breakdown | Every term persisted: forecast price, transport, commission, cold rent, risk penalty; as-of time + expiry shown on all channels | breakdown JSONB per dispatch_recommendation; compare voice vs PWA rendering |
| Risk penalty with flag | `0.5 × σ_m × P̂ × Q`, capped at 15% of positive pre-penalty proceeds; CV flagged when price history inadequate | Snapshot reflects CV flag; cap never exceeded |
| Price confidence band | Forecast P̂ presented with band derived from 7-day rolling modal-price CV; marginal gain vs cold cost shown per kg per hold-day | Hold/sell rationale exposed to FPO before sign-off |
| Stale-quote handling | Quotes older than 48 h stale, >72 h excluded; latest known grade/variety quote used as baseline | Freshness policy unit test; exclusion reasons visible in nrv-matrix |

### 5.4 Anti-cartel gaming protections

| Control | Mechanism | Verification |
|---------|-----------|--------------|
| MandiPulse never sets prices | Displays public AGMARKNET/e-NAM modal prices + forecast only; NRV computed from public fees | Price sources logged per recommendation (mandi_prices.source) |
| Deterministic, neutral ranking | NRV descending; ties by earlier arrival then destination ID; no FPO or farmer preference | Replay test with frozen snapshot produces identical ranking |
| Fair freight split | Proportional to loaded kg; rounding remainder deterministic by lot ID | Per-lot freight audit in pool-dispatch response |
| No cross-subsidization | Pool kept only when every lot earns ≥ its solo NRV | Pool validation transaction (serializable isolation) |
| Request bounding | Max 20 destination IDs, input size bounds, per-principal rate limits, Idempotency-Key | SE-API-01/02/03 (doc 00 §4); 409/422 on violations |
| Collusion detection | Intake-pattern monitoring for coordinated lot-splitting to game pooling; full outbox receipts + snapshots replayable | Outbox redelivery test; kill-worker-before-notification resilience (doc 00 §6) |

---

## 6. Downside / Sensitivity Case

If Phase 1 misses a target, the project re-scopes before Phase 2 spend:

| Missed trigger | Conservative re-scope |
|----------------|----------------------|
| AGMARKNET feed delayed/unreliable | Fall back to mocked/latest-known feed with explicit staleness labels; NRV remains decision-useful for near-mandi choices |
| Voice ASR accuracy below target for dialects | Fall back to template speech + PWA intake; operator-assisted voice; language-specific quality monitoring before expanding dialects |
| Cold-store capacity unavailable at a pilot FPO | SELL_NOW path only at that FPO; DIVERT_TO_PROCESSING with confirmed processor bid; utilization KPI reported per-FPO, not aggregated |
| Spoilage reduction <20% | Halt expansion; recalibrate Q10 crop parameters from pilot telemetry; re-run eval gate before retry |

Even at half the target KPIs (10-17% spoilage reduction, 4-7% realization lift), a single FPO routing 30 lots/month of 1,000 kg tomatoes avoids ~150-300 kg of grade loss monthly — worth documenting, but Phase 2 requires the full exit criteria above.

---

## 7. Verification Commands

```bash
# 1. Deterministic replay: frozen clock, input snapshot, policy version → identical ranking
python -m tests.replay --fixture docs/fixtures/nashik_tomato_1000kg.json --frozen

# 2. K1/K2 spot check: routed vs control on matched lot pairs (pilot data export)
python -m kpis.spoilage_lift --control export_control.csv --routed export_routed.csv --min-pairs 30

# 3. K3 latency harness: p95 end-to-end speech-to-audible-answer across 200 turns per language
python -m tests.latency --turns 200 --lang marathi,hindi --p95-threshold-ms 4000

# 4. Offline 2G replay: 25 intakes at 50 kbit/s, 800 ms RTT, dropped ack; 25 durable lots, zero duplicates
python -m tests.offline --intakes 25 --bitrate-kbps 50 --rtt-ms 800 --drop-ack

# 5. Pool idempotency: confirm same pool twice with one idempotency key → one allocation, one dispatch_id
python -m tests.pool --idempotency-key REUSE-ME --expect-allocations 1

# 6. DPDP erasure trace: record removed from vault, queues, exports, backups within SLA
python -m tests.dpdp_erasure --farmer-id <opaque-id> --sla-hours 72

# 7. Staleness policy: quote >72h excluded from nrv-matrix; >48h labeled stale
python -c "from feeds import freshness; assert freshness.exclude_if_older_than_hours(quote, 72)"
```

---

## 8. Dependencies for Downstream Teams

- **deck/slides_content.json:** Use KPI table (§3), fact bank (§2.4), and rollout table (§1) for slides; mark Phase 1 targets as "to be instrumented" — not guaranteed claims.
- **build_deck.py / validate_deck.py:** No hardcoded national CO2e totals; any CO2e slide must cite the formula in §2.4 and label estimates.
- **generate_diagrams.py:** Depict phased rollout (Phase 0 → 1 → 2) and the DPDP vault boundary separately from operations data.
- **ARCHITECTURE_MASTER.md:** Carry the freshness policy, human-in-loop sign-off, and idempotent pool confirm into the architecture baseline.
- **Cross-model audit (W3):** Prioritize K1/K2 measurement hygiene, DPDP export minimization, and anti-cartel deterministic ranking.

---

*End of document.*
