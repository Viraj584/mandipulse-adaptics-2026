# DESIGN.md — MandiPulse

> Portable visual and interaction specification. Read this file before creating or modifying any UI component, page, or stylesheet.

**Design School / Reference Base:** DS-02 Scandinavian Restraint · Sanzo Wada `SW-146` (Field Daylight + Night Mandi)  
**Contract Reference:** `./design-contract.md`  
**Last Updated:** 2026-12-16

---

## Visual Direction & Atmosphere

- **Core intent:** A calm, sunlight-legible, zero-clutter harvest decision companion that lets an Indian smallholder farmer answer "Where should I send my crop today?" in under 60 seconds, while giving FPO managers and judges inspectable Q10 physics and Adaption Labs AI telemetry.
- **Primary mode:** Light-first (Field Daylight) with 1-click Dark mode toggle (Night Mandi) at full WCAG AA/AAA parity.
- **Surface philosophy:** Warm paper ground (`#f6f3eb`) with crisp white elevated cards (`#ffffff`) separated by `1px` stone hairlines (`#d6d1c4`); zero heavy drop shadows or blur walls.
- **Density target:** Balanced, airy farmer-first cards on Tab 1; structured tabular clarity on Tabs 2–4.
- **Hard bans:** No purple/cyan gradients, no glassmorphism blur, no emoji as UI icons, no eyebrow label above every heading, no fake forms or dead buttons.

## Color Tokens & Surface Elevation

| Token | Role | Light hex | Dark hex | Contrast / usage notes |
| :--- | :--- | :--- | :--- | :--- |
| `--ground` | Page canvas (60% area) | `#f6f3eb` | `#141614` | Daylight field paper / night charcoal |
| `--surface-1` | Default card / rail (30% area) | `#ffffff` | `#1d201d` | Primary container surface |
| `--surface-2` | Input well / hover fill | `#efebe0` | `#252a25` | Interactive nested surface |
| `--border-subtle` | Card borders & table rules | `#d6d1c4` | `#2f352f` | `1px` hairline |
| `--border-strong` | Active inputs & secondary buttons | `#a39d8e` | `#4a534a` | ≥3:1 against adjacent surface |
| `--ink-primary` | Headings, values, active icons | `#182019` | `#f2f0e9` | 15.1:1 light / 15.6:1 dark (AAA) |
| `--ink-secondary` | Descriptions, metadata, headers | `#4b544c` | `#a8b0a8` | 7.2:1 light / 7.8:1 dark (AAA) |
| `--accent-primary` | Primary CTA, profit/safe state (`SW-146` Diamine Green) | `#1a7444` | `#34a867` | Label `#ffffff` (light) / `#0e1711` (dark) |
| `--accent-secondary` | Hold/amber warning, highlights (`SW-146` Khaki) | `#bc892b` | `#e5a93c` | Always paired with dark ink `#182019` on fill |
| `--status-danger` | High spoilage / chilling-injury block | `#b83227` | `#e05a47` | Paired with text + alert icon (never color-only) |

## Typography Scale & Pairing

- **Display font:** `Plus Jakarta Sans` — weights `600, 700`, tracking `-0.025em`
- **UI Sans font:** `Inter`, `Noto Sans Devanagari`, system-ui — weights `400, 500, 600`
- **Tabular Mono font:** `JetBrains Mono` — weights `500, 600`, `font-variant-numeric: tabular-nums` on every ₹ figure, %, °C, km, and OTP code

## Spacing, Geometry & Touch Targets

- **Allowed spacing scale (px):** `4, 8, 12, 16, 24, 32, 48`
- **Touch targets:** All standalone farmer controls ≥`48×48px` hit area; mobile navigation pinned in a 4-item bottom thumb dock (`h-16`).
- **Radii:** `12px` cards, `8px` inner controls/buttons (concentric).
- **Inputs:** Minimum `48px` height and `16px` font size on mobile.

## Learned Taste Rules

- **[2026-12-16] [Farmer Navigation]:** Keep the farmer home screen limited to 3 clear visual steps (Harvest Input → Big Traffic-Light Recommendation → One-Tap Action/SMS) and move deeper multi-mandi charts, pooling tables, and Adaption Labs AI traces to dedicated tabs so first-time rural users are never overwhelmed.
