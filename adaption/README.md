# MandiPulse-Agri-50K — Adaption Labs Dataset & AutoScientist Pipeline

Sovereign Indian perishable agricultural supply-chain dataset & closed-loop model calibration pipeline built for the **Adaptics 2026 Grand Finals**.

## 4-Layer Dataset Architecture (50,000+ Physics-Verified Rows)

| Layer | Rows | Source | Credit Budget | Purpose |
| :--- | ---: | :--- | :--- | :--- |
| **L1 — Deterministic Q10 & NRV Physics Core** | 30,000 | `generate_corridor_dataset.py` (local, zero API cost) | ₹0 | Exact Arrhenius Q10 spoilage, NRV mandi arbitrage, chilling-injury blocks, shared-truck savings, and e-NWR pledge loan ground truth |
| **L2 — Adaption Forge (APMC + ICAR + WDRA)** | 8,000 | `run_adaption_forge_expand.py` + public bulletins | ~₹10,000 | Structures mandi fee rules, ICAR post-harvest handling guides, and WDRA e-NWR circulars |
| **L3 — Adaption Expand (12 Indian Dialects)** | 12,000 | `seed_dataset.jsonl` + `blueprint_rules.json` | ~₹14,000 | Expands Marathi/Hindi/English mandi slang & Devanagari units across 12 regional dialects |
| **L4 — AutoScientist LoRA Fine-Tuning + Eval** | 3B–8B LoRA | `run_autoscientist.py` | ~₹16,000 (+ reserve) | Co-optimizes training data & QLoRA adapter with held-out settlement accuracy gates |

## Quick Commands

```bash
# 1. Generate 50,000 local physics-verified + multilingual JSONL rows
python3 adaption/generate_corridor_dataset.py

# 2. Verify 100% chilling safety, Q10 benchmark (~34.0% at 36C 12h), and 0 PII leaks
python3 adaption/eval_benchmark.py
python3 -m unittest adaption/test_dataset_integrity.py

# 3. Preview Adaption Labs Forge/Expand pipeline safely (no credits spent)
python3 adaption/run_adaption_forge_expand.py --dry-run

# 4. Run a 500-row pilot on Adaption Labs using ADAPTION_API_KEY from .env
python3 adaption/run_adaption_forge_expand.py --pilot 500

# 5. Launch AutoScientist training job (use --dry-run first)
python3 adaption/run_autoscientist.py --dry-run
```
