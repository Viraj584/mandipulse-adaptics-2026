import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  CloudRain,
  Flame,
  Headphones,
  MessageCircle,
  MessageSquareText,
  ShieldAlert,
  Snowflake,
  Truck,
  X,
} from 'lucide-react';
import { CROPS, ORIGIN_HUBS } from '../data/corridorData';
import {
  buildFarmerPlanMessage,
  buildSmsDeepLink,
  buildWhatsAppShareUrl,
} from '../lib/farmerShare';
import { actionLabel, MATURITY_LABELS, t } from '../lib/i18n';
import {
  analyzeCrateImagePixels,
  evaluateDecision,
  type CrateImageAnalysis,
} from '../lib/physicsEngine';
import type {
  CropId,
  DecisionRecommendation,
  HarvestLotInput,
  Lang,
  MaturityStage,
  OriginHubId,
} from '../types/mandipulse';

interface FarmerHomeTabProps {
  lang: Lang;
  input: HarvestLotInput;
  onUpdateInput: (patch: Partial<HarvestLotInput>) => void;
  recommendation: DecisionRecommendation;
  onQuickConfirm: () => void;
  onGoToTab: (tab: 'mandis' | 'pool' | 'ai') => void;
}

const CROP_ORDER: CropId[] = ['tomato', 'onion', 'banana', 'spinach', 'mango', 'grapes', 'potato', 'okra'];
const HUB_ORDER: OriginHubId[] = ['nashik', 'lasalgaon', 'satara', 'kolar', 'indore', 'anand'];
const QTY_PRESETS = [200, 500, 1000, 2000];

const SAMPLE_CRATES: Array<{
  id: string;
  stage: MaturityStage;
  label: string;
  rgb: [number, number, number];
}> = [
  { id: 'green', stage: 0, label: 'Green / Firm', rgb: [68, 150, 62] },
  { id: 'breaker', stage: 1, label: 'Half-Ripe', rgb: [216, 152, 54] },
  { id: 'ripe', stage: 2, label: 'Bright Red', rgb: [214, 58, 42] },
  { id: 'overripe', stage: 3, label: 'Dark / Soft', rgb: [78, 36, 28] },
];

const LOCAL_COPY: Record<
  Lang,
  {
    volatilityBuffer: string;
    coldStoreFee: string;
    pooledSaved: string;
    gateOtp: string;
    shareSectionTitle: string;
    kisanHelperTitle: string;
    kisanHelperSub: string;
    ofGrossKept: string;
    matchLabel: string;
    photoError: string;
    clearPhoto: string;
    photoAlt: string;
    perCrateUnit: string;
    boostSubtitle: string;
    activeState: string;
  }
> = {
  en: {
    volatilityBuffer: 'Market price volatility buffer',
    coldStoreFee: 'Cold storage fee',
    pooledSaved: 'Pooled savings',
    gateOtp: 'Gate OTP',
    shareSectionTitle: 'Dispatch & Share Plan',
    kisanHelperTitle: 'Prefer talking? Tap Kisan Helper (bottom-right)',
    kisanHelperSub: 'Live voice guidance in Marathi, Hindi & English',
    ofGrossKept: 'of sale value kept',
    matchLabel: 'match',
    photoError: 'Could not read that photo. Please try a clear daylight image.',
    clearPhoto: 'Clear',
    photoAlt: 'Uploaded crate photo preview',
    perCrateUnit: 'crate',
    boostSubtitle: 'Tap to see live extra rupees in your pocket',
    activeState: 'On',
  },
  hi: {
    volatilityBuffer: 'भाव उतार-चढ़ाव सुरक्षा',
    coldStoreFee: 'कोल्ड स्टोर शुल्क',
    pooledSaved: 'साझा बचत',
    gateOtp: 'गेट OTP',
    shareSectionTitle: 'डिस्पैच और प्लान साझा करें',
    kisanHelperTitle: 'बोलकर पूछना है? नीचे दाईं ओर किसान हेल्पर टैप करें',
    kisanHelperSub: 'मराठी, हिंदी और अंग्रेज़ी में लाइव आवाज़ मार्गदर्शन',
    ofGrossKept: 'बिक्री मूल्य हाथ में',
    matchLabel: 'मिलान',
    photoError: 'फोटो पढ़ा नहीं जा सका। कृपया दिन की रोशनी में साफ़ फोटो डालें।',
    clearPhoto: 'हटाएं',
    photoAlt: 'अपलोड क्रेट फोटो',
    perCrateUnit: 'क्रेट',
    boostSubtitle: 'तुरंत अतिरिक्त कमाई देखने के लिए टैप करें',
    activeState: 'चालू',
  },
  mr: {
    volatilityBuffer: 'दर चढ-उतार सुरक्षा',
    coldStoreFee: 'कोल्ड स्टोअर शुल्क',
    pooledSaved: 'सामायिक बचत',
    gateOtp: 'गेट OTP',
    shareSectionTitle: 'डिस्पॅच व प्लॅन पाठवा',
    kisanHelperTitle: 'बोलून विचारायचे? खाली उजवीकडे किसान हेल्पर टॅप करा',
    kisanHelperSub: 'मराठी, हिंदी व इंग्रजीमध्ये थेट आवाज मार्गदर्शन',
    ofGrossKept: 'विक्री मूल्यापैकी हातात',
    matchLabel: 'जुळणी',
    photoError: 'फोटो वाचता आला नाही. कृपया दिवसाच्या उजेडातील स्पष्ट फोटो टाका.',
    clearPhoto: 'काढा',
    photoAlt: 'अपलोड केलेला क्रेट फोटो',
    perCrateUnit: 'क्रेट',
    boostSubtitle: 'हातात वाढणारा निव्वळ नफा लगेच पाहण्यासाठी टॅप करा',
    activeState: 'सुरू',
  },
};

