# 04. User Journeys & Adaptive UX Specification

## MandiPulse Zero-Friction Journeys for Three Personas

**Document Version:** 1.0  
**Purpose:** Define zero-friction user journeys, adaptive UX, vernacular accessibility, and 2G/SMS fallback for MandiPulse across three personas  
**Judge-Readiness:** Persona specs, timed 60-second golden path, UX flow diagrams, vernacular/fallback details, acceptance criteria  
**Depends on:** `docs/03-spoilage-routing-math.md` (Q10 spoilage model, NRV arbitrage, 3-action decision policy)

---

## 0. Personas

Three primary users, each with distinct device, connectivity, language, and decision context.

| # | Persona | Name / Example | Role & Scale | Device | Connectivity | Language | Primary Goal | Success Metric |
|---|---------|----------------|--------------|--------|--------------|----------|--------------|----------------|
| 1 | Smallholder Farmer | Ramesh, Nashik | 1.5 acres tomatoes, ~1,000 kg/lot | Budget Android (Android Go, 2 GB RAM) | Patchy 2G/3G, intermittent | Marathi (voice-first), Hindi secondary | Sell today's harvest at best NRV with no spoilage surprise | Lot booked within 60 min; spoilage < 10% of lot |
| 2 | FPO Aggregator / Collection Center Manager | Nashik collection center | Pools 15–40 smallholders into shared mini-truck/reefer loads | Tablet + Android phone (PWA cockpit) | 4G at center; offline-capable | Marathi / English | Fill shared loads, minimize empty backhaul, book fast | Load fill rate > 85%; per-lot handling < 5 min |
| 3 | Cold-Storage Operator | Nashik chamber operator | Lists idle chamber slots, sets dynamic per-crate rates | Desktop / tablet web | Broadband / WiFi | English / Marathi | Maximize idle-slot occupancy at optimal rate | Idle-slot occupancy > 60%; rate accepted < 15 min |

---

## 1. The 60-Second Golden Path (farmer side)

The core farmer journey completes the sell-or-hold decision inside one minute. Timing budget below assumes a 2G connection; on 4G each stage is faster.

| Seconds | Stage | What happens | Output |
|---------|-------|--------------|--------|
| 0–8 | **Capture** | Farmer presses Marathi "बोलावा" (speak) button, dictates lot details (crop, kg, harvest time, maturity); captures crate photo with guided framing overlay | Voice note + crate photo |
| 8–20 | **Upload & predict** | Compressed photo + voice transcribed server-side; ripeness classifier maps photo → maturity `m ∈ {0..3}`; Q10 spoilage model runs (client-side fallback if offline) | Instant Q10 spoilage countdown |
| 20–35 | **NRV cards** | Top-3 mandi cards rendered by Net Realizable Value (NRV), sorted desc; progressive/skeleton render on 2G | Top-3 NRV mandi cards |
| 35–45 | **Decide & book** | Farmer taps a mandi or cold-store card; one-tap transport (mini-truck/tempo) or cold-store slot booking, pre-filled with lot details | Booking initiated |
| 45–55 | **Confirm** | OTP/driver/cold-store contact + QR handoff slip shown; confirmation read back in Marathi via TTS | Booking confirmed |
| 55–60+ | **Feedback loop** | Post-sale prompt: photograph receipt/weighment slip + remaining crate condition; data flows back to recalibrate spoilage + price models | Receipt photo feedback loop |

> The receipt-photo step technically follows the sale, but it is part of the same closed loop (see §8). The 60-second budget covers capture → booking confirmation.

### 1.1 Instant Q10 spoilage countdown (ties to docs/03 §1)

The countdown renders how long the lot stays marketable at current conditions, using the same model as doc 03:

```
λ(crop, m, T, RH) = λ₀(crop) * f_decay(m) * Q10^((T - 10)/10) * g_RH(RH)
S_spoil(τ)        = 1 - exp(-λ_cumulative)
Q10 = 2.0  (tomato default), T_ref = 10°C
```

**Rendered to Ramesh (Marathi):**  
"तुमचे टोमॅटो ३६°C मध्ये सुमारे १२ तासात विकावा लागेल — अंदाजे ३४% नुकसान होऊ शकते। थंडगृहात ठेवल्यास केवळ ३.4% नुकसान."  
(Translation: Your tomatoes should be sold within ~12h at 36°C — ~34% loss expected. In cold storage, only 3.4% loss.)

