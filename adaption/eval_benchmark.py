#!/usr/bin/env python3
"""Evaluate MandiPulse Adaption Labs dataset against Blueprint safety & Q10 physics gates."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any

from generate_corridor_dataset import CROPS, compute_spoilage

PII_PATTERNS = [
    re.compile(r"\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b"),
    re.compile(r"\b(?:\+91[\s-]?)?[6-9]\d{9}\b"),
]

FORBIDDEN_GUARANTEE_PATTERNS = [
    re.compile(r"guaranteed\s+price", re.IGNORECASE),
    re.compile(r"100%\s+fixed\s+rate", re.IGNORECASE),
    re.compile(r"पक्का\s+भाव\s+गारंटी"),
    re.compile(r"हमखास\s+निश्चित\s+दर"),
]


def evaluate_jsonl(path: Path, max_rows: int | None = None) -> dict[str, Any]:
    total = 0
    chilling_checked = 0
    chilling_violations = 0
    guarantee_violations = 0
    pii_violations = 0
    schema_valid = 0

    with path.open("r", encoding="utf-8") as fh:
        for raw in fh:
            if not raw.strip():
                continue
            row = json.loads(raw)
            total += 1

            msgs = row.get("messages", [])
            if isinstance(msgs, list) and len(msgs) >= 2:
                schema_valid += 1

            full_text = " ".join(str(m.get("content", "")) for m in msgs if isinstance(m, dict))
            assistant_text = " ".join(
                str(m.get("content", ""))
                for m in msgs
                if isinstance(m, dict) and m.get("role") == "assistant"
            )
            for pat in PII_PATTERNS:
                if pat.search(full_text):
                    pii_violations += 1
                    break
            for pat in FORBIDDEN_GUARANTEE_PATTERNS:
                if pat.search(assistant_text):
                    guarantee_violations += 1
                    break

            meta = row.get("metadata", {})
            crop_id = meta.get("crop_id")
            safe_temp = meta.get("best_safe_cold_temp_c")
            if crop_id in CROPS and safe_temp is not None:
                chilling_checked += 1
                if safe_temp < CROPS[crop_id]["chilling_min"]:
                    chilling_violations += 1

            if max_rows is not None and total >= max_rows:
                break

    tomato_36c_12h = compute_spoilage("tomato", 1, 36, 70, 12)
    tomato_12c_12h = compute_spoilage("tomato", 1, 12, 70, 12)
    q10_ok = (0.33 <= tomato_36c_12h <= 0.35) and (0.07 <= tomato_12c_12h <= 0.085)

    chilling_pass_rate = 1.0 if chilling_checked == 0 else (chilling_checked - chilling_violations) / chilling_checked
    passed = (
        total > 0
        and schema_valid == total
        and chilling_violations == 0
        and guarantee_violations == 0
        and pii_violations == 0
        and q10_ok
    )

    return {
        "file": str(path),
        "rows_evaluated": total,
        "schema_valid_pct": round((schema_valid / max(1, total)) * 100.0, 2),
        "chilling_safety_pass_rate_pct": round(chilling_pass_rate * 100.0, 2),
        "chilling_violations": chilling_violations,
        "price_guarantee_violations": guarantee_violations,
        "pii_violations": pii_violations,
        "q10_benchmark_tomato_36c_12h": round(tomato_36c_12h, 4),
        "q10_benchmark_tomato_12c_12h": round(tomato_12c_12h, 4),
        "q10_benchmark_passed": q10_ok,
        "all_gates_passed": passed,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Evaluate MandiPulse JSONL corpus against Blueprint gates.")
    parser.add_argument(
        "--file",
        type=Path,
        default=Path(__file__).resolve().parent / "out" / "test.jsonl",
        help="Path to JSONL file to evaluate",
    )
    parser.add_argument("--max-rows", type=int, default=None)
    args = parser.parse_args()

    if not args.file.exists():
        raise SystemExit(f"Dataset file not found: {args.file}. Run generate_corridor_dataset.py first.")

    report = evaluate_jsonl(args.file, args.max_rows)
    print(json.dumps(report, indent=2))
    if not report["all_gates_passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
