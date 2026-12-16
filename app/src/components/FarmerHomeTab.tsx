import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  MessageSquareText,
  Mic,
  MicOff,
  ShieldAlert,
  Snowflake,
  Truck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CROPS, ORIGIN_HUBS } from '../data/corridorData';
import { actionLabel, MATURITY_LABELS, t } from '../lib/i18n';
import { analyzeCrateImagePixels, type CrateImageAnalysis } from '../lib/physicsEngine';
import {
  buildLocalizedSms,
  buildSpokenSummary,
  parseVoiceTranscript,
  speakRecommendation,
  stopSpeaking,
  VOICE_PRESETS,
} from '../lib/voiceAndSms';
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

const CROP_ORDER: CropId[] = ['tomato', 'onion', 'banana', 'spinach', 'mango'];
const HUB_ORDER: OriginHubId[] = ['nashik', 'lasalgaon', 'satara'];
const QTY_PRESETS = [200, 500, 1000, 2000];

const SAMPLE_CRATES: Array<{
  id: string;
  label: string;
  rgb: [number, number, number];
}> = [
  { id: 'green', label: 'Green / Firm', rgb: [68, 150, 62] },
  { id: 'breaker', label: 'Half-Ripe', rgb: [216, 152, 54] },
  { id: 'ripe', label: 'Bright Red', rgb: [214, 58, 42] },
  { id: 'overripe', label: 'Dark / Soft', rgb: [78, 36, 28] },
];