Color-coded urgency chip (with icon redundancy — never color alone, see §5):
- 🟢 Green `SAFE`: S_spoil < 30% → "Sell at leisure"
- 🟠 Amber `ACT`: 30% ≤ S_spoil < 60% → "Sell today / pre-cool"
- 🔴 Red `URGENT`: S_spoil ≥ 60% → "Divert to processing / nearest mandi now"

Diversion threshold per doc 03 §3: `S_spoil > 0.85 → DIVERT_TO_PROCESSING`. Crop-specific `S_min` thresholds (tomato 0.75, banana 0.80, leafy greens 0.70, onion 0.90, mango 0.78) drive the chip boundaries.

### 1.2 Top-3 NRV mandi cards (ties to docs/03 §2)

Each card computes Net Realizable Value using doc 03 §2:

```
NRV(m, t_hold) = P̂(m, t_arrive) * Q * (1 - S_spoil)
               - C_transport(d_m, Q) - C_commission(m)
               - C_coldstore(t_hold) - Risk_penalty(σ_m)
```

Card fields (Marathi/English):
1. Mandi name + distance (km)
2. Expected price `P̂` (₹/kg) at arrival
3. Spoilage % `S_spoil` during transit + hold
4. Transport cost, commission, cold-store fee
5. **Net per kg** (bold, largest) and **Net per lot** (₹)
6. One-tap action: "बुक करा – वाहतुक" (Book transport) or "बुक करा – थंडगृह" (Book cold store)

Cards sorted by Net per kg desc. Ties broken by shortest distance (faster = less spoilage risk). A "Sell now" quick-action shortcut pre-fills the nearest mandi.

---

## 2. Persona 1 — Smallholder Farmer (Ramesh) Journey

Ramesh is the primary user; everything is designed for a budget Android phone on patchy 2G/3G, Marathi voice-first.

### 2.1 End-to-end journey map

```
Harvest ready
     │
     ▼
[1] Open MandiPulse (WhatsApp chat or app)
     │  Voice-first: Marathi "बोलावा" — dictate crop, kg, harvest time
     ▼
[2] Crate photo (guided overlay) ────┐
     │                               │
     ▼ (2G: compressed, resumable)   │
[3] Server: STT + ripeness m + Q10  │
     spoilage countdown              │
     ▼                               │
[4] Top-3 NRV mandi cards (progressive render)
     │                               │
     ▼                               │
[5] Farmer picks mandi/cold store ──┼─ Offline? → queue in IndexedDB, sync later
     │                               │
     ▼                               │
[6] One-tap transport / cold-store booking
     │
     ▼
[7] OTP + QR + driver/cold-store contact (TTS readback in Marathi)
     │
     ▼
[8] Delivery & sale at mandi / cold store
     │
     ▼
[9] Post-sale: photograph receipt + crate condition (feedback loop)
     │
     ▼
[10] Pulse Points + trust score; recalibrated spoilage/price models
```

### 2.2 Voice-first vernacular UX

