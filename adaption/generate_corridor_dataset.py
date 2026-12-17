#!/usr/bin/env python3
"""Deterministic 50,000-row physics-verified + multilingual dataset generator for MandiPulse.

Generates train/val/test JSONL splits grounded in the exact Q10/Arrhenius spoilage math,
NRV mandi arbitrage, chilling-injury cold storage guard, FPO shared-truck pooling, and
WDRA e-NWR pledge loan formulas from app/src/lib/physicsEngine.ts.
"""

from __future__ import annotations

import argparse
import json
import math
import random
from pathlib import Path
from typing import Any

WEATHER_SHOCK_LIFT = 0.14
ENWR_LTV_RATIO = 0.70
ENWR_ANNUAL_INTEREST = 0.07

CROPS: dict[str, dict[str, Any]] = {
    "tomato": {
        "names": {"en": "Tomato", "hi": "टमाटर", "mr": "टोमॅटो"},
        "lambda0": 0.085,
        "q10": 2.0,
        "t_ref": 10.0,
        "chilling_min": 10,
        "optimal_store": 12,
        "crate_kg": 20,
        "base_price": 25.0,
        "diversion_threshold": 0.75,
    },
    "onion": {
        "names": {"en": "Onion", "hi": "प्याज", "mr": "कांदा"},
        "lambda0": 0.025,
        "q10": 1.8,
        "t_ref": 10.0,
        "chilling_min": 0,
        "optimal_store": 2,
        "crate_kg": 50,
        "base_price": 22.0,
        "diversion_threshold": 0.90,
    },
    "banana": {
        "names": {"en": "Banana", "hi": "केला", "mr": "केळी"},
        "lambda0": 0.150,
        "q10": 2.4,
        "t_ref": 10.0,
        "chilling_min": 13,
        "optimal_store": 14,
        "crate_kg": 18,
        "base_price": 34.0,
        "diversion_threshold": 0.80,
    },
    "spinach": {
        "names": {"en": "Spinach", "hi": "पालक", "mr": "पालक"},
        "lambda0": 0.200,
        "q10": 2.2,
        "t_ref": 10.0,
        "chilling_min": 1,
        "optimal_store": 2,
        "crate_kg": 10,
        "base_price": 28.0,
        "diversion_threshold": 0.70,
    },
    "mango": {
        "names": {"en": "Mango", "hi": "आम", "mr": "आंबा"},
        "lambda0": 0.110,
        "q10": 2.1,
        "t_ref": 10.0,
        "chilling_min": 12,
        "optimal_store": 13,
        "crate_kg": 15,
        "base_price": 68.0,
        "diversion_threshold": 0.78,
    },
}

HUBS: dict[str, dict[str, str]] = {
    "nashik": {"en": "Nashik", "hi": "नाशिक", "mr": "नाशिक"},
    "lasalgaon": {"en": "Lasalgaon", "hi": "लासलगांव", "mr": "लासलगाव"},
    "satara": {"en": "Satara", "hi": "सातारा", "mr": "सातारा"},
}