export const FarmerHomeTab: React.FC<FarmerHomeTabProps> = ({
  lang,
  input,
  onUpdateInput,
  recommendation,
  onQuickConfirm,
  onGoToTab,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string>('');
  const [voiceNotice, setVoiceNotice] = useState<string>('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [smsCopied, setSmsCopied] = useState(false);
  const [photoAnalysis, setPhotoAnalysis] = useState<CrateImageAnalysis | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const crop = CROPS[input.cropId];
  const cratesCount = Math.max(1, Math.round(input.qtyKg / crop.crateWeightKg));
  const smsText = buildLocalizedSms(recommendation, input.cropId, input.qtyKg, lang);

  const handleToggleVoice = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNotice(t(lang, 'voiceUnsupported'));
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = lang === 'mr' ? 'mr-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript ?? '';
        setVoiceNote(transcript);
        const parsed = parseVoiceTranscript(transcript);
        const { matchedSummary, ...patch } = parsed;
        onUpdateInput(patch);
        setVoiceNotice(matchedSummary);
      };
      rec.onerror = () => {
        setIsListening(false);
        setVoiceNotice(t(lang, 'voiceUnsupported'));
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      setVoiceNotice('');
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceNotice(t(lang, 'voiceUnsupported'));
    }
  };

  const handleApplyVoicePreset = (presetId: string) => {
    const preset = VOICE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setVoiceNote(preset.transcript);
    onUpdateInput(preset.patch);
    setVoiceNotice(`Voice matched: ${preset.label}`);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 64, 64);
        const data = ctx.getImageData(0, 0, 64, 64).data;
        const analysis = analyzeCrateImagePixels(data);
        setPhotoAnalysis(analysis);
        onUpdateInput({ maturity: analysis.maturity });
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const handleSampleCrate = (rgb: [number, number, number]) => {
    const pixels = new Uint8ClampedArray(32 * 32 * 4);
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = rgb[0];
      pixels[i + 1] = rgb[1];
      pixels[i + 2] = rgb[2];
      pixels[i + 3] = 255;
    }
    const analysis = analyzeCrateImagePixels(pixels);
    setPhotoAnalysis(analysis);
    onUpdateInput({ maturity: analysis.maturity });
  };

  const handleToggleAudio = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    const spoken = buildSpokenSummary(recommendation, input.cropId, input.qtyKg, lang);
    const ok = speakRecommendation(spoken, lang);
    if (ok) {
      setIsSpeaking(true);
      window.setTimeout(() => setIsSpeaking(false), 7500);
    }
  };

  const handleCopySms = async () => {
    try {
      await navigator.clipboard.writeText(smsText);
      setSmsCopied(true);
      window.setTimeout(() => setSmsCopied(false), 2200);
    } catch {
      setSmsCopied(false);
    }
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
  const spoilagePct = Math.round(recommendation.bestMandi.spoilageFraction * 100);
  const safeHours = Math.round(recommendation.bestMandi.remainingSafeHours);

  return (
    <div className="reveal-enter grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* STEP 1 — SIMPLE FARMER HARVEST INPUT */}
      <section
        aria-label={t(lang, 'step1Title')}
        className="rounded-xl border p-5 sm:p-6 lg:col-span-7"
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

        {/* Crop selector buttons — large >=48px touch targets */}
        <div className="mt-5">
          <span className="block text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
            {t(lang, 'cropLabel')}
          </span>
          <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {CROP_ORDER.map((cid) => {
              const active = input.cropId === cid;
              const spec = CROPS[cid];
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => onUpdateInput({ cropId: cid })}
                  aria-pressed={active}
                  className="tactile-btn flex min-h-12 flex-col items-start justify-center rounded-lg border px-3 py-2 text-left"
                  style={{
                    backgroundColor: active ? 'var(--accent-primary)' : 'var(--surface-2)',
                    borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    color: active ? 'var(--on-accent-primary)' : 'var(--ink-primary)',
                  }}
                >
                  <span className="text-sm font-semibold leading-tight">{spec.names[lang]}</span>
                  <span
                    className="font-mono-num mt-0.5 text-xs"
                    style={{ opacity: active ? 0.9 : 0.72 }}
                  >
                    ₹{spec.basePricePerKg}/kg
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Village hub + Quantity */}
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
                  {ORIGIN_HUBS[hid].names[lang]} ({ORIGIN_HUBS[hid].district})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="qty-slider"
                className="text-sm font-semibold"
                style={{ color: 'var(--ink-primary)' }}
              >
                {t(lang, 'qtyLabel')}
              </label>
              <span className="font-mono-num text-sm font-semibold" style={{ color: 'var(--accent-primary)' }}>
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
            <div className="mt-2 flex gap-1.5">
              {QTY_PRESETS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onUpdateInput({ qtyKg: q })}
                  className="tactile-btn font-mono-num flex-1 rounded-md border py-1.5 text-xs font-medium"
                  style={{
                    backgroundColor: input.qtyKg === q ? 'var(--accent-primary-soft)' : 'var(--surface-2)',
                    borderColor: input.qtyKg === q ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  {q}kg
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Ripeness + Ambient Temperature */}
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
                    onClick={() => onUpdateInput({ maturity: stage })}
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

          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="temp-slider"
                  className="text-sm font-semibold"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {t(lang, 'tempLabel')}
                </label>
                <span className="font-mono-num text-sm font-semibold" style={{ color: input.ambientTempC >= 34 ? 'var(--status-danger)' : 'var(--ink-primary)' }}>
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
                className="mt-2 h-2 w-full cursor-pointer accent-[var(--accent-secondary)]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="wait-slider"
                  className="text-sm font-semibold"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {t(lang, 'waitLabel')}
                </label>
                <span className="font-mono-num text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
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
                onChange={(e) => onUpdateInput({ waitBeforeDispatchHours: Number(e.target.value) })}
                className="mt-2 h-2 w-full cursor-pointer accent-[var(--accent-primary)]"
              />
            </div>
          </div>
        </div>

        {/* Voice Intake + Photo Ripeness Grader */}
        <div
          className="mt-6 grid grid-cols-1 gap-4 rounded-xl border p-4 sm:grid-cols-2"
          style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border-subtle)' }}
        >
          {/* Voice panel */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
                {t(lang, 'voiceTitle')}
              </span>
              <button
                type="button"
                onClick={handleToggleVoice}
                className="tactile-btn inline-flex min-h-12 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold"
                style={{
                  backgroundColor: isListening ? 'var(--status-danger)' : 'var(--accent-primary)',
                  color: '#ffffff',
                }}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {isListening ? t(lang, 'stopVoice') : t(lang, 'startVoice')}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {VOICE_PRESETS.slice(0, 4).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyVoicePreset(preset.id)}
                  className="tactile-btn rounded-md border px-2.5 py-1.5 text-left text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--surface-1)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            {(voiceNote || voiceNotice) && (
              <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                {voiceNote ? `"${voiceNote}" — ` : ''}
                <strong>{voiceNotice}</strong>
              </p>
            )}
          </div>

          {/* Photo grader panel */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
                {t(lang, 'photoTitle')}
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="tactile-btn inline-flex min-h-12 items-center gap-2 rounded-lg border px-3.5 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--surface-1)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--ink-primary)',
                }}
              >
                <Camera className="h-4 w-4" />
                {t(lang, 'uploadPhoto')}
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

            <p className="mt-2.5 text-xs" style={{ color: 'var(--ink-secondary)' }}>
              {t(lang, 'sampleCrateLabel')}
            </p>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {SAMPLE_CRATES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleSampleCrate(sample.rgb)}
                  className="tactile-btn flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--surface-1)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  <span
                    className="inline-block h-3 w-3 shrink-0 rounded-full border"
                    style={{
                      backgroundColor: `rgb(${sample.rgb.join(',')})`,
                      borderColor: 'rgba(0,0,0,0.2)',
                    }}
                  />
                  <span className="truncate">{sample.label}</span>
                </button>
              ))}
            </div>
            {photoAnalysis && (
              <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                <strong>{MATURITY_LABELS[lang][photoAnalysis.maturity]}</strong> ({photoAnalysis.confidencePct}% match) — {photoAnalysis.reason}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* STEP 2 & 3 — BIG TRAFFIC-LIGHT ANSWER CARD + ACTION + 2G SMS */}
      <section className="flex flex-col gap-5 lg:col-span-5">
        <div
          className="rounded-xl border-2 p-5 sm:p-6"
          style={{
            backgroundColor: verdictTone.bg,
            borderColor: verdictTone.border,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--ink-secondary)' }}>
                {t(lang, 'step2Title')}
              </span>
              <div className="mt-2 inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-bold" style={{ backgroundColor: verdictTone.badgeBg, color: verdictTone.badgeInk }}>
                <VerdictIcon className="h-4 w-4" />
                {actionLabel(lang, recommendation.action)}
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleAudio}
              className="tactile-btn inline-flex min-h-12 items-center gap-2 rounded-lg border px-3 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--surface-1)',
                borderColor: 'var(--border-strong)',
                color: 'var(--ink-primary)',
              }}
            >
              {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              <span className="hidden sm:inline">
                {isSpeaking ? t(lang, 'stopAudio') : t(lang, 'listenAudio')}
              </span>
            </button>
          </div>

          <div className="mt-4">
            <p className="text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
              {t(lang, 'netInPocket')} — {recommendation.bestMandi.mandi.names[lang]}
            </p>
            <p
              className="font-mono-num mt-1 text-4xl font-bold tracking-tight"
              style={{ color: 'var(--ink-primary)' }}
              aria-live="polite"
            >
              ₹{Math.round(recommendation.bestNetValueInr).toLocaleString('en-IN')}
            </p>
            <p className="font-mono-num mt-1 text-sm font-semibold" style={{ color: 'var(--accent-primary)' }}>
              {recommendation.extraRupeesVsNearestInr >= 0 ? '+' : ''}
              ₹{Math.round(recommendation.extraRupeesVsNearestInr).toLocaleString('en-IN')} {t(lang, 'extraGain')}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <div
              className="rounded-lg border p-3"
              style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-1 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                <Flame className="h-3.5 w-3.5" />
                <span>{t(lang, 'spoilageAtArrival')}</span>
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
              <div className="flex items-center gap-1 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                <Clock className="h-3.5 w-3.5" />
                <span>{t(lang, 'safeWindow')}</span>
              </div>
              <p className="font-mono-num mt-1 text-lg font-bold" style={{ color: 'var(--ink-primary)' }}>
                {safeHours}h
              </p>
            </div>

            <div
              className="rounded-lg border p-3"
              style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                {t(lang, 'confidenceBand')}
              </div>
              <p className="font-mono-num mt-1 text-sm font-bold" style={{ color: 'var(--ink-primary)' }}>
                ₹{recommendation.bestMandi.priceLowPerKg.toFixed(0)}–₹{recommendation.bestMandi.priceHighPerKg.toFixed(0)}/kg
              </p>
            </div>
          </div>

          {/* Primary Farmer Action Buttons */}
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onQuickConfirm}
              className="tactile-btn flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-4 text-base font-bold"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--on-accent-primary)',
              }}
            >
              <CheckCircle2 className="h-5 w-5" />
              {t(lang, 'ctaBookBest')} — {recommendation.bestMandi.mandi.names[lang]}
            </button>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onGoToTab('pool')}
                className="tactile-btn flex min-h-12 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--surface-1)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--ink-primary)',
                }}
              >
                <Truck className="h-4 w-4" />
                <span>{t(lang, 'ctaViewPools')}</span>
              </button>
              <button
                type="button"
                onClick={() => onGoToTab('mandis')}
                className="tactile-btn flex min-h-12 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--surface-1)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--ink-primary)',
                }}
              >
                <span>{t(lang, 'ctaCompareAll')}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 2G SMS Fallback Card */}
        <div
          className="rounded-xl border p-4 sm:p-5"
          style={{
            backgroundColor: 'var(--surface-1)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquareText className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
              <span className="text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
                {t(lang, 'smsPreviewLabel')}
              </span>
            </div>
            <span className="font-mono-num text-xs" style={{ color: 'var(--ink-secondary)' }}>
              {smsText.length}/160
            </span>
          </div>
          <p
            className="font-mono-num mt-2.5 rounded-lg border p-3 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--surface-2)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          >
            {smsText}
          </p>
          <button
            type="button"
            onClick={handleCopySms}
            className="tactile-btn mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold"
            style={{
              backgroundColor: smsCopied ? 'var(--accent-primary-soft)' : 'var(--surface-2)',
              borderColor: smsCopied ? 'var(--accent-primary)' : 'var(--border-strong)',
              color: 'var(--ink-primary)',
            }}
          >
            {smsCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {smsCopied ? t(lang, 'smsCopied') : t(lang, 'copySms')}
          </button>
        </div>
      </section>
    </div>
  );
};