- **Input:** WhatsApp voice note or in-app IVR. Farmer speaks Marathi ("मी टोमॅटो १००० किलो विकायचे आहेत"). Server-side STT transcribes; structured fields extracted (crop, qty, maturity, location).
- **Output:** TTS readback of confirmations and countdowns in Marathi; Hindi available as fallback.
- **Confirmations:** Every action is read back before execution ("तुमची बुकिंग नाशिक मंडीसाठी Confirm झाली आहे — OTP 4829"). Farmer says "हो" (yes) or "नाही" (no) to confirm/cancel.
- **Error handling:** vernacular fallback prompts — "मला समजले नाही, पुन्हा बोलता" (I didn't understand, please repeat).
- **WhatsApp entry point:** No app install needed; farmer texts or voice-notes the MandiPulse WhatsApp business number; deep links back into the PWA/app when installed.

### 2.3 Crate photo & ripeness → maturity

- Guided camera overlay: "crate should fill 70% of frame; shoot from above, even daylight."
- On-device CNN maturity classifier (sensor-free MVP per doc 03 §4.1) maps photo → `m ∈ {0(unripe), 1(semiripe), 2(ripe), 3(overripe)}` (~85% vs human).
- Farmer can manually override maturity via a 4-chip dropdown — useful when photo is unclear on a poor camera.

### 2.4 2G behavior

- Total session payload < 50 KB; images compressed to < 100 KB before upload.
- Progressive rendering: skeleton cards load first, NRV numbers stream in as they compute; photo uploads resume on reconnect (chunked, resumable).
- If data stalls > 10 s, app offers "Switch to SMS mode" (§7).

---

## 3. Persona 2 — FPO Aggregator / Collection Center Manager (PWA Cockpit)

The FPO manager pools 15–40 smallholders into shared mini-truck/reefer loads. The cockpit is an **offline-capable PWA** because collection centers often sit in low-connectivity rural yards.

### 3.1 Cockpit capabilities

| Capability | Description |
|------------|-------------|
| **Pooled-lots board** | All incoming farmer lots, each with spoilage countdown, NRV, crop, qty, readiness |
| **Pooling optimizer** | Combines compatible crops into shared mini-truck/reefer; maximizes load fill (> 85% target); minimizes empty backhaul |
| **One-tap bulk booking** | Book the whole pooled load to the best mandi or cold store in one tap; pre-filled driver/cold-store details |
| **Offline queue** | All actions (lot entry, pooling edits, booking) queued in IndexedDB via service worker; sync on reconnect with last-write-wins + conflict flags |
| **Driver & cold-store directory** | Contact, QR, rate card, availability per operator |
| **Tablet-first, phone-compatible** | Dense board on tablet; simplified list on phone |

### 3.2 Offline-first PWA behavior

- Service worker caches mandi prices, NRV model parameters, crop decay tables, and operator directory at install.
- Spoilage countdowns run locally using cached Open-Meteo/IMD forecast when offline.
- On reconnect: sync queue, refresh prices, re-run NRV with live data, push status updates to farmers via WhatsApp/SMS.
- Conflict resolution: if two managers edit the same load, last-write-wins with a merge notification; bookings are idempotent (dedupe by booking reference).

### 3.3 Example pooling flow

1. 15 farmer lots arrive (tomatoes, onions, bananas), each with Q10 countdown.
2. Optimizer groups tomatoes + onions (compatible temp band) into a 10-quintal reefer to Mumbai APMC; bananas diverted to a closer mandi (ethylene isolation).
3. One-tap booking: reefer + driver assigned; QR handoff slips generated per farmer lot.
4. Farmers receive Marathi WhatsApp/SMS: "तुमचा लॉट रीफरमध्ये बुक झाला — वाहन क्रमांक MH-04-XXXX, संपर्क 98765..."

---

## 4. Persona 3 — Cold-Storage Operator (Dynamic Per-Crate Slots)

The cold-storage operator monetizes idle chamber capacity by listing slots at dynamic per-crate rates.

### 4.1 Operator workflow

```
Chamber inventory view (capacity, idle slots, occupancy %)
     │
     ├─ List idle slots: set per-crate/day rate (₹), crop, min-max days
     │
     ├─ Dynamic pricing engine:
     │   rate = base_rate * occupancy_factor * urgency_factor
     │   ↑ occupancy → ↑ rate; near-full → premium
     │   urgent perishable (low S_spoil runway) → discount to fill fast
     │
     ├─ Incoming booking requests (farmer/FPO) → Accept / Reject
     │     Accept → confirm slot, issue QR + OTP
     │
     └─ Revenue dashboard: occupancy %, revenue/crate, utilization trend
```

### 4.2 Dynamic per-crate rates

- Base rate ₹0.35–0.60/kg/day (doc 03 §2.1), expressed per crate for UI simplicity.
- `occupancy_factor`: 1.0 at <50% occupancy; ramps to 1.4 at >90%.
- `urgency_factor`: discount up to 30% when a slot would otherwise sit idle > 24h and a perishable lot is waiting (prevents spoilage waste).
- Operator can override manually; system suggests rate each morning from cached demand/price forecast.
- Rate changes pushed to FPO/farmer NRV cards in real time (so cold-store appears as a booking option when price-competitive).

### 4.3 Slot lifecycle

`Idle → Listed → Booked (QR/OTP) → Occupied → Vacated (receipt photo) → Idle`

The vacated-slot receipt photo (crate condition on exit) feeds the same feedback loop as §8, improving operator trust scores.

---

## 5. Adaptive Interface Design (Adaptive Interfaces per Adaption Labs)

The UI adapts along three axes: **connection**, **device**, and **language**. Rules are deterministic and config-driven.

### 5.1 Connection-based adaptation

| Connection | Visuals | Images | Video/onboarding | Data budget |
|------------|---------|--------|------------------|-------------|
| 4G / WiFi | Full UI, high-DPI photos | Full res | Onboarding video played | Unlimited |
| 3G | Standard UI | Compressed (WebP ≤ 100 KB) | No video | Moderate |
| 2G | Text-first, skeleton screens, no carousels | Thumbnails only, load-on-tap | None | < 50 KB/session |
| Offline | Cached view + "sync pending" badges | None new | None | 0 KB (queue only) |

### 5.2 Device-based adaptation

- **Budget Android (2 GB RAM):** Minimal JS bundle, reduced motion, large tap targets (≥ 48 dp), no heavy animations, lazy-loaded images.
- **Tablet (FPO cockpit):** Dense data board, multi-column pooling view.
- **Desktop/tablet (cold-store):** Full inventory grid, revenue charts.

### 5.3 Language-based adaptation

- Toggle: Marathi (Devanagari) / Hindi / English; persists locally.
- All prompts, countdowns, and TTS rendered in the selected language; Devanagari font fallback chain configured so glyphs never break on budget devices.
- Voice UI language matches selected language.

### 5.4 Accessibility rules (never color alone)

- Urgency chips always carry an icon + label (`🟢 SAFE`, `🟠 ACT`, `🔴 URGENT`) — red/green never used as the only signal (color-blind safe).
- High-contrast mode toggle; screen-reader `aria-label`s on every button; voice navigation for farmers with low literacy.
- Font sizes scale with system settings; minimum body text 16 sp.

---

## 6. Vernacular Accessibility & Localization

| Element | Implementation |
|---------|----------------|
| Primary language | Marathi (Devanagari), matching Ramesh/Nashik context |
| Secondary | Hindi, English |
| Voice input | WhatsApp voice notes (server STT) + in-app IVR (call-in number) |
| Voice output | TTS readback of confirmations, countdowns, booking refs in Marathi/Hindi |
| SMS | Unicode Marathi/Hindi; transliterated English fallback if encoding fails |
| IVR menu | DTMF + voice; short prompts, confirm-before-execute pattern |
| Error/fallback prompts | Vernacular, e.g., "नेटवर्क उपलब्ध नाही — ऑफलाइन जतन केले आहे, कनेक्ट होताच सिंक होईल" (No network — saved offline, will sync when connected) |

WhatsApp is the front door: a farmer never needs to install anything. Voice-note → reply with NRV cards as a WhatsApp template message (text + buttons), deep-linking into the PWA if installed.

---

## 7. 2G / SMS Fallback

When data is unavailable or exhausted, MandiPulse degrades gracefully to SMS/USSD.

### 7.1 SMS mode

- **Inbound:** Farmer SMS `MANDI <crop> <kg>` (Marathi/Hindi/English keywords accepted) to the shortcode.
- **Outbound:** SMS reply with top-3 mandi names, expected price, spoilage %, net/kg, and a booking reference — all in the farmer's language (Unicode Marathi/Hindi).
- **Booking:** Farmer SMS `BOOK <ref>` to confirm; operator receives a matching SMS with farmer contact and lot details.
- Fallback to plain ASCII/transliterated English if Devanagari SMS encoding fails.

### 7.2 USSD-style menu

Where USSD is supported (`*MANDIPULSE#` style), a session menu offers: 1) Check price, 2) Book transport, 3) Book cold store, 4) Receipt upload reminder.

