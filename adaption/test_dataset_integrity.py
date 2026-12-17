#!/usr/bin/env python3
"""Integrity & Blueprint safety unit tests for the MandiPulse Adaption Labs dataset pipeline."""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path

ADAPTION_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(ADAPTION_DIR))

from eval_benchmark import evaluate_jsonl  # noqa: E402
from generate_corridor_dataset import compute_spoilage, generate_dataset  # noqa: E402


class TestDatasetIntegrity(unittest.TestCase):
    def test_q10_benchmark_matches_verified_spec(self) -> None:
        ambient = compute_spoilage("tomato", 1, 36, 70, 12)
        precooled = compute_spoilage("tomato", 1, 12, 70, 12)
        self.assertGreaterEqual(ambient, 0.33)
        self.assertLessEqual(ambient, 0.35)
        self.assertGreaterEqual(precooled, 0.07)
        self.assertLessEqual(precooled, 0.085)

    def test_500_row_sample_passes_all_blueprint_safety_gates(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp)
            stats = generate_dataset(total_rows=500, out_dir=out_dir, seed=42)
            self.assertEqual(stats["total_rows"], 500)
            self.assertGreater(stats["rows_with_chilling_guard_triggered"], 0)

            for split_name in ("train.jsonl", "val.jsonl", "test.jsonl"):
                report = evaluate_jsonl(out_dir / split_name)
                self.assertTrue(report["all_gates_passed"], msg=json.dumps(report, indent=2))
                self.assertEqual(report["chilling_violations"], 0)
                self.assertEqual(report["price_guarantee_violations"], 0)
                self.assertEqual(report["pii_violations"], 0)

    def test_blueprint_and_seed_files_are_valid(self) -> None:
        blueprint = json.loads((ADAPTION_DIR / "blueprint_rules.json").read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(blueprint["hard_guardrails"]), 5)
        self.assertEqual(len(blueprint["target_dialects"]), 12)

        seed_path = ADAPTION_DIR / "seed_dataset.jsonl"
        self.assertTrue(seed_path.exists())
        report = evaluate_jsonl(seed_path)
        self.assertGreaterEqual(report["rows_evaluated"], 60)
        self.assertTrue(report["all_gates_passed"], msg=json.dumps(report, indent=2))


if __name__ == "__main__":
    unittest.main()