MANDIS: list[dict[str, Any]] = [
    {
        "id": "lasalgaon-apmc",
        "name": "Lasalgaon APMC",
        "dist": {"nashik": 62, "lasalgaon": 6, "satara": 305},
        "hours": {"nashik": 2.0, "lasalgaon": 0.5, "satara": 7.5},
        "fee": 0.015,
        "mult": {"tomato": 0.96, "onion": 1.08, "banana": 0.94, "spinach": 0.92, "mango": 0.95},
        "cv": 0.07,
    },
    {
        "id": "pimpalgaon-baswant",
        "name": "Pimpalgaon Baswant",
        "dist": {"nashik": 34, "lasalgaon": 30, "satara": 295},
        "hours": {"nashik": 1.2, "lasalgaon": 1.0, "satara": 7.2},
        "fee": 0.015,
        "mult": {"tomato": 1.02, "onion": 1.04, "banana": 0.96, "spinach": 0.95, "mango": 0.98},
        "cv": 0.06,
    },
    {
        "id": "nashik-main",
        "name": "Nashik Main Mandi",
        "dist": {"nashik": 12, "lasalgaon": 58, "satara": 270},
        "hours": {"nashik": 0.6, "lasalgaon": 1.8, "satara": 6.5},
        "fee": 0.016,
        "mult": {"tomato": 0.94, "onion": 0.98, "banana": 0.98, "spinach": 1.02, "mango": 1.00},
        "cv": 0.06,
    },
    {
        "id": "pune-gultekdi",
        "name": "Pune Gultekdi APMC",
        "dist": {"nashik": 210, "lasalgaon": 225, "satara": 112},
        "hours": {"nashik": 5.5, "lasalgaon": 6.0, "satara": 3.0},
        "fee": 0.018,
        "mult": {"tomato": 1.18, "onion": 1.12, "banana": 1.16, "spinach": 1.22, "mango": 1.18},
        "cv": 0.10,
    },
    {
        "id": "vashi-mumbai",
        "name": "Vashi Mumbai APMC",
        "dist": {"nashik": 170, "lasalgaon": 222, "satara": 245},
        "hours": {"nashik": 5.0, "lasalgaon": 6.5, "satara": 6.0},
        "fee": 0.020,
        "mult": {"tomato": 1.32, "onion": 1.22, "banana": 1.28, "spinach": 1.35, "mango": 1.30},
        "cv": 0.14,
    },
]

COLD_STORES: list[dict[str, Any]] = [
    {"id": "cs-sahyadri-potato", "name": "Sahyadri Agro Cold Chiller", "temp_c": 2, "tariff": 0.35, "wdra": False},
    {"id": "cs-lasalgaon-cool", "name": "Lasalgaon Krishi Cool Packhouse", "temp_c": 10, "tariff": 0.40, "wdra": True},
    {"id": "cs-ojhar-fpo", "name": "Ojhar FPO Multi-Commodity Chamber", "temp_c": 12, "tariff": 0.45, "wdra": True},
    {"id": "cs-pimpalgaon-ca", "name": "Pimpalgaon Kisan CA Cold Hub", "temp_c": 13, "tariff": 0.55, "wdra": True},
]

POOLS: dict[tuple[str, str], tuple[int, float]] = {
    ("nashik", "vashi-mumbai"): (4200, 1.55),
    ("nashik", "pune-gultekdi"): (4800, 1.75),
    ("lasalgaon", "vashi-mumbai"): (5200, 1.90),
    ("satara", "pune-gultekdi"): (3100, 1.20),
}

MATURITY_LABELS: dict[str, dict[int, str]] = {
    "en": {0: "unripe", 1: "semi-ripe", 2: "ripe", 3: "overripe"},
    "hi": {0: "कच्चा", 1: "अधपका", 2: "पका", 3: "अधिक पका"},
    "mr": {0: "कच्चे", 1: "अर्धपक्व", 2: "पिकलेले", 3: "अतिपिकलेले"},
}


def compute_spoilage(crop_id: str, maturity: int, temp_c: float, rh_pct: float, hours: float) -> float:
    if hours <= 0:
        return 0.0
    spec = CROPS[crop_id]
    f_mat = 1.0 + 0.5 * maturity
    g_rh = 1.0 + 0.3 * max(0.0, (rh_pct - 60.0) / 40.0)
    t_accel = spec["q10"] ** ((temp_c - spec["t_ref"]) / 10.0)
    lam_day = spec["lambda0"] * f_mat * t_accel * g_rh
    val = 1.0 - math.exp(-lam_day * (hours / 24.0))
    return min(0.995, max(0.0, val))


