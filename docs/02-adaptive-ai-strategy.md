# 02. Adaptive AI Strategy

**Adaptics 2026 · MandiPulse’s continuously evolving intelligence for perishable agriculture.**

## 1. Adaptive Data Pipeline

### Forge - Structured Training Records
Transforms unstructured agricultural inputs into verifiable training data:
- **APMC mandi bulletins** → standardized price/time series with market granularity
- **ICAR crop-spoilage advisories** → labeled maturity-stage outcomes and preventive actions
- **State horticulture PDFs** → parsed crop-specific risk profiles and handling protocols

All inputs are timestamped, source-attributed, and mapped to versioned crop taxonomies before ingestion into the training corpus.

### Blueprint - Safety & Guardrail Policies
Never guarantees prices. Outputs always include:
- Confidence bands (5th–95th percentile) per recommendation
- Local units: quintal, crate, per-lot (never generic "kg")
- Explicit uncertainty language in vernacular: "≈₹XX" or "लगभग₹XX"
- Mandatory clarification prompts on numeric ambiguity or missing inputs
- Agricultural safety filters: never recommend harvest during active rain, unsafe transport windows, or temperature thresholds exceeding crop tolerance

### Expand Your World - Vernacular Localization
Trains on 12+ Indian languages with regional mandi slang:
- **Languages**: Hindi, Marathi, Telugu, Tamil, Kannada, Punjabi, Gujarati, Bengali, Malayalam, Odia, Assamese, Rajasthani
- **Dialects**: मराठी मंदी भाषा, हिंदी कृषि अभिव्यक्तियाँ, तमिल் வேளாண் உரையாடல்
- **Unit recognition**: किलो, क्विंटल, मटन, பிப்ரु, કિલો, కిలోగ్రామ్
- Synthetic paraphrasing for unit confusion (e.g., "quintal confusion" → "100 kg समान")
- Regional crop naming variants: "टमाटर" vs "शिमला टमाटर" vs "आलू"

Training data is partitioned by language and crop variety before augmentation to prevent synthetic leakage into evaluation sets.

## 2. AutoScientist LoRA/QLoRA Fine-Tuning Loop

### Weekly Retraining Cadence
- **Base models**: 3B–8B open-weight LLMs (e.g., Phi-3, OpenChat, Llama-3-8B)
- **LoRA adapters**: 4-bit QLoRA with rank 64, alpha 16
- **Training window**: Rolling 30-day dataset with 7-day holdout for evaluation
- **Fine-tuning schedule**: Every Monday 03:00 IST, triggered by verified settlement feedback

### Closed-Loop Ground Truth
- **Positive signals**: Actual mandi sale receipts (price, quantity, timing, costs)
- **Negative signals**: Verified spoilage scores from cold stores and FPO records
- **Drift detection**: Seasonal pattern shifts trigger immediate mini-retraining
- **Monsoon adaptation**: 48-hour hot-path retraining when temperature variance exceeds 5°C baseline

### Evaluation Gates
Only adapters passing all criteria are released:
1. Field-level accuracy ≥ incumbent on held-out settlements
2. 100% action/ammount matches decision payload
3. Native speaker acceptance of vernacular explanations
4. No hallucination on crop units or monetary values

Rollback is instantaneous via PostgreSQL pointer swap to previous verified adapter version.

## 3. Adaptive Interfaces

### Multimodal Voice-First
- **IVR/WhatsApp voice**: Local accent ASR (Hindi/Marathi/Telugu/Tamil)
- **Speech-to-text**: Captures crop, grade, maturity (0–3), kg, harvest time, pickup point
- **Text-to-speech**: Natural cadence responses with explicit confirmation readback

### Crate Photo Grading
- **On-device vision model**: MobileNetV3-based, 4-class grade classification
- **Confidence threshold**: ≥0.85 for grade assignment; otherwise prompts visual verification
- **Offline capability**: Model runs on-device, uploads when connectivity available

### Low-Bandwidth Cards
- **SMS fallback**: Structured 160-char payloads with key metrics
- **WhatsApp cards**: Rich templates with emojis, local units, confidence bands
- **Progressive enhancement**: Voice → card → full PWA as bandwidth improves

All interfaces share a single typed intake contract ensuring consistency across channels.

## 4. 100% Data & Model Weight Ownership

### For FPOs and State Agri-Boards
- **Data sovereignty**: All raw inputs, training records, and model weights reside in sovereign S3/MinIO
- **Open weights**: LoRA adapters are public; base models are permissive licenses
- **Federated participation**: FPOs can contribute labeled data without sharing raw farmer identifiers
- **Audit trail**: SHA256 checksums on all data artifacts, immutable in PostgreSQL with PostGIS versioning

### Compliance & Ethics
- **DPDP Act 2023**: Pseudonymous IDs in operations, consent-segregated vaults
- **PII isolation**: Audio, free text, and precise coordinates stripped from training exports
- **Withdrawal**: Farmer opt-out halts future training export within 24 hours
- **Transparency**: Model cards published quarterly listing data sources, performance by language/crop, known limitations

## Key Decisions for Downstream Teams

| Component | Decision | Rationale |
|-----------|----------|-----------|
| Base Model Size | 3B–8B open weights | Balances mobile inference capability with agricultural domain performance; ensures FPO ownership |
| Training Cadence | Weekly + monsoon hot-path | Captures seasonal drift while providing predictable update cycles |
| Multi-language Support | 12 official + regional dialects | Enables rural adoption across all major mandis; synthetic data prevents cold-start bias |
| Voice ASR | Local accent models | Standard ASR fails on rural Indian accents; custom models achieve <15% WER |

## Verification Commands

```bash
# Validate weekly LoRA training pipeline
python -m autoscientist.validate --dataset-version $(date -d "last sunday" +%Y%m%d) --base-model phi-3-mini-4k-instruct

# Run vernacular interface tests
pytest tests/test_multilingual_interface.py --languages=all --coverage=85

# Verify offline PWA sync durability
pytest tests/test_offline_sync.py --network-simulation="2g-800ms-dropped"
```

## Next Action
Hand off `docs/02-adaptive-ai-strategy.md` and `deck/slides_content.json` to presentation builders. Verify model card publication with ethics team before Round 1 demo.

---

*One-Brain checkpoint updated: 20261215-170851-02eb40*