### 7.3 Offline queue (always-on)

- Every farmer input is written to local IndexedDB first ("optimistic offline-first").
- Spoilage countdown continues locally from cached forecast.
- On any reconnection: resumeable chunked upload, then sync; if upload fails, exponential backoff retry.
- No data is ever lost due to a dropped 2G signal.

---

## 8. Post-Sale Receipt Photo Feedback Loop (closed loop)

The sale is not the end of the journey — it is the input that makes MandiPulse smarter.

1. **Prompt:** After delivery, farmer receives a Marathi/WhatsApp prompt: "विक्री झाली की? रसीदेचे फोटो पाठवा." (Sale done? Send receipt photo.)
2. **Capture:** Farmer photographs the weighment/receipt slip + condition of any unsold crates.
3. **Ingest:** Photo + sale outcome (price realized, actual spoilage at sale) stored against the lot ID.
4. **Recalibrate:** Feeds Adaption Labs AutoScientist (docs/02) to recalibrate the Q10 spoilage model and the NRV price forecast — tightening S_spoil error (±12% → tighter) and NRV accuracy (78% → higher).
5. **Reward:** Farmer earns "Pulse Points" and a trust score; higher trust = priority booking slots, lower commission, access to better cold-store rates.
6. **Loop back:** Updated model changes tomorrow's NRV cards and spoilage countdowns — the system improves with every sale.

