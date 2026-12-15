# 00. MandiPulse system architecture

**Adaptics 2026 · Round 1 design specification.** A farmer in Nashik has 1,000 kg of semiripe tomatoes and two offers. The higher quote may pay less after a hot truck journey. MandiPulse compares the rupees the lot can earn at arrival, shows the cost of waiting and lets the farmer or farmer producer organisation (FPO) confirm a dispatch. The recorded sale closes the loop. All performance figures below are design targets or worked examples.

## 1. Five layers and two time scales

The online path serves a decision from locally available inputs. The learning path starts after settlement and can release a new vernacular interface adapter independently of dispatch. The five layers are logical boundaries in a modular monolith. Feed adapters, the API and the batch worker call the same application services through typed ports (`SE-ARCH-01/02`).

```text
1  Channels    WhatsApp / IVR voice      Offline-first FPO PWA      Optional BLE / LoRa gateway
                      | lot, sale             | lot, sale, confirm           | temperature, RH
                      +-----------------------+------------------------------+
                                              v
2  Ingestion   Validate intake + normalize observations <--- AGMARKNET / e-NAM prices
                        | timestamped input snapshot     <--- Open-Meteo / IMD weather
                        |                                <--- OSRM road durations
                        v
3  Decision    Q10 spoilage clock -> NRV by mandi, hold time and route -> shared-truck pooler
                        |                         |                            |
                        |                         +---- reprice pooled route <-+
                        +---- action, amount, reason, expiry -> channels
4  Adaptive AI Verified sale + frozen decision -> Adaptive Data (Forge, Blueprint, Expand)
                        -> AutoScientist LoRA -> evaluated release -> channel adapter
5  Storage     PostgreSQL + PostGIS (lots, routes, sales) / TimescaleDB (observations)
               Redis (expiring reads) / S3 or MinIO (snapshots, datasets, model versions)
```

```mermaid
flowchart TB
  subgraph L1["1 · Channels"]
    V["WhatsApp / IVR vernacular voice"]
    W["Offline-first FPO PWA"]
    G["Optional BLE / LoRa gateway"]
  end
  subgraph L2["2 · Ingestion"]
    I["Authenticated intake and feed adapters"]
    F["AGMARKNET / e-NAM · Open-Meteo / IMD · OSRM"]
    F --> I
  end
  subgraph L3["3 · Core decision engine"]
    Q["Q10 spoilage clock"] --> N["NRV optimizer"] --> P["Shared-truck pooler"]
    P -->|reprice route| N
  end
  subgraph L4["4 · Adaptive AI, asynchronous"]
    A["Adaptive Data: Forge, Blueprint, Expand"] --> T["AutoScientist LoRA"] --> E["Evaluation and release"]
  end
  subgraph L5["5 · Storage"]
    D["PostgreSQL / PostGIS / TimescaleDB"]
    C["Redis cache"]
    O["S3 / MinIO snapshots and artifacts"]
  end
  V --> I
  W --> I
  G --> I
  I --> D
  I --> O
  D -->|as-of inputs| Q
  C -->|versioned inputs| N
  N -->|decision| D
  N -->|amount and reason| V
  N -->|ranked options| W
  D -->|eligible sale joined to decision| A
  E --> O
  E -->|approved interface adapter| V
```

| Boundary | Contract and failure behavior |
| --- | --- |
| Channels | A voice turn captures crop, grade, maturity (0–3), kg, harvest time and pickup point. Read back quantity and units for confirmation. The PWA uses the same intake contract. A room gateway buffers signed, sequenced readings with device time, room ID, °C and %RH. Assign a reading to a lot only over its recorded occupancy interval. |
| Ingestion | Map crop, variety, grade and mandi aliases to versioned IDs. Convert ₹/quintal to ₹/kg by dividing by 100, reject unknown units and preserve raw values. Keep source, observation time, first-known time and revision. Weather adapters store forecast issue and valid times. OSRM supplies travel duration and distance. Add loading, queue and sale-window delays separately. |
| Decision | Pass a frozen lot, clock, candidate routes, thermal segments, prices and fee schedule into pure functions. Return a breakdown, excluded options with reasons, input snapshot, policy version and expiry. A quote comparison allocates no truck space. |
| Adaptive AI | The interface extracts fields or explains a signed decision payload. Validate numbers, units, destination and action against that payload before speech synthesis. Use a localized template on mismatch or timeout. |
| Storage | PostgreSQL commits lot, dispatch and outcome state. PostGIS indexes pickup sites and cold rooms. TimescaleDB holds append-only room telemetry partitioned by observation time. Redis caches by input snapshot, policy and lot version. Immutable object versions preserve source extracts and model manifests for replay. |