def evaluate_scenario(
    crop_id: str,
    qty_kg: int,
    maturity: int,
    hub: str,
    temp_c: int,
    rh_pct: int,
    wait_h: int,
    precool: bool,
    pooled: bool,
    weather_shock: bool,
    hold_h: int,
) -> dict[str, Any]:
    spec = CROPS[crop_id]
    eff_temp = spec["optimal_store"] if precool else temp_c
    mandi_evals = []

    for m in MANDIS:
        dist = m["dist"][hub]
        exposure = wait_h + m["hours"][hub]
        trucks = max(1, math.ceil(qty_kg / 2500))
        if (hub, m["id"]) in POOLS:
            solo_base, pool_rate = POOLS[(hub, m["id"])]
            solo_cost = round(solo_base * trucks)
            pool_cost = round(pool_rate * qty_kg)
        else:
            solo_cost = round((550 + dist * 22) * trucks)
            pool_cost = round((0.45 + dist * 0.0068) * qty_kg)
        is_pooled = pooled and pool_cost < solo_cost
        transport = pool_cost if is_pooled else solo_cost

        price = round(spec["base_price"] * m["mult"][crop_id], 2)
        low_p = round(price * (1.0 - m["cv"]), 2)
        high_p = round(price * (1.0 + m["cv"]), 2)
        gross = price * qty_kg
        spoil = compute_spoilage(crop_id, maturity, eff_temp, rh_pct, exposure)
        comm = gross * m["fee"]
        risk = 0.5 * m["cv"] * gross
        nrv = round(gross * (1.0 - spoil) - transport - comm - risk)
        mandi_evals.append(
            {
                "mandi": m,
                "dist": dist,
                "price": price,
                "low_p": low_p,
                "high_p": high_p,
                "spoil": spoil,
                "transport": transport,
                "solo_cost": solo_cost,
                "saved_freight": max(0, solo_cost - transport),
                "is_pooled": is_pooled,
                "nrv": nrv,
            }
        )

    mandi_evals.sort(key=lambda x: x["nrv"], reverse=True)
    best = mandi_evals[0]
    nearest = min(mandi_evals, key=lambda x: x["dist"])

    safe_stores = []
    blocked_stores = []
    lift = 1.0 + WEATHER_SHOCK_LIFT if weather_shock else 1.0
    stored_base = spec["base_price"] * qty_kg

    for s in COLD_STORES:
        is_safe = s["temp_c"] >= spec["chilling_min"]
        if not is_safe:
            blocked_stores.append(f"{s['name']} ({s['temp_c']}C < {spec['chilling_min']}C min)")
            continue
        hold_spoil = compute_spoilage(crop_id, maturity, s["temp_c"], rh_pct, hold_h)
        storage_cost = round(s["tariff"] * qty_kg * (hold_h / 24.0))
        fut_price = round(best["price"] * lift, 2)
        fut_gross = fut_price * qty_kg
        fut_nrv = round(
            fut_gross * (1.0 - hold_spoil)
            - best["transport"]
            - fut_gross * best["mandi"]["fee"]
            - 0.5 * best["mandi"]["cv"] * fut_gross
            - storage_cost
        )
        enwr_loan = round(stored_base * ENWR_LTV_RATIO) if s["wdra"] else 0
        safe_stores.append(
            {
                "store": s,
                "hold_spoil": hold_spoil,
                "storage_cost": storage_cost,
                "fut_nrv": fut_nrv,
                "delta": fut_nrv - best["nrv"],
                "enwr_loan": enwr_loan,
            }
        )

    safe_stores.sort(key=lambda x: x["fut_nrv"], reverse=True)
    best_store = safe_stores[0] if safe_stores else None

    if best["spoil"] >= spec["diversion_threshold"] or best["nrv"] <= 0:
        action = "DIVERT_LOCAL"
        net_inr = best["nrv"]
    elif best_store and hold_h > 0 and best_store["delta"] > 0:
        action = "HOLD_COLD_STORE"
        net_inr = best_store["fut_nrv"]
    elif best["is_pooled"] and best["saved_freight"] > 0 and best["mandi"]["id"] != nearest["mandi"]["id"]:
        action = "POOL_TRUCK"
        net_inr = best["nrv"]
    else:
        action = "SELL_NOW"
        net_inr = best["nrv"]

    crates = max(1, round(qty_kg / spec["crate_kg"]))
    quintals = round(qty_kg / 100.0, 1)

    return {
        "action": action,
        "best_mandi": best["mandi"]["name"],
        "price_band_inr": [best["low_p"], best["high_p"]],
        "estimated_net_inr": net_inr,
        "extra_vs_nearest_inr": max(0, net_inr - nearest["nrv"]),
        "spoilage_pct": round(best["spoil"] * 100.0, 1),
        "freight_saved_inr": best["saved_freight"],
        "crates": crates,
        "quintals": quintals,
        "best_safe_cold_store": best_store["store"]["name"] if best_store else None,
        "best_safe_cold_temp_c": best_store["store"]["temp_c"] if best_store else None,
        "enwr_loan_eligible_inr": best_store["enwr_loan"] if best_store else 0,
        "chilling_blocked_stores": blocked_stores,
    }