function formatInr(value: number): string {
  return `₹${Math.round(Math.abs(value)).toLocaleString('en-IN')}`;
}

export const FarmerHomeTab: React.FC<FarmerHomeTabProps> = ({
  lang,
  input,
  onUpdateInput,
  recommendation,
  onQuickConfirm,
  onGoToTab,
}) => {
  const [photoAnalysis, setPhotoAnalysis] = useState<CrateImageAnalysis | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [selectedSwatchId, setSelectedSwatchId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const copy = LOCAL_COPY[lang];
  const crop = CROPS[input.cropId];
  const cratesCount = Math.max(1, Math.round(input.qtyKg / crop.crateWeightKg));

  const isColdHold =
    recommendation.action === 'HOLD_COLD_STORE' && recommendation.bestSafeColdStore !== null;
  const activeColdStore = isColdHold ? recommendation.bestSafeColdStore : null;

  const destinationLabel = activeColdStore
    ? activeColdStore.store.name
    : recommendation.bestMandi.mandi.names[lang];

  // Transparent rupee breakdown aligned with the active recommendation
  const breakdown = useMemo(() => {
    const mandi = recommendation.bestMandi;
    if (activeColdStore) {
      const grossInr = Math.round(activeColdStore.projectedFuturePricePerKg * input.qtyKg);
      const heatLossInr = Math.round(grossInr * activeColdStore.holdSpoilageFraction);
      const freightInr = mandi.transportCostInr;
      const storageInr = activeColdStore.storageCostInr;
      const apmcFeeInr = Math.round(grossInr * mandi.mandi.apmcFeePct);
      const volatilityInr = Math.round(0.5 * mandi.mandi.volatilityCv * grossInr);
      const netInr = Math.round(activeColdStore.projectedNetValueInr);
      return {
        grossInr,
        heatLossInr,
        freightInr,
        storageInr,
        apmcFeeInr,
        volatilityInr,
        netInr,
        apmcPct: mandi.mandi.apmcFeePct * 100,
        spoilagePct: Math.round(activeColdStore.holdSpoilageFraction * 100),
        transportSavedInr: mandi.isPooled ? mandi.transportSavedInr : 0,
      };
    }

    return {
      grossInr: Math.round(mandi.grossValueInr),
      heatLossInr: Math.round(mandi.spoilageLossInr),
      freightInr: Math.round(mandi.transportCostInr),
      storageInr: 0,
      apmcFeeInr: Math.round(mandi.commissionInr),
      volatilityInr: Math.round(mandi.riskPenaltyInr),
      netInr: Math.round(mandi.netRealizableValueInr),
      apmcPct: mandi.mandi.apmcFeePct * 100,
      spoilagePct: Math.round(mandi.spoilageFraction * 100),
      transportSavedInr: mandi.isPooled ? mandi.transportSavedInr : 0,
    };
  }, [activeColdStore, input.qtyKg, recommendation.bestMandi]);

  const keptPct =
    breakdown.grossInr > 0
      ? Math.max(0, Math.min(100, Math.round((breakdown.netInr / breakdown.grossInr) * 100)))
      : 0;
  const heatSharePct =
    breakdown.grossInr > 0
      ? Math.max(0, Math.min(100 - keptPct, Math.round((breakdown.heatLossInr / breakdown.grossInr) * 100)))
      : 0;
  const freightSharePct =
    breakdown.grossInr > 0
      ? Math.max(
          0,
          Math.min(
            100 - keptPct - heatSharePct,
            Math.round(((breakdown.freightInr + breakdown.storageInr) / breakdown.grossInr) * 100),
          ),
        )
      : 0;
  const feesSharePct = Math.max(0, 100 - keptPct - heatSharePct - freightSharePct);

  // Live rupee impact for each 1-tap Profit Booster toggle
  const boosterImpacts = useMemo(() => {
    const computeGain = (field: 'usePreCooling' | 'useSharedTruckPool' | 'weatherShockExpected') => {
      const flipped = evaluateDecision({ ...input, [field]: !input[field] });
      const gainWhenEnabled = input[field]
        ? recommendation.bestNetValueInr - flipped.bestNetValueInr
        : flipped.bestNetValueInr - recommendation.bestNetValueInr;
      return Math.round(gainWhenEnabled);
    };

    return {
      preCool: computeGain('usePreCooling'),
      poolTruck: computeGain('useSharedTruckPool'),
      rainHold: computeGain('weatherShockExpected'),
    };
  }, [input, recommendation.bestNetValueInr]);

  // Real WhatsApp & SMS deep-links from farmerShare.ts
  const shareMessage = useMemo(
    () => buildFarmerPlanMessage(recommendation, input, lang),
    [recommendation, input, lang],
  );
  const whatsAppUrl = useMemo(() => buildWhatsAppShareUrl(shareMessage), [shareMessage]);
  const smsUrl = useMemo(() => buildSmsDeepLink(shareMessage), [shareMessage]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const analysisCanvas = document.createElement('canvas');
        analysisCanvas.width = 64;
        analysisCanvas.height = 64;
        const ctx = analysisCanvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, 64, 64);
          const data = ctx.getImageData(0, 0, 64, 64).data;
          const analysis = analyzeCrateImagePixels(data);
          setPhotoAnalysis(analysis);
          setSelectedSwatchId(null);
          setPhotoPreviewUrl(analysisCanvas.toDataURL('image/jpeg', 0.82));
          onUpdateInput({ maturity: analysis.maturity });
        }
      } catch {
        setPhotoError(copy.photoError);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setPhotoError(copy.photoError);
    };
    img.src = url;
    e.target.value = '';
  };

  const handleSampleCrate = (sample: (typeof SAMPLE_CRATES)[number]) => {
    const pixels = new Uint8ClampedArray(32 * 32 * 4);
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = sample.rgb[0];
      pixels[i + 1] = sample.rgb[1];
      pixels[i + 2] = sample.rgb[2];
      pixels[i + 3] = 255;
    }
    const analysis = analyzeCrateImagePixels(pixels);
    setPhotoError(null);
    setPhotoPreviewUrl(null);
    setSelectedSwatchId(sample.id);
    setPhotoAnalysis(analysis);
    onUpdateInput({ maturity: analysis.maturity });
  };

  const handleClearPhoto = () => {
    setPhotoAnalysis(null);
    setPhotoPreviewUrl(null);
    setSelectedSwatchId(null);
    setPhotoError(null);
  };

  const verdictTone =
    recommendation.action === 'DIVERT_LOCAL'
      ? {
          bg: 'var(--status-danger-soft)',
          border: 'var(--status-danger)',
          badgeBg: 'var(--status-danger)',
          badgeInk: '#ffffff',
          Icon: ShieldAlert,
        }
      : recommendation.action === 'HOLD_COLD_STORE'
        ? {
            bg: 'var(--accent-secondary-soft)',
            border: 'var(--accent-secondary)',
            badgeBg: 'var(--accent-secondary)',
            badgeInk: 'var(--on-accent-secondary)',
            Icon: Snowflake,
          }
        : {
            bg: 'var(--accent-primary-soft)',
            border: 'var(--accent-primary)',
            badgeBg: 'var(--accent-primary)',
            badgeInk: 'var(--on-accent-primary)',
            Icon: recommendation.action === 'POOL_TRUCK' ? Truck : CheckCircle2,
          };

  const VerdictIcon = verdictTone.Icon;
  const spoilagePct = breakdown.spoilagePct;
  const safeHours = Math.round(recommendation.bestMandi.remainingSafeHours);

  const boosters: Array<{
    key: 'usePreCooling' | 'useSharedTruckPool' | 'weatherShockExpected';
    active: boolean;
    title: string;
    hint: string;
    gainInr: number;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      key: 'usePreCooling',
      active: input.usePreCooling,
      title: `${t(lang, 'togglePreCool')} (${crop.optimalStoreC}°C)`,
      hint: t(lang, 'boostPreCool'),
      gainInr: boosterImpacts.preCool,
      Icon: Snowflake,
    },
    {
      key: 'useSharedTruckPool',
      active: input.useSharedTruckPool,
      title: t(lang, 'togglePool'),
      hint: t(lang, 'boostPoolTruck'),
      gainInr: boosterImpacts.poolTruck,
      Icon: Truck,
    },
    {
      key: 'weatherShockExpected',
      active: input.weatherShockExpected,
      title: t(lang, 'toggleWeatherShock'),
      hint: t(lang, 'boostRainHold'),
      gainInr: boosterImpacts.rainHold,
      Icon: CloudRain,
    },
  ];

  return (
    <div className="reveal-enter grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* LEFT COLUMN — STEP 1 HARVEST INPUTS + CRATE PHOTO RIPENESS CHECKER */}
      <div className="flex flex-col gap-5 lg:col-span-7">
        <section
          aria-label={t(lang, 'step1Title')}
          className="rounded-xl border p-5 sm:p-6"
          style={{
            backgroundColor: 'var(--surface-1)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <h2 className="font-display text-xl font-bold" style={{ color: 'var(--ink-primary)' }}>
            {t(lang, 'step1Title')}
          </h2>
          <p className="mt-1 text-sm" style={{ color: 'var(--ink-secondary)' }}>
            {t(lang, 'step1Hint')}
          </p>

          {/* Crop selector — >=48px touch targets with per-kg and per-crate rates */}
          <div className="mt-5">
            <span className="block text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
              {t(lang, 'cropLabel')}
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {CROP_ORDER.map((cid) => {
                const active = input.cropId === cid;
                const spec = CROPS[cid];
                const cratePrice = Math.round(spec.basePricePerKg * spec.crateWeightKg);
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => onUpdateInput({ cropId: cid })}
                    aria-pressed={active}
                    className="tactile-btn flex min-h-14 flex-col items-start justify-center rounded-lg border px-3 py-2 text-left"
                    style={{
                      backgroundColor: active ? 'var(--accent-primary)' : 'var(--surface-2)',
                      borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                      color: active ? 'var(--on-accent-primary)' : 'var(--ink-primary)',
                    }}
                  >
                    <span className="text-sm font-semibold leading-tight">{spec.names[lang]}</span>
                    <span
                      className="font-mono-num mt-0.5 text-xs font-semibold"
                      style={{ opacity: active ? 0.95 : 0.85 }}
                    >
                      ₹{spec.basePricePerKg}/kg
                    </span>
                    <span
                      className="font-mono-num text-[11px]"
                      style={{ opacity: active ? 0.85 : 0.68 }}
                    >
                      ₹{cratePrice.toLocaleString('en-IN')}/{spec.crateWeightKg}kg
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Village hub + Quantity slider & presets */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="origin-hub-select"
                className="block text-sm font-semibold"
                style={{ color: 'var(--ink-primary)' }}
              >
                {t(lang, 'originLabel')}
              </label>
              <select
                id="origin-hub-select"
                value={input.originHub}
                onChange={(e) => onUpdateInput({ originHub: e.target.value as OriginHubId })}
                className="mt-2 h-12 w-full rounded-lg border px-3 text-base font-medium"
                style={{
                  backgroundColor: 'var(--surface-2)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--ink-primary)',
                }}
              >
                {HUB_ORDER.map((hid) => (
                  <option key={hid} value={hid}>
                    {ORIGIN_HUBS[hid].names[lang]} ({ORIGIN_HUBS[hid].stateNames[lang]})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="qty-slider"
                  className="text-sm font-semibold"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {t(lang, 'qtyLabel')}
                </label>
                <span
                  className="font-mono-num text-sm font-semibold"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  {input.qtyKg.toLocaleString('en-IN')} kg ({cratesCount} {t(lang, 'cratesUnit')})
                </span>
              </div>
              <input
                id="qty-slider"
                type="range"
                min={100}
                max={3000}
                step={50}
                value={input.qtyKg}
                onChange={(e) => onUpdateInput({ qtyKg: Number(e.target.value) })}
                className="mt-3 h-2 w-full cursor-pointer accent-[var(--accent-primary)]"
              />
              <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                {QTY_PRESETS.map((q) => {
                  const active = input.qtyKg === q;
                  return (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onUpdateInput({ qtyKg: q })}
                      aria-pressed={active}
                      className="tactile-btn font-mono-num min-h-12 rounded-lg border px-1 text-xs font-semibold"
                      style={{
                        backgroundColor: active ? 'var(--accent-primary-soft)' : 'var(--surface-2)',
                        borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                        color: 'var(--ink-primary)',
                      }}
                    >
                      {q}kg
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Ripeness / Grade + Ambient Temperature & Wait Hours */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
                {t(lang, 'maturityLabel')}
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {([0, 1, 2, 3] as MaturityStage[]).map((stage) => {
                  const active = input.maturity === stage;
                  return (
                    <button
                      key={stage}
                      type="button"
                      onClick={() => {
                        setSelectedSwatchId(null);
                        onUpdateInput({ maturity: stage });
                      }}
                      aria-pressed={active}
                      className="tactile-btn min-h-12 rounded-lg border px-2.5 py-2 text-left text-xs font-semibold leading-snug"
                      style={{
                        backgroundColor: active
                          ? stage === 3
                            ? 'var(--status-danger-soft)'
                            : 'var(--accent-primary-soft)'
                          : 'var(--surface-2)',
                        borderColor: active
                          ? stage === 3
                            ? 'var(--status-danger)'
                            : 'var(--accent-primary)'
                          : 'var(--border-subtle)',
                        color: 'var(--ink-primary)',
                      }}
                    >
                      {MATURITY_LABELS[lang][stage]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="temp-slider"
                    className="text-sm font-semibold"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    {t(lang, 'tempLabel')}
                  </label>
                  <span
                    className="font-mono-num text-sm font-semibold"
                    style={{
                      color: input.ambientTempC >= 34 ? 'var(--status-danger)' : 'var(--ink-primary)',
                    }}
                  >
                    {input.ambientTempC}°C · {input.humidityPct}% RH
                  </span>
                </div>
                <input
                  id="temp-slider"
                  type="range"
                  min={16}
                  max={44}
                  step={1}
                  value={input.ambientTempC}
                  onChange={(e) => onUpdateInput({ ambientTempC: Number(e.target.value) })}
                  className="mt-2.5 h-2 w-full cursor-pointer accent-[var(--accent-secondary)]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="wait-slider"
                    className="text-sm font-semibold"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    {t(lang, 'waitLabel')}
                  </label>
                  <span
                    className="font-mono-num text-sm font-semibold"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    {input.waitBeforeDispatchHours}h
                  </span>
                </div>
                <input
                  id="wait-slider"
                  type="range"
                  min={1}
                  max={16}
                  step={1}
                  value={input.waitBeforeDispatchHours}
                  onChange={(e) =>
                    onUpdateInput({ waitBeforeDispatchHours: Number(e.target.value) })
                  }
                  className="mt-2.5 h-2 w-full cursor-pointer accent-[var(--accent-primary)]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Focused Crate Photo Ripeness Checker Card */}
        <section
          aria-label={t(lang, 'photoCheckTitle')}
          className="rounded-xl border p-5 sm:p-6"
          style={{
            backgroundColor: 'var(--surface-1)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border"
                style={{
                  backgroundColor: 'var(--surface-2)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-primary)',
                }}
                aria-hidden="true"
              >
                <Camera className="h-5 w-5" />
              </div>
              <div>
                <h3
                  className="font-display text-base font-bold leading-snug"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {t(lang, 'photoCheckTitle')}
                </h3>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                  {t(lang, 'photoCheckSub')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="tactile-btn inline-flex min-h-12 items-center gap-2 rounded-lg border px-4 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border-strong)',
                color: 'var(--ink-primary)',
              }}
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>{t(lang, 'uploadPhoto')}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
              aria-label={t(lang, 'uploadPhoto')}
            />
          </div>

          {/* Visual ripeness color reference tiles */}
          <div className="mt-4">
            <p className="text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
              {t(lang, 'sampleCrateLabel')}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SAMPLE_CRATES.map((sample) => {
                const isSelected =
                  selectedSwatchId === sample.id ||
                  (!selectedSwatchId && !photoPreviewUrl && input.maturity === sample.stage);
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSampleCrate(sample)}
                    aria-pressed={isSelected}
                    className="tactile-btn flex min-h-12 items-center gap-2.5 rounded-lg border px-3 py-2 text-left"
                    style={{
                      backgroundColor: isSelected
                        ? sample.stage === 3
                          ? 'var(--status-danger-soft)'
                          : 'var(--accent-primary-soft)'
                        : 'var(--surface-2)',
                      borderColor: isSelected
                        ? sample.stage === 3
                          ? 'var(--status-danger)'
                          : 'var(--accent-primary)'
                        : 'var(--border-subtle)',
                      color: 'var(--ink-primary)',
                    }}
                  >
                    <span
                      className="inline-block h-5 w-5 shrink-0 rounded-full border"
                      style={{
                        backgroundColor: `rgb(${sample.rgb.join(',')})`,
                        borderColor: 'rgba(24, 32, 25, 0.25)',
                      }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold leading-tight">
                        {sample.label}
                      </span>
                      <span
                        className="block truncate text-[11px]"
                        style={{ color: 'var(--ink-secondary)' }}
                      >
                        {MATURITY_LABELS[lang][sample.stage]}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {photoError && (
            <p
              role="alert"
              className="mt-3 rounded-lg border px-3 py-2 text-xs font-medium"
              style={{
                backgroundColor: 'var(--status-danger-soft)',
                borderColor: 'var(--status-danger)',
                color: 'var(--ink-primary)',
              }}
            >
              {photoError}
            </p>
          )}

          {photoAnalysis && (
            <div
              className="mt-3 flex items-start gap-3 rounded-lg border p-3"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {photoPreviewUrl && (
                <img
                  src={photoPreviewUrl}
                  alt={copy.photoAlt}
                  className="h-12 w-12 shrink-0 rounded-lg border object-cover"
                  style={{ borderColor: 'var(--border-subtle)' }}
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="text-xs font-bold"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    {MATURITY_LABELS[lang][photoAnalysis.maturity]}
                  </span>
                  <span
                    className="font-mono-num rounded-md px-1.5 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'var(--accent-primary-soft)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    {photoAnalysis.confidencePct}% {copy.matchLabel}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {photoAnalysis.reason}
                </p>
                <p className="mt-1 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                  {t(lang, 'visualGradeHint')}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClearPhoto}
                aria-label={copy.clearPhoto}
                className="tactile-btn inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border"
                style={{
                  backgroundColor: 'var(--surface-1)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--ink-secondary)',
                }}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      </div>

      {/* RIGHT COLUMN — VERDICT, RUPEE BREAKDOWN, 1-TAP PROFIT BOOSTERS & PRACTICAL ACTIONS */}
      <div className="flex flex-col gap-5 lg:col-span-5">
        {/* (a) Big Traffic-Light Verdict + Net Cash in Pocket + 3 Key Metrics */}
        <section
          aria-label={t(lang, 'step2Title')}
          className="rounded-xl border-2 p-5 sm:p-6"
          style={{
            backgroundColor: verdictTone.bg,
            borderColor: verdictTone.border,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              className="text-xs font-semibold uppercase tracking-wide"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {t(lang, 'step2Title')}
            </h2>
            <div
              className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-bold"
              style={{ backgroundColor: verdictTone.badgeBg, color: verdictTone.badgeInk }}
            >
              <VerdictIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{actionLabel(lang, recommendation.action)}</span>
            </div>
          </div>

          <div className="mt-4">
            <p className="text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
              {t(lang, 'netInPocket')} — {destinationLabel}
            </p>
            <p
              className="font-mono-num mt-1 text-4xl font-bold tracking-tight"
              style={{ color: 'var(--ink-primary)' }}
              aria-live="polite"
            >
              ₹{Math.round(recommendation.bestNetValueInr).toLocaleString('en-IN')}
            </p>
            <p
              className="font-mono-num mt-1 text-sm font-semibold"
              style={{ color: 'var(--accent-primary)' }}
            >
              {recommendation.extraRupeesVsNearestInr >= 0 ? '+' : ''}
              ₹{Math.round(recommendation.extraRupeesVsNearestInr).toLocaleString('en-IN')}{' '}
              {t(lang, 'extraGain')}
            </p>
          </div>

          {/* 3 Key Metrics */}
          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <div
              className="rounded-lg border p-3"
              style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
            >
              <div
                className="flex items-center gap-1 text-xs"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{t(lang, 'spoilageAtArrival')}</span>
              </div>
              <p
                className="font-mono-num mt-1 text-lg font-bold"
                style={{ color: spoilagePct >= 25 ? 'var(--status-danger)' : 'var(--ink-primary)' }}
              >
                {spoilagePct}%
              </p>
            </div>

            <div
              className="rounded-lg border p-3"
              style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
            >
              <div
                className="flex items-center gap-1 text-xs"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{t(lang, 'safeWindow')}</span>
              </div>
              <p
                className="font-mono-num mt-1 text-lg font-bold"
                style={{ color: 'var(--ink-primary)' }}
              >
                {safeHours}h
              </p>
            </div>

            <div
              className="rounded-lg border p-3"
              style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="truncate text-xs" style={{ color: 'var(--ink-secondary)' }}>
                {t(lang, 'confidenceBand')}
              </div>
              <p
                className="font-mono-num mt-1 text-sm font-bold leading-7"
                style={{ color: 'var(--ink-primary)' }}
              >
                ₹{recommendation.bestMandi.priceLowPerKg.toFixed(0)}–₹
                {recommendation.bestMandi.priceHighPerKg.toFixed(0)}/kg
              </p>
            </div>
          </div>
        </section>

        {/* (b) Transparent "Where Every Rupee Goes" Breakdown */}
        <section
          aria-label={t(lang, 'rupeeBreakdownTitle')}
          className="rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--surface-1)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-baseline justify-between gap-2">
            <h3
              className="font-display text-base font-bold"
              style={{ color: 'var(--ink-primary)' }}
            >
              {t(lang, 'rupeeBreakdownTitle')}
            </h3>
            <span
              className="font-mono-num text-xs font-semibold"
              style={{ color: 'var(--accent-primary)' }}
            >
              {keptPct}% {copy.ofGrossKept}
            </span>
          </div>

          {/* Visual rupee split bar */}
          <div
            className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: 'var(--surface-2)' }}
            aria-hidden="true"
          >
            <div
              style={{ width: `${keptPct}%`, backgroundColor: 'var(--accent-primary)' }}
            />
            <div
              style={{ width: `${heatSharePct}%`, backgroundColor: 'var(--status-danger)' }}
            />
            <div
              style={{ width: `${freightSharePct}%`, backgroundColor: 'var(--accent-secondary)' }}
            />
            <div
              style={{ width: `${feesSharePct}%`, backgroundColor: 'var(--border-strong)' }}
            />
          </div>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt style={{ color: 'var(--ink-secondary)' }}>{t(lang, 'grossSaleLabel')}</dt>
              <dd
                className="font-mono-num font-semibold"
                style={{ color: 'var(--ink-primary)' }}
              >
                {formatInr(breakdown.grossInr)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-1.5" style={{ color: 'var(--ink-secondary)' }}>
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: 'var(--status-danger)' }}
                  aria-hidden="true"
                />
                <span>
                  {t(lang, 'heatLossDeduction')} ({breakdown.spoilagePct}%)
                </span>
              </dt>
              <dd
                className="font-mono-num font-semibold"
                style={{ color: 'var(--status-danger)' }}
              >
                −{formatInr(breakdown.heatLossInr)}
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="flex flex-wrap items-center gap-1.5" style={{ color: 'var(--ink-secondary)' }}>
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: 'var(--accent-secondary)' }}
                  aria-hidden="true"
                />
                <span>{t(lang, 'freightDeduction')}</span>
                {breakdown.transportSavedInr > 0 && (
                  <span
                    className="font-mono-num rounded-md px-1.5 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'var(--accent-primary-soft)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    {copy.pooledSaved} {formatInr(breakdown.transportSavedInr)}
                  </span>
                )}
              </dt>
              <dd
                className="font-mono-num font-semibold"
                style={{ color: 'var(--ink-primary)' }}
              >
                −{formatInr(breakdown.freightInr)}
              </dd>
            </div>

            {breakdown.storageInr > 0 && activeColdStore && (
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-1.5" style={{ color: 'var(--ink-secondary)' }}>
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: 'var(--accent-secondary)' }}
                    aria-hidden="true"
                  />
                  <span>
                    {copy.coldStoreFee} ({activeColdStore.holdHours}h)
                  </span>
                </dt>
                <dd
                  className="font-mono-num font-semibold"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  −{formatInr(breakdown.storageInr)}
                </dd>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-1.5" style={{ color: 'var(--ink-secondary)' }}>
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: 'var(--border-strong)' }}
                  aria-hidden="true"
                />
                <span>
                  {t(lang, 'mandiFeeDeduction')} ({breakdown.apmcPct.toFixed(1)}%)
                </span>
              </dt>
              <dd
                className="font-mono-num font-semibold"
                style={{ color: 'var(--ink-primary)' }}
              >
                −{formatInr(breakdown.apmcFeeInr)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-1.5" style={{ color: 'var(--ink-secondary)' }}>
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: 'var(--border-strong)' }}
                  aria-hidden="true"
                />
                <span>{copy.volatilityBuffer}</span>
              </dt>
              <dd
                className="font-mono-num font-semibold"
                style={{ color: 'var(--ink-primary)' }}
              >
                −{formatInr(breakdown.volatilityInr)}
              </dd>
            </div>

            <div
              className="flex items-center justify-between gap-3 border-t pt-3"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <dt className="font-bold" style={{ color: 'var(--ink-primary)' }}>
                {t(lang, 'netCashLabel')}
              </dt>
              <dd
                className="font-mono-num text-base font-bold"
                style={{ color: 'var(--accent-primary)' }}
              >
                ₹{breakdown.netInr.toLocaleString('en-IN')}
              </dd>
            </div>
          </dl>
        </section>

        {/* (c) Interactive 1-Tap Profit Booster Toggles */}
        <section
          aria-label={t(lang, 'profitBoostersTitle')}
          className="rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--surface-1)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <h3
            className="font-display text-base font-bold"
            style={{ color: 'var(--ink-primary)' }}
          >
            {t(lang, 'profitBoostersTitle')}
          </h3>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-secondary)' }}>
            {copy.boostSubtitle}
          </p>

          <div className="mt-3.5 flex flex-col gap-2.5">
            {boosters.map(({ key, active, title, hint, gainInr, Icon }) => {
              const deltaText =
                gainInr > 0
                  ? `+₹${gainInr.toLocaleString('en-IN')}`
                  : gainInr < 0
                    ? `−₹${Math.abs(gainInr).toLocaleString('en-IN')}`
                    : '₹0';
              return (
                <button
                  key={key}
                  type="button"
                  role="switch"
                  aria-checked={active}
                  onClick={() => onUpdateInput({ [key]: !active })}
                  className="tactile-btn flex min-h-14 w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left"
                  style={{
                    backgroundColor: active ? 'var(--accent-primary-soft)' : 'var(--surface-2)',
                    borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                      style={{
                        backgroundColor: active ? 'var(--accent-primary)' : 'var(--surface-1)',
                        color: active ? 'var(--on-accent-primary)' : 'var(--ink-secondary)',
                      }}
                      aria-hidden="true"
                    >
                      {active ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-snug">{title}</span>
                      <span
                        className="block text-xs leading-snug"
                        style={{ color: 'var(--ink-secondary)' }}
                      >
                        {hint}
                      </span>
                    </span>
                  </div>

                  <span className="flex shrink-0 flex-col items-end">
                    <span
                      className="font-mono-num rounded-md px-2 py-0.5 text-xs font-bold"
                      style={{
                        backgroundColor:
                          gainInr > 0
                            ? active
                              ? 'var(--accent-primary)'
                              : 'var(--surface-1)'
                            : 'var(--surface-1)',
                        color:
                          gainInr > 0
                            ? active
                              ? 'var(--on-accent-primary)'
                              : 'var(--accent-primary)'
                            : 'var(--ink-secondary)',
                      }}
                    >
                      {deltaText}
                    </span>
                    {active && (
                      <span
                        className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        {copy.activeState}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* (d) Practical Action Buttons + WhatsApp & SMS Deep-Links + Kisan Helper Pointer */}
        <section
          aria-label={copy.shareSectionTitle}
          className="rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--surface-1)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={onQuickConfirm}
            className="tactile-btn flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-base font-bold"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--on-accent-primary)',
            }}
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {t(lang, 'ctaBookBest')} ({copy.gateOtp}) — {destinationLabel}
            </span>
          </button>

          {/* Real 1-Tap WhatsApp & SMS Deep-Links */}
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="tactile-btn flex min-h-12 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-bold no-underline"
              style={{
                backgroundColor: 'var(--accent-primary-soft)',
                borderColor: 'var(--accent-primary)',
                color: 'var(--ink-primary)',
              }}
            >
              <MessageCircle
                className="h-4 w-4 shrink-0"
                style={{ color: 'var(--accent-primary)' }}
                aria-hidden="true"
              />
              <span className="truncate">{t(lang, 'shareWhatsApp')}</span>
            </a>

            <a
              href={smsUrl}
              className="tactile-btn flex min-h-12 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-bold no-underline"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border-strong)',
                color: 'var(--ink-primary)',
              }}
            >
              <MessageSquareText
                className="h-4 w-4 shrink-0"
                style={{ color: 'var(--ink-primary)' }}
                aria-hidden="true"
              />
              <span className="truncate">{t(lang, 'sendSmsDirect')}</span>
            </a>
          </div>

          {/* Secondary deep-dive links */}
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onGoToTab('pool')}
              className="tactile-btn flex min-h-12 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink-primary)',
              }}
            >
              <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t(lang, 'ctaViewPools')}</span>
            </button>
            <button
              type="button"
              onClick={() => onGoToTab('mandis')}
              className="tactile-btn flex min-h-12 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink-primary)',
              }}
            >
              <span className="truncate">{t(lang, 'ctaCompareAll')}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          {/* Subtle pointer to the floating ElevenLabs Kisan Helper */}
          <div
            className="mt-3.5 flex items-start gap-2.5 rounded-lg border px-3 py-2.5"
            style={{
              backgroundColor: 'var(--surface-2)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <Headphones
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: 'var(--accent-primary)' }}
              aria-hidden="true"
            />
            <div className="min-w-0 text-xs leading-snug">
              <p className="font-semibold" style={{ color: 'var(--ink-primary)' }}>
                {copy.kisanHelperTitle}
              </p>
              <p className="mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                {copy.kisanHelperSub} · {t(lang, 'voiceHelperHint')}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