**Freshness policy for the demo.** Use the latest matching grade and variety quote known at decision time as the baseline arrival-price estimate. Label quotes older than 48 hours stale and exclude those older than 72 hours. Require weather coverage through arrival and a dated route estimate. If room telemetry is missing, use forecast ambient conditions or a separately flagged operator-confirmed room profile. Unknown fees, closed sale windows and unconfirmed cold capacity exclude an option. Return the missing input if every option is excluded. Voice and PWA display the same as-of time, expiry and reason.

## 2. Dispatch policy and learning contract

1. **Accumulate thermal exposure once.** For each segment from harvest through sale, add `λ₀ × (1 + 0.5m) × Q10^((T−10)/10) × (1 + 0.3 × max(0,(RH−60)/40)) × hours/24` to the cumulative hazard H. Use crop-specific Q10. Saleable kg equals `Q × exp(−H)`. Remaining shelf life is the time from now until projected loss reaches the configured crop limit along the assumed temperature profile. A 12-hour segment at 36°C, 70% RH gives about 34.0% loss for semiripe tomato. A 12-hour segment at 12°C gives about 7.6%. These are projections of marketable loss.
2. **Compare whole-lot INR.** For each feasible arrival, calculate gross proceeds as estimated ₹/kg times saleable kg. Subtract freight, commission/handling, cold rent and volatility penalty. Use the seven-day modal-price coefficient of variation for the penalty, `0.5 × CV × price × Q`, capped at 15% of positive pre-penalty net proceeds. Zero that cap when proceeds are negative. Require adequate price history or use a documented fallback CV flagged in the snapshot. Persist each term. Rank net realizable value (NRV) descending, breaking ties by earlier arrival then destination ID.
3. **Choose an action.** Evaluate `SELL_NOW` at the best feasible mandi. Allow `HOLD_IN_COLD_STORE` only for a crop-safe room with available capacity, enough remaining life and an NRV improvement per kg per hold-day meeting the crop threshold. At the crop diversion limit, seek a confirmed processor bid and acceptance for the grade (`DIVERT_TO_PROCESSING`). If no feasible buyer remains, return a reason for operator review. Crop tables, observed tariffs and the worked integration in sections 1–3 and 5.3 of the math spec govern implementation. The illustrative fixed freight/storage constants and conflicting end-of-document assertions do not serve as test fixtures. [Spoilage and routing math](03-spoilage-routing-math.md)
4. **Pool and reprice before confirmation.** Group consenting lots by FPO, destination, compatible temperatures and overlapping pickup windows. For the MVP, greedily add whole lots in earliest-deadline order, with lot ID as tie-breaker. Stay within vehicle payload, re-evaluate every lot's pickup delay and exposure, split quoted freight in proportion to loaded kg and assign any rounding remainder deterministically by lot ID. Keep a pool only when every lot meets its arrival deadline and earns at least its solo NRV. Confirmation rechecks inventory and quote expiry in one transaction.
5. **Learn from what sold.** Join a verified settlement to the recommendation made before sale. Record the actual destination, settlement time, accepted kg, price and paid costs even if the farmer chose another market. Calculate realized net as accepted kg × actual ₹/kg minus paid costs. Track price error and saleable-kg error on comparable executed routes. Store the observed choice separately from the proposed action. Unchosen routes have no observed sale label.
6. **Release an interface model.** Forge structures approved, de-identified examples. Blueprint specifies output fields, language, units and when to ask for clarification. Expand adds labeled synthetic paraphrases for crops, dialects and unit confusion. AutoScientist fine-tunes a LoRA adapter on reviewed intake and explanation pairs grounded in the decision/settlement record. Split real examples by FPO and time before augmentation. Keep synthetic rows out of evaluation. Promote only if held-out field accuracy meets the incumbent, every tested action and amount matches its payload and a native speaker accepts the explanations. Pin the dataset, base model, adapter and evaluation report. Roll back by restoring the previous adapter pointer. [Adaptive Data](https://adaptionlabs.ai/adaptive-data) · [AutoScientist training](https://docs.adaptionlabs.ai/autoscientist/overview)

## 3. Core PostgreSQL schema

This initial DDL models one final settlement per lot. A zero-sale settlement uses the outcome code NO_SALE, zero accepted kg and a loss reason. The FPO identity service issues tenant IDs and resolves opaque farmer IDs. The origin point denotes a shared pickup site. Market, processor, vehicle and tariff directories are versioned reference inputs. All prices below are INR, weights are kg and timestamps include time zone.

```sql
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE farmers (
    id uuid PRIMARY KEY,
    fpo_id uuid NOT NULL,
    locale text NOT NULL,
    UNIQUE (fpo_id, id)
);

CREATE TABLE harvest_lots (
    id uuid PRIMARY KEY,
    fpo_id uuid NOT NULL,
    farmer_id uuid NOT NULL,
    crop text NOT NULL,
    variety text NOT NULL,
    grade text NOT NULL,
    maturity smallint NOT NULL CHECK (maturity BETWEEN 0 AND 3),
    quantity_kg numeric(12,3) NOT NULL CHECK (quantity_kg > 0),
    harvested_at timestamptz NOT NULL,
    pickup geography(Point,4326) NOT NULL,
    FOREIGN KEY (fpo_id, farmer_id) REFERENCES farmers(fpo_id, id)
);
CREATE INDEX lots_by_farmer ON harvest_lots (fpo_id, farmer_id, harvested_at DESC);

CREATE TABLE mandi_prices (
    mandi_id text NOT NULL,
    crop text NOT NULL,
    variety text NOT NULL,
    grade text NOT NULL,
    market_day date NOT NULL,
    source text NOT NULL,
    known_at timestamptz NOT NULL,
    modal_inr_kg numeric(12,4) NOT NULL CHECK (modal_inr_kg > 0),
    raw_ref text NOT NULL,
    PRIMARY KEY (mandi_id, crop, variety, grade, market_day, source, known_at)
);

CREATE TABLE cold_stores (
    id uuid PRIMARY KEY,
    fpo_id uuid NOT NULL,
    site geography(Point,4326) NOT NULL,
    setpoint_c numeric(5,2) NOT NULL,
    capacity_kg numeric(12,3) NOT NULL CHECK (capacity_kg > 0),
    available_kg numeric(12,3) NOT NULL CHECK (available_kg BETWEEN 0 AND capacity_kg),
    rent_inr_kg_day numeric(12,4) NOT NULL CHECK (rent_inr_kg_day >= 0),
    verified_at timestamptz NOT NULL
);
CREATE INDEX stores_near_pickup ON cold_stores USING gist (site);

CREATE TABLE dispatch_recommendations (
    id uuid PRIMARY KEY,
    lot_id uuid NOT NULL REFERENCES harvest_lots(id),
    decided_at timestamptz NOT NULL,
    expires_at timestamptz NOT NULL CHECK (expires_at > decided_at),
    action text NOT NULL CHECK (action IN
        ('SELL_NOW', 'HOLD_IN_COLD_STORE', 'DIVERT_TO_PROCESSING')),
    destination_id text NOT NULL,
    cold_store_id uuid REFERENCES cold_stores(id),
    projected_loss numeric(7,6) NOT NULL CHECK (projected_loss BETWEEN 0 AND 1),
    nrv_inr numeric(19,2) NOT NULL,
    snapshot_ref text NOT NULL,
    policy_version text NOT NULL,
    breakdown jsonb NOT NULL CHECK (jsonb_typeof(breakdown) = 'object'),
    UNIQUE (lot_id, id),
    CHECK ((action = 'HOLD_IN_COLD_STORE') = (cold_store_id IS NOT NULL))
);
CREATE INDEX decisions_by_lot ON dispatch_recommendations (lot_id, decided_at DESC);

CREATE TABLE outcome_feedback (
    lot_id uuid PRIMARY KEY,
    recommendation_id uuid NOT NULL,
    actual_action text NOT NULL CHECK (actual_action IN
        ('SELL_NOW', 'HOLD_IN_COLD_STORE', 'DIVERT_TO_PROCESSING', 'NO_SALE')),
    actual_destination_id text,
    settled_at timestamptz NOT NULL,
    accepted_kg numeric(12,3) NOT NULL CHECK (accepted_kg >= 0),
    price_inr_kg numeric(12,4) NOT NULL CHECK (price_inr_kg >= 0),
    paid_costs_inr numeric(19,2) NOT NULL CHECK (paid_costs_inr >= 0),
    loss_reason text,
    verified_at timestamptz,
    FOREIGN KEY (lot_id, recommendation_id)
        REFERENCES dispatch_recommendations(lot_id, id),
    CHECK ((actual_action <> 'NO_SALE' AND accepted_kg > 0 AND actual_destination_id IS NOT NULL)
        OR (actual_action = 'NO_SALE' AND accepted_kg = 0
            AND price_inr_kg = 0 AND loss_reason IS NOT NULL))
);
```

**Persistence rules.** Enforce tenant scope on every read and write, including both sides of store assignment, via the authenticated FPO and PostgreSQL row-level policies. Scope farmer access to the farmer's own lots. A settlement transaction checks accepted kg ≤ intake kg and settlement time ≥ decision time. Split sales require a future settlement-line schema. Store feature blobs by immutable version and checksum before referencing them. Keep idempotency receipts, truck slots, a dispatch header, members with a unique active lot assignment, and a transactional outbox as supporting operational tables. Confirm a pool under serializable isolation, locking the vehicle slot and lots in stable ID order. Commit allocation, receipts and outbox together. Retry serialization conflicts with a bounded backoff. Production migrations expand, backfill and validate before switching reads and retiring old fields (`SE-DB-01/03/04`).

## 4. REST API contracts

JSON over TLS. Clients send RFC 3339 timestamps with offsets, UUIDs for local entities, and decimal strings for money and kg. Tenant and role come from the authenticated session. A channel webhook verifies its provider signature and maps the sender to a farmer before calling these endpoints. Every POST carries an `Idempotency-Key`. Atomically bind principal, route and key to the canonical request hash, status and response for at least seven days. Identical retries replay the result. Changed bodies on the same key return 409. Client-generated lot IDs and unique settlement/assignment constraints protect against older offline retries. A 201 includes a resource `Location`.

| Method and path | Request | Success and caller obligation |
| --- | --- | --- |
| `POST /v1/lots/intake` | Farmer or FPO sends `lot_id, farmer_id, crop, variety, grade, maturity, quantity_kg, harvested_at, pickup_site_id`. Resolve site coordinates server-side. | **201** with `lot_id, recorded_at`. Accept a delayed upload with the original harvest time. Reject future harvest time or unmapped units. |
| `POST /v1/lots/{id}/optimize` | Farmer or FPO sends `destination_ids` (1–20) and `max_hold_hours` (0 means immediate sale only for market options). | **201** with `recommendation_id, action, destination_id, projected_loss, nrv_inr, breakdown, reason_codes, snapshot_ref, policy_version, decided_at, expires_at`. Hold adds `cold_store_id, hold_hours`. Processing requires buyer acceptance. |
| `GET /v1/mandis/nrv-matrix` | Farmer or FPO passes `lot_id, recommendation_id` to read the frozen comparison from that decision. | **200** with currency, `as_of` and up to 20 destination rows. Each includes ETA, arrival price, saleable kg, fee and risk breakdown, solo NRV or an exclusion reason. Rank feasible rows first. |
| `POST /v1/fpo/pool-dispatch` | FPO dispatcher sends `mode` (quote or confirm), `vehicle_slot_id` and proposed members (recommendation ID, pickup window, arrival deadline and pooling consent). Confirm also supplies the quote ID and the affected farmers' recorded approvals. | **200** quote gives expiry, pickup order, per-lot freight and revised NRV. **201** confirm gives `dispatch_id, lot_ids, departure_at`. An expired quote, changed membership, occupied slot or settled lot returns **409**. A quote reserves zero capacity. |
| `POST /v1/feedback/outcome` | Farmer or FPO sends `lot_id, recommendation_id, actual_action, actual_destination_id, settled_at, accepted_kg, price_inr_kg, paid_costs_inr` and `loss_reason` for zero-sale. | **201** with `lot_id, realized_net_inr, verification_status` (pending). FPO verification against a settlement record gates learning. A conflicting second settlement returns **409**. |

Errors use RFC 9457 `application/problem+json` with `type, title, status, detail, instance, request_id` and field/reason codes. Use 400 for malformed JSON, 401 for missing authentication, 403 for disallowed roles, 404 for out-of-scope object IDs, 422 for invalid inputs or no feasible route, and 503 for missing required feed coverage. Return `Retry-After` on 429 and transient 503. Bound input sizes, candidate counts and per-principal request rates (`SE-API-01/02/03`).

## 5. Delivery boundary

| Capability | 48-Hour Hackathon MVP Stack | Production Scale Stack |
| --- | --- | --- |
| Farmer and FPO | Offline PWA with IndexedDB outbox. Marathi/Hindi prompts, recorded voice or IVR sandbox, operator-confirmed intake. | Signed WhatsApp and telephony webhooks, streaming ASR/TTS, language-specific quality monitoring and authenticated BLE/LoRa gateway fleet. |
| Inputs and compute | Python/FastAPI modular monolith, scheduled import, two dated mandi quotes, recorded weather and OSRM route snapshots for a Nashik tomato replay. Show source date and fixture status. | Independent incremental feed workers, licensed/authorized feeds where required, regional OSRM, monitored quote revisions, weather grid cache and room telemetry. |
| State | PostgreSQL/PostGIS, MinIO snapshots, database-backed jobs. Cache hot snapshots in process. | Replicated PostgreSQL/PostGIS, TimescaleDB telemetry, Redis cache, versioned S3/MinIO and outbox relay. Bound queues and isolate training workers from voice traffic. |
| Decision and learning | Deterministic Q10 and NRV, one truck and two whole lots. Capture a synthetic settlement, derive its training example, demonstrate template speech and the evaluation gate. | Multi-stop routing with time windows, measured crop/route calibration, receipt-verified labels, AutoScientist LoRA runs, shadow evaluation, canary and rollback. |

**Reference comparison.** With the same 1,000 kg tomato lot at 36°C and 70% RH, the nearer mandi wins by ₹3,361.21 even though its offer is ₹3/kg lower. These are illustrative quotes and freight inputs. Both trips use 2% commission on saleable proceeds, a 4% price CV and zero cold rent. Carry full precision until the final INR amount.

| Option | Time to sale | Offer | Saleable kg | Freight | Risk penalty | NRV |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Near mandi | 4 h | ₹22/kg | 870.66 | ₹1,000 | ₹440 | ₹17,331.53 |
| Distant mandi | 12 h | ₹25/kg | 660.01 | ₹1,700 | ₹500 | ₹13,970.32 |

**Judge replay.** Freeze the clock and the two quotes. Intake the 1,000 kg tomato lot offline, reconnect twice and confirm the same lot ID. Compare ambient and pre-cooled saleable kg, then compare solo and pooled NRV with freight visible. Confirm the pool twice with one key and show one allocation. Enter actual sold kg and deductions, then show realized net beside the forecast and the resulting de-identified training row.

## 6. Non-functional acceptance targets

| Target | Acceptance test |
| --- | --- |
| Voice p95 < 4 s | Measure end of user speech to first meaningful audible answer across 200 connected turns per demo language, including gateway and playback start. Budget 0.9 s for ingress/ASR, 0.6 s for snapshot and optimization, 0.4 s for validation/rendering and 1.6 s for TTS/transport. Report end-to-end p95 and fallback rate. Count timeouts as misses. Track WhatsApp provider delivery delay separately. |
| Offline on 2G | Pre-cache the form and language pack. Persist each confirmed intake before acknowledging it locally. Test 24 h disconnected across a browser restart, then replay 25 intakes at 50 kbit/s and 800 ms RTT with a dropped acknowledgement. Expect 25 durable lots, zero duplicates and distinct pending/synced states. Cache decisions with expiry and require server acknowledgement for truck confirmation. |
| Reproducibility and resilience | With a frozen clock, input snapshot and policy version, replay the same ranking and paise-rounded totals. Kill a worker after dispatch commit and before notification. Expect one allocation and successful outbox redelivery. A Redis outage falls back to bounded database reads. |
| DPDP Act 2023 and PII isolation | In a separately keyed identity vault, keep phone, contact details, notice version, processing purpose and consent/withdrawal record. Restrict re-identification to the channel/rights service. Use pseudonymous IDs in operations. For learning exports, remove joinable IDs, exact coordinates, precise times, audio and free text. Suppress rare combinations. Test denied cross-FPO and trainer access, withdrawal stopping future training export, and a traced erasure request across vault, queues, exports and backup expiry subject to applicable retention duties. |

Give the farmer a vernacular notice, an accessible withdrawal and grievance channel, and separate choices for service contact and optional training use. Encrypt traffic, storage and the identity mapping with separately scoped keys. Treat linkable operational records as personal data. Verify applicable commencement dates at rollout. [Digital Personal Data Protection Act, 2023](https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf) · [MeitY rules and enforcement timeline](https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa?pageTitle=Digital-Personal-Data-Protection-Rules-2025)