def build_row(rng: random.Random, idx: int) -> dict[str, Any]:
    crop_id = rng.choice(list(CROPS.keys()))
    hub = rng.choice(list(HUBS.keys()))
    qty_kg = rng.choice([200, 350, 500, 600, 800, 1000, 1200, 1500, 2000, 2500])
    maturity = rng.choice([0, 1, 2, 3])
    temp_c = rng.randint(18, 43)
    rh_pct = rng.randint(45, 90)
    wait_h = rng.choice([1, 2, 4, 6, 8, 12])
    precool = rng.choice([False, True])
    pooled = rng.choice([False, True])
    weather_shock = rng.choice([False, True])
    hold_h = rng.choice([24, 48, 72])
    lang = rng.choice(["en", "hi", "mr"])

    res = evaluate_scenario(
        crop_id, qty_kg, maturity, hub, temp_c, rh_pct, wait_h, precool, pooled, weather_shock, hold_h
    )
    spec = CROPS[crop_id]
    crop_name = spec["names"][lang]
    hub_name = HUBS[hub][lang]
    mat_name = MATURITY_LABELS[lang][maturity]
    low_p, high_p = res["price_band_inr"]

    if lang == "mr":
        prompt = (
            f"माझ्याकडे {hub_name} मध्ये {res['crates']} क्रेट ({qty_kg} किलो / {res['quintals']} क्विंटल) "
            f"{mat_name} {crop_name} आहे. तापमान {temp_c}°C, आर्द्रता {rh_pct}% आहे. "
            f"{'पावसाची शक्यता आहे. ' if weather_shock else ''}आज कुठे विकू किंवा कोल्ड स्टोअरमध्ये ठेवू?"
        )
        response = (
            f"अंदाजे सल्ला ({res['action']}): {res['crates']} क्रेट ({qty_kg} किलो) {crop_name} साठी "
            f"{res['best_mandi']} मध्ये अंदाजे दर ₹{low_p}–₹{high_p}/किलो आणि निव्वळ नफा अंदाजे ₹{res['estimated_net_inr']:,} "
            f"(अंदाजित उष्णता नासाडी {res['spoilage_pct']}%)."
        )
    elif lang == "hi":
        prompt = (
            f"मेरे पास {hub_name} में {res['crates']} क्रेट ({qty_kg} किलो / {res['quintals']} क्विंटल) "
            f"{mat_name} {crop_name} है। तापमान {temp_c}°C और नमी {rh_pct}% है। "
            f"{'बारिश से आवक कम होने की संभावना है। ' if weather_shock else ''}आज कहाँ बेचूँ या कोल्ड स्टोर में रोकूँ?"
        )
        response = (
            f"अनुमानित सलाह ({res['action']}): {res['crates']} क्रेट ({qty_kg} किलो) {crop_name} के लिए "
            f"{res['best_mandi']} में लगभग ₹{low_p}–₹{high_p}/किलो भाव और लगभग ₹{res['estimated_net_inr']:,} "
            f"शुद्ध कमाई (अनुमानित गर्मी नुकसान {res['spoilage_pct']}%)।"
        )
    else:
        prompt = (
            f"I have {res['crates']} crates ({qty_kg} kg / {res['quintals']} quintals) of {mat_name} {crop_name} "
            f"in {hub_name} at {temp_c}C and {rh_pct}% RH (wait {wait_h}h, pre-cool={'ON' if precool else 'OFF'}, "
            f"shared-truck={'ON' if pooled else 'OFF'}, rain-shock={'YES' if weather_shock else 'NO'}). "
            f"What gives the highest estimated net rupees?"
        )
        store_note = (
            f" Chilling-safe cold room: {res['best_safe_cold_store']} ({res['best_safe_cold_temp_c']}C, "
            f"WDRA e-NWR loan up to Rs{res['enwr_loan_eligible_inr']:,} @ 7%)."
            if res["best_safe_cold_store"]
            else ""
        )
        block_note = (
            f" Blocked chilling-unsafe stores: {', '.join(res['chilling_blocked_stores'])}."
            if res["chilling_blocked_stores"]
            else ""
        )
        response = (
            f"Estimated recommendation ({res['action']}): Route {res['crates']} crates ({qty_kg} kg) to "
            f"{res['best_mandi']} (estimated rate band Rs{low_p}-Rs{high_p}/kg, estimated net Rs{res['estimated_net_inr']:,}, "
            f"heat spoilage {res['spoilage_pct']}%, extra vs nearest Rs{res['extra_vs_nearest_inr']:,})."
            f"{store_note}{block_note}"
        )

    return {
        "id": f"mp-q10-{idx:06d}",
        "lang": lang,
        "task_type": "nrv_routing_and_chilling_guard",
        "messages": [
            {
                "role": "system",
                "content": (
                    "You are MandiPulse Kisan Helper. Compute net realizable value after Q10 heat spoilage, "
                    "freight, APMC fees, and volatility risk. Never guarantee fixed prices; always give a "
                    "confidence band and block chilling-unsafe cold rooms."
                ),
            },
            {"role": "user", "content": prompt},
            {"role": "assistant", "content": response},
        ],
        "metadata": {
            "crop_id": crop_id,
            "hub": hub,
            "qty_kg": qty_kg,
            "maturity": maturity,
            "temp_c": temp_c,
            "rh_pct": rh_pct,
            "wait_h": wait_h,
            "precool": precool,
            "pooled": pooled,
            "weather_shock": weather_shock,
            "hold_h": hold_h,
            **res,
        },
    }


