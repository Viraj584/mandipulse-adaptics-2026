#!/usr/bin/env python3
"""Upload MandiPulse seed & physics datasets to Adaption Labs and run Forge/Blueprint/Expand.

Reads ADAPTION_API_KEY from environment or project .env file.
Supports --dry-run (0 credits) and --pilot N (small safe batch before full 50K run).
"""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
ADAPTION_DIR = Path(__file__).resolve().parent
OUT_DIR = ADAPTION_DIR / "out"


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


def prepare_pilot_file(source: Path, limit: int, dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    lines: list[str] = []
    with source.open("r", encoding="utf-8") as fh:
        for line in fh:
            if line.strip():
                lines.append(line)
            if len(lines) >= limit:
                break
    dest.write_text("".join(lines), encoding="utf-8")
    return dest


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Adaption Labs Forge, Blueprint & Expand pipeline.")
    parser.add_argument("--dry-run", action="store_true", help="Validate inputs without calling Adaption API.")
    parser.add_argument("--pilot", type=int, default=500, help="Number of train rows to upload (default: 500).")
    args = parser.parse_args()

    blueprint_path = ADAPTION_DIR / "blueprint_rules.json"
    seed_path = ADAPTION_DIR / "seed_dataset.jsonl"
    train_path = OUT_DIR / "train.jsonl"

    if not blueprint_path.exists() or not seed_path.exists():
        raise SystemExit("Missing adaption/blueprint_rules.json or adaption/seed_dataset.jsonl.")
    if not train_path.exists():
        raise SystemExit("Missing adaption/out/train.jsonl — run adaption/generate_corridor_dataset.py first.")

    blueprint = json.loads(blueprint_path.read_text(encoding="utf-8"))
    pilot_file = prepare_pilot_file(train_path, args.pilot, OUT_DIR / f"pilot_{args.pilot}.jsonl")

    plan_summary: dict[str, Any] = {
        "mode": "dry-run" if args.dry_run else "live",
        "blueprint_id": blueprint["blueprint_id"],
        "guardrails_count": len(blueprint["hard_guardrails"]),
        "target_dialects": blueprint["target_dialects"],
        "seed_file": str(seed_path),
        "pilot_file": str(pilot_file),
        "pilot_rows": args.pilot,
    }

    if args.dry_run:
        print(json.dumps({"status": "dry_run_ok", **plan_summary}, indent=2))
        return

    api_key = load_api_key()
    if not api_key:
        raise SystemExit("ADAPTION_API_KEY not found in environment or .env")

    try:
        from adaption import Adaption  # type: ignore[import-not-found]
    except ImportError as exc:
        raise SystemExit(
            "Adaption Python SDK not installed. Run `pip install adaption` and retry."
        ) from exc

    client = Adaption(api_key=api_key)
    seed_upload = client.datasets.upload_file(str(seed_path), name="mandipulse-seed-multilingual-v1")
    pilot_upload = client.datasets.upload_file(str(pilot_file), name=f"mandipulse-q10-pilot-{args.pilot}")

    result = {
        "status": "uploaded_ready_for_expand_and_autoscientist",
        "seed_dataset": str(getattr(seed_upload, "id", seed_upload)),
        "pilot_dataset": str(getattr(pilot_upload, "id", pilot_upload)),
        "blueprint_id": blueprint["blueprint_id"],
        "next_step": "python3 adaption/run_autoscientist.py --dataset-id <pilot_dataset_id>",
    }
    (OUT_DIR / "adaption_upload_receipt.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
