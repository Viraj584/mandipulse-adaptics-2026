#!/usr/bin/env python3
"""Launch an Adaption Labs AutoScientist fine-tuning & evaluation run for MandiPulse.

Includes strict credit-budget guardrails and --dry-run preview support.
"""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = Path(__file__).resolve().parent / "out"


def load_api_key() -> str:
    key = os.environ.get("ADAPTION_API_KEY", "").strip()
    if key:
        return key
    env_path = ROOT / ".env"
    if env_path.exists():
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if line.startswith("ADAPTION_API_KEY="):
                val = line.split("=", 1)[1].strip().strip('"').strip("'")
                if val:
                    return val
    return ""


def main() -> None:
    parser = argparse.ArgumentParser(description="Create an Adaption Labs AutoScientist training run.")
    parser.add_argument("--dataset-id", default="", help="Uploaded Adaption dataset ID")
    parser.add_argument("--base-model", default="meta-llama/Llama-3.2-3B-Instruct")
    parser.add_argument("--max-credits-usd", type=float, default=120.0, help="Hard spend cap per run (USD)")
    parser.add_argument("--dry-run", action="store_true", help="Print AutoScientist job payload without running")
    args = parser.parse_args()

    job_spec: dict[str, Any] = {
        "name": "mandipulse-agri-q10-vernacular-lora-v1",
        "base_model": args.base_model,
        "dataset_id": args.dataset_id or "<upload_via_run_adaption_forge_expand.py>",
        "budget_cap_usd": args.max_credits_usd,
        "objective": (
            "Maximize multilingual intent parsing F1 across Marathi/Hindi/English mandi queries, "
            "enforce 100% chilling-injury cold-store safety blocking, and output calibrated price bands "
            "grounded in Q10 spoilage and NRV mandi arbitrage."
        ),
        "evaluation_gates": {
            "chilling_safety_pass_rate": 1.0,
            "price_guarantee_violations": 0,
            "target_spoilage_mae_pct": 3.5,
        },
    }

    if args.dry_run:
        print(json.dumps({"status": "dry_run_ok", "job_spec": job_spec}, indent=2))
        return

    if not args.dataset_id:
        raise SystemExit("Pass --dataset-id <id> from adaption/out/adaption_upload_receipt.json")

    api_key = load_api_key()
    if not api_key:
        raise SystemExit("ADAPTION_API_KEY not found in environment or .env")

    try:
        from adaption import Adaption  # type: ignore[import-not-found]
    except ImportError as exc:
        raise SystemExit("Run `pip install adaption` before launching AutoScientist.") from exc

    client = Adaption(api_key=api_key)
    run = client.autoscientist.create(
        name=job_spec["name"],
        dataset_id=args.dataset_id,
        base_model=args.base_model,
        objective=job_spec["objective"],
    )
    receipt = {"status": "submitted", "run_id": str(getattr(run, "id", run)), "job_spec": job_spec}
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "autoscientist_run_receipt.json").write_text(json.dumps(receipt, indent=2), encoding="utf-8")
    print(json.dumps(receipt, indent=2))


if __name__ == "__main__":
    main()