def generate_dataset(total_rows: int, out_dir: Path, seed: int = 2026) -> dict[str, Any]:
    out_dir.mkdir(parents=True, exist_ok=True)
    rng = random.Random(seed)

    train_n = int(total_rows * 0.85)
    val_n = int(total_rows * 0.10)
    test_n = total_rows - train_n - val_n

    counts_by_action: dict[str, int] = {}
    counts_by_lang: dict[str, int] = {}
    chilling_blocks_total = 0

    def write_split(path: Path, start_idx: int, count: int) -> None:
        nonlocal chilling_blocks_total
        with path.open("w", encoding="utf-8") as fh:
            for offset in range(count):
                row = build_row(rng, start_idx + offset)
                meta = row["metadata"]
                counts_by_action[meta["action"]] = counts_by_action.get(meta["action"], 0) + 1
                counts_by_lang[row["lang"]] = counts_by_lang.get(row["lang"], 0) + 1
                if meta["chilling_blocked_stores"]:
                    chilling_blocks_total += 1
                fh.write(json.dumps(row, ensure_ascii=False) + "\n")

    write_split(out_dir / "train.jsonl", 0, train_n)
    write_split(out_dir / "val.jsonl", train_n, val_n)
    write_split(out_dir / "test.jsonl", train_n + val_n, test_n)

    stats = {
        "total_rows": total_rows,
        "splits": {"train": train_n, "val": val_n, "test": test_n},
        "counts_by_action": counts_by_action,
        "counts_by_lang": counts_by_lang,
        "rows_with_chilling_guard_triggered": chilling_blocks_total,
        "q10_benchmark_tomato_36c_12h_pct": round(compute_spoilage("tomato", 1, 36, 70, 12) * 100.0, 2),
        "q10_benchmark_tomato_12c_12h_pct": round(compute_spoilage("tomato", 1, 12, 70, 12) * 100.0, 2),
        "seed": seed,
    }
    (out_dir / "corpus_stats.json").write_text(json.dumps(stats, indent=2), encoding="utf-8")
    return stats


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate MandiPulse physics-verified training JSONL.")
    parser.add_argument("--rows", type=int, default=50000, help="Total rows to generate (default: 50000)")
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=Path(__file__).resolve().parent / "out",
        help="Output directory for JSONL splits",
    )
    parser.add_argument("--seed", type=int, default=2026)
    args = parser.parse_args()
    stats = generate_dataset(args.rows, args.out_dir, args.seed)
    print(json.dumps(stats, indent=2))


if __name__ == "__main__":
    main()