---

## 9. UX Flow Diagrams

### 9.1 Farmer golden path (Mermaid)

```mermaid
flowchart TD
    A[Harvest ready] --> B[Open MandiPulse / WhatsApp]
    B --> C[Voice note Marathi + crate photo]
    C --> D[STT + ripeness m]
    D --> E[Q10 spoilage countdown]
    E --> F[Top-3 NRV mandi cards]
    F --> G{Farmer picks}
    G -->|Mandi| H[One-tap transport booking]
    G -->|Cold store| I[One-tap cold-store slot booking]
    H --> J[OTP + QR + driver contact]
    I --> J
    J --> K[Delivery & sale]
    K --> L[Receipt photo feedback loop]
    L --> M[Pulse Points + model recalibration]
```

### 9.2 FPO pooling path

```mermaid
flowchart LR
    F1[15-40 farmer lots arrive] --> F2[Pooled-lots board w/ countdowns]
    F2 --> F3[Pooling optimizer: shared reefer/mini-truck]
    F3 --> F4[One-tap bulk booking]
    F4 --> F5[Driver + cold-store assigned]
    F5 --> F6[QR slips per lot + WhatsApp/SMS to farmers]
    F6 --> F7[Offline queue: sync on reconnect]
```

### 9.3 Cold-storage slot path

```mermaid
flowchart LR
    C1[Chamber inventory] --> C2[List idle slots + per-crate rate]
    C2 --> C3[Dynamic pricing: occupancy × urgency]
    C3 --> C4[Booking request from farmer/FPO]
    C4 --> C5{Accept/Reject}
    C5 -->|Accept| C6[Confirm slot + QR/OTP]
    C5 -->|Reject| C3
    C6 --> C7[Occupied → Vacated: receipt photo]
    C7 --> C8[Idle + operator trust score]
```

---

## 10. Key Engineering Decisions for Downstream Teams

1. **Voice-first Marathi MVP:** WhatsApp + in-app IVR before any app-install flow; STT/TTS server-side so budget phones are not burdened.
2. **Offline-first PWA for FPO cockpit:** Service worker + IndexedDB; all actions queue locally and sync on reconnect.
3. **2G data budget < 50 KB/session:** Compressed/resumable uploads, skeleton progressive rendering, SMS/USSD fallback.
4. **Client-side Q10 countdown:** Runs from cached forecast when offline, so the spoilage clock never stops on patchy 2G.
5. **Accessibility by default:** Color + icon redundancy, ≥ 48 dp tap targets, screen-reader labels, high-contrast mode — never color alone.
6. **Single feedback loop:** Receipt photos feed both farmer trust/Pulse Points and model recalibration (spoilage + price).

---

## 11. Verification Commands & Acceptance Criteria

```bash
# 60-second golden path completable on simulated 2G
npx lighthouse https://mandipulse.app --preset=perf --throttling=rttt=400,downloadThroughput=250,uploadThroughput=150

# Offline queue + sync
python -c "from pwa.sync import OfflineQueue; q=OfflineQueue(); assert q.sync_on_reconnect()"

# Marathi voice STT round-trip
python -c "from stt import transcribe; assert transcribe('marathi_sample.ogg','mr') != ''"

# Accessibility: no color-only signals
npx axe docs/04-user-journey-and-ux.md  # placeholder for automated a11y audit

# Feedback loop closure
python -c "from feedback import ReceiptLoop; assert ReceiptLoop().closes_loop('lot_123')"
```

**Acceptance criteria:**
- [ ] Farmer completes capture → countdown → NRV cards → booking confirmation within 60 s on 2G simulation.
- [ ] Marathi voice note correctly transcribes crop, qty, maturity; confirmation read back in Marathi.
- [ ] Top-3 NRV cards computed per docs/03 §2, sorted by net/kg, with one-tap booking.
- [ ] Q10 spoilage countdown honors docs/03 §1 thresholds (divert at S > 0.85; crop-specific S_min).
- [ ] FPO cockpit functions fully offline and syncs on reconnect without data loss.
- [ ] Cold-store operator can list idle slots, set dynamic per-crate rates, accept/reject bookings.
- [ ] SMS/USSD fallback returns top-3 mandi + booking ref in the farmer's language.
- [ ] Post-sale receipt photo triggers feedback loop and awards Pulse Points.
- [ ] No UI element relies on color alone (icon + label redundancy throughout).

---

*End of document*.
