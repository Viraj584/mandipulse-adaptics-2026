import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  HelpCircle,
  KeyRound,
  Mic,
  Play,
  Radio,
  RotateCcw,
  ShieldCheck,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import {
  ELEVENLABS_CLIENT_TOOLS,
  ELEVENLABS_FIRST_MESSAGE,
  ELEVENLABS_SYSTEM_PROMPT,
  QUICK_PITCH_BEATS,
  STRONG_POINTS_QA,
  TAB_PRESETS,
  getElevenLabsConfig,
} from '../data/pitchKnowledgeBase';
import { speakRecommendation, stopSpeaking } from '../lib/voiceAndSms';
import type { DecisionRecommendation, HarvestLotInput, Lang } from '../types/mandipulse';
import type {
  JuryBeat,
  PitchClientToolCommand,
  PitchPresetId,
  PitchTabId,
} from '../types/pitchAndAdaption';

// JSX intrinsic element 'elevenlabs-convai' is declared in FarmerVoiceHelper.tsx.

export interface PitchAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Lang;
  activeTab: PitchTabId;
  input: HarvestLotInput;
  recommendation: DecisionRecommendation;
  onExecuteTool: (command: PitchClientToolCommand) => void;
}

type DrawerMode = 'walkthrough' | 'live-agent';

interface WalkthroughStep {
  id: string;
  timeRange: string;
  durationSec: number;
  title: string;
  tab: PitchTabId;
  actionLabel: string;
  talkingPoints: readonly string[];
  narration: string;
  narrationLang: Lang;
  commands: readonly PitchClientToolCommand[];
}

const SESSION_AGENT_KEY = 'mandipulse_elevenlabs_agent_id';
const AGENT_ID_REGEX = /^[a-zA-Z0-9_-]{8,128}$/;
const CONVAI_SCRIPT_SRC = 'https://elevenlabs.io/convai-widget/index.js';

const STAGE_90S_WALKTHROUGH: readonly WalkthroughStep[] = [
  {
    id: 'stage-0-15s',
    timeRange: '00–15s',
    durationSec: 15,
    title: 'Nashik 36°C Tomato Spoilage Hook',
    tab: 'harvest',
    actionLabel: 'Loads Nashik 1,000 kg Tomato @ 36°C',
    talkingPoints: QUICK_PITCH_BEATS[0]?.talkingPoints ?? [
      'India loses ₹1.52 lakh crore annually to post-harvest wastage.',
      'Static price portals ignore heat decay, freight, and rural literacy.',
      'MandiPulse computes actual rupees after physics.',
    ],
    narration:
      'India loses 1.52 lakh crore rupees every year to post-harvest wastage. Here is a Nashik farmer with 1,000 kilograms of semi-ripe tomatoes in 36 degree heat. Open transit destroys 34 percent of the load before arrival. MandiPulse calculates actual rupees in the farmer pocket after heat physics and transport.',
    narrationLang: 'en',
    commands: [
      { type: 'setLang', lang: 'en' },
      { type: 'applyPreset', presetId: 'mr-nashik-tomato' },
      { type: 'togglePreCooling', enabled: false },
      { type: 'toggleWeatherShock', enabled: false },
      { type: 'switchTab', tab: 'harvest' },
    ],
  },
  {
    id: 'stage-15-30s',
    timeRange: '15–30s',
    durationSec: 15,
    title: 'Q10 Spoilage Physics & Pre-Cooling',
    tab: 'mandis',
    actionLabel: 'Opens Compare Mandis · Pre-Cooling ON',
    talkingPoints: QUICK_PITCH_BEATS[1]?.talkingPoints ?? [
      '12 hours at 36°C destroys 34% of Nashik tomatoes.',
      '12°C pre-cooling cuts loss to 7.6% — saving ₹5,200–₹6,600 per 1,000 kg lot.',
      'Arrhenius-based Q10 decay engine with live Open-Meteo inputs.',
    ],
    narration:
      'Switching to Compare Mandis with 12 degree pre-cooling enabled. Our Arrhenius Q10 engine proves that 12 hours at 36 degrees destroys 34 percent of Nashik tomatoes, while 12 degree pre-cooling drops loss to 7.6 percent, saving over 5,200 rupees per lot.',
    narrationLang: 'en',
    commands: [
      { type: 'togglePreCooling', enabled: true },
      { type: 'switchTab', tab: 'mandis' },
    ],
  },
  {
    id: 'stage-30-45s',
    timeRange: '30–45s',
    durationSec: 15,
    title: 'Zero-Literacy Marathi Farmer Home',
    tab: 'harvest',
    actionLabel: 'Switches UI to Marathi · Farmer Home',
    talkingPoints: QUICK_PITCH_BEATS[2]?.talkingPoints ?? [
      'English, Hindi, Marathi UI with 48px+ touch buttons.',
      'Voice intake parses Devanagari numerals and mandi slang.',
      '160-character 2G SMS slip for rural network drops.',
    ],
    narration:
      'MandiPulse switches cleanly into Marathi with 48 pixel sunlight-legible touch controls, Devanagari voice intake, client-side crate photo ripeness grading, and a 160 character 2G SMS slip when rural networks drop.',
    narrationLang: 'en',
    commands: [
      { type: 'setLang', lang: 'mr' },
      { type: 'switchTab', tab: 'harvest' },
    ],
  },
  {
    id: 'stage-45-60s',
    timeRange: '45–60s',
    durationSec: 15,
    title: 'Chilling-Injury Block & e-NWR Loan',
    tab: 'pool',
    actionLabel: 'Weather Shock ON · Opens Cold Store Guard',
    talkingPoints: [
      'Automatically blocks 2°C potato chambers that destroy tomatoes (<10°C), bananas (<13°C), and mangoes (<12°C).',
      'Weather-shock Sell vs. Hold calculator unlocks 48h cold-store arbitrage.',
      'Computes 70% LTV WDRA e-NWR pledge loan credit at 7% KCC interest.',
    ],
    narration:
      'In Pool and Cold Store with a 48 hour rain shock enabled, MandiPulse automatically blocks unsafe 2 degree potato chillers that cause irreversible chilling injury to tomatoes below 10 degrees, while highlighting safe 12 degree WDRA chambers with 70 percent bank pledge loan eligibility.',
    narrationLang: 'en',
    commands: [
      { type: 'setLang', lang: 'en' },
      { type: 'applyPreset', presetId: 'mr-nashik-tomato' },
      { type: 'toggleWeatherShock', enabled: true },
      { type: 'switchTab', tab: 'pool' },
    ],
  },
  {
    id: 'stage-60-75s',
    timeRange: '60–75s',
    durationSec: 15,
    title: 'Shared FPO Truck Pool & Gate OTP',
    tab: 'pool',
    actionLabel: 'Triggers Live Shared-Truck OTP Slip',
    talkingPoints: [
      'Smallholders join neighborhood FPO trucks, slashing freight ~62% (₹1,550 pooled vs. ₹4,200 solo).',
      'Instant Gate Verification OTP + QR slip for zero-friction collection center check-in.',
      'Open FPO-owned infrastructure — zero closed-buyer lock-in.',
    ],
    narration:
      'One tap reserves a seat on an FPO shared truck, cutting freight by 62 percent compared to a solo tempo, and issues an instant gate verification OTP and QR dispatch slip for the collection center.',
    narrationLang: 'en',
    commands: [
      { type: 'switchTab', tab: 'pool' },
      { type: 'triggerBookingDemo' },
    ],
  },
  {
    id: 'stage-75-90s',
    timeRange: '75–90s',
    durationSec: 15,
    title: 'Adaption Labs Receipt Calibration',
    tab: 'ai',
    actionLabel: 'Opens Adaption AI · 50k Corpus & LoRA',
    talkingPoints: [
      'Every logged post-sale mandi receipt calibrates Q10 spoilage MAE and price MAPE.',
      '50,000-row physics-verified + 12-dialect Expand corpus with 100% Blueprint chilling-safety pass rate.',
      'Weekly AutoScientist LoRA loop built on ₹46,000 Adaption credits with DPDP 2023 sovereignty.',
    ],
    narration:
      'Finally, in Adaption Labs AI, farmers log actual mandi sale receipts to close the learning loop. Our 50,000 row corpus combines deterministic Q10 physics, Forge APMC bulletins, 12 dialect Expand utterances, 100 percent Blueprint safety guardrails, and AutoScientist LoRA calibration.',
    narrationLang: 'en',
    commands: [
      { type: 'setLang', lang: 'en' },
      { type: 'switchTab', tab: 'ai' },
    ],
  },
];

function getInitialEnvAgentId(): string {
  const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const fromVite = viteEnv?.VITE_ELEVENLABS_AGENT_ID?.trim();
  if (fromVite && AGENT_ID_REGEX.test(fromVite)) {
    return fromVite;
  }
  const fromConfig = getElevenLabsConfig().agentId?.trim();
  if (fromConfig && AGENT_ID_REGEX.test(fromConfig)) {
    return fromConfig;
  }
  if (typeof window !== 'undefined') {
    try {
      const saved = window.sessionStorage.getItem(SESSION_AGENT_KEY)?.trim();
      if (saved && AGENT_ID_REGEX.test(saved)) {
        return saved;
      }
    } catch {
      // Ignore storage access restriction
    }
  }
  return '';
}

function isValidTab(value: unknown): value is PitchTabId {
  return value === 'harvest' || value === 'mandis' || value === 'pool' || value === 'ai';
}

function isValidLang(value: unknown): value is Lang {
  return value === 'en' || value === 'hi' || value === 'mr';
}

function isValidPreset(value: unknown): value is PitchPresetId {
  return (
    value === 'mr-nashik-tomato' ||
    value === 'hi-rain-shock' ||
    value === 'mr-lasalgaon-onion' ||
    value === 'hi-satara-banana' ||
    value === 'en-mango-urgent' ||
    value === 'en-spinach-overripe'
  );
}

export const PitchAssistantDrawer: React.FC<PitchAssistantDrawerProps> = ({
  isOpen,
  onClose,
  lang,
  activeTab,
  input,
  recommendation,
  onExecuteTool,
}) => {
  const [mode, setMode] = useState<DrawerMode>('walkthrough');
  const [activeAgentId, setActiveAgentId] = useState<string>(() => getInitialEnvAgentId());
  const [agentInput, setAgentInput] = useState<string>(() => getInitialEnvAgentId());
  const [agentError, setAgentError] = useState<string | null>(null);
  const [scriptStatus, setScriptStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [activeBeatId, setActiveBeatId] = useState<string | null>(null);
  const [completedBeatIds, setCompletedBeatIds] = useState<string[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [lastToolLog, setLastToolLog] = useState<string | null>(null);
  const [qaOpen, setQaOpen] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const convaiHostRef = useRef<HTMLDivElement | null>(null);
  const onExecuteToolRef = useRef(onExecuteTool);
  onExecuteToolRef.current = onExecuteTool;

  // Focus close button on open and wire Escape key
  useEffect(() => {
    if (!isOpen) return;
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        stopSpeaking();
        setIsSpeaking(false);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Stop speech cleanly on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  // Load ElevenLabs Convai web-component script when Live Agent mode has a valid Agent ID
  useEffect(() => {
    if (!isOpen || mode !== 'live-agent' || !activeAgentId) return;

    if (typeof window === 'undefined') return;
    if (window.customElements?.get('elevenlabs-convai')) {
      setScriptStatus('ready');
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${CONVAI_SCRIPT_SRC}"]`
    );
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        setScriptStatus('ready');
        return;
      }
      setScriptStatus('loading');
      const handleLoad = () => setScriptStatus('ready');
      const handleErr = () => setScriptStatus('error');
      existing.addEventListener('load', handleLoad);
      existing.addEventListener('error', handleErr);
      return () => {
        existing.removeEventListener('load', handleLoad);
        existing.removeEventListener('error', handleErr);
      };
    }

    setScriptStatus('loading');
    const script = document.createElement('script');
    script.src = CONVAI_SCRIPT_SRC;
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = 'true';
      setScriptStatus('ready');
    };
    script.onerror = () => {
      setScriptStatus('error');
    };
    document.head.appendChild(script);
  }, [isOpen, mode, activeAgentId]);

  // Bind ElevenLabs <elevenlabs-convai> client-tool bridge events
  useEffect(() => {
    if (!isOpen || mode !== 'live-agent' || !activeAgentId) return;
    const host = convaiHostRef.current;
    if (!host) return;

    const handleConvaiCall = (event: Event) => {
      const customEvent = event as CustomEvent<{
        config?: {
          clientTools?: Record<string, (params: Record<string, unknown>) => string>;
        };
      }>;
      if (!customEvent.detail?.config) return;

      customEvent.detail.config.clientTools = {
        switchTab: ({ tab }) => {
          if (isValidTab(tab)) {
            onExecuteToolRef.current({ type: 'switchTab', tab });
            setLastToolLog(`Voice tool → Switched tab to ${TAB_PRESETS[tab].label}`);
            return `Switched MandiPulse view to ${tab}.`;
          }
          return 'Unsupported tab ID.';
        },
        applyPreset: ({ presetId }) => {
          if (isValidPreset(presetId)) {
            onExecuteToolRef.current({ type: 'applyPreset', presetId });
            setLastToolLog(`Voice tool → Applied preset ${presetId}`);
            return `Applied harvest preset ${presetId}.`;
          }
          return 'Unknown preset ID.';
        },
        togglePreCooling: ({ enabled }) => {
          const next = Boolean(enabled);
          onExecuteToolRef.current({ type: 'togglePreCooling', enabled: next });
          setLastToolLog(`Voice tool → Pre-cooling ${next ? 'ON (12°C)' : 'OFF'}`);
          return `Pre-cooling set to ${next ? 'enabled' : 'disabled'}.`;
        },
        toggleWeatherShock: ({ enabled }) => {
          const next = Boolean(enabled);
          onExecuteToolRef.current({ type: 'toggleWeatherShock', enabled: next });
          setLastToolLog(`Voice tool → Weather shock ${next ? 'ON' : 'OFF'}`);
          return `Weather shock set to ${next ? 'enabled' : 'disabled'}.`;
        },
        setLang: ({ lang: targetLang }) => {
          if (isValidLang(targetLang)) {
            onExecuteToolRef.current({ type: 'setLang', lang: targetLang });
            setLastToolLog(`Voice tool → Language set to ${targetLang.toUpperCase()}`);
            return `Language changed to ${targetLang}.`;
          }
          return 'Unsupported language.';
        },
        triggerBookingDemo: () => {
          onExecuteToolRef.current({ type: 'triggerBookingDemo' });
          setLastToolLog('Voice tool → Triggered live Gate OTP booking slip');
          return 'Opened live dispatch confirmation modal with Gate OTP.';
        },
      };
    };

    host.addEventListener('elevenlabs-convai:call', handleConvaiCall);
    return () => {
      host.removeEventListener('elevenlabs-convai:call', handleConvaiCall);
    };
  }, [isOpen, mode, activeAgentId, scriptStatus]);

  const elapsedSeconds = useMemo(() => {
    return STAGE_90S_WALKTHROUGH.reduce(
      (sum, beat) => (completedBeatIds.includes(beat.id) ? sum + beat.durationSec : sum),
      0
    );
  }, [completedBeatIds]);

  const handleStopAudio = () => {
    stopSpeaking();
    setIsSpeaking(false);
  };

  const handleTriggerBeat = (beat: WalkthroughStep) => {
    beat.commands.forEach((cmd) => onExecuteTool(cmd));
    setActiveBeatId(beat.id);
    setCompletedBeatIds((prev) => (prev.includes(beat.id) ? prev : [...prev, beat.id]));
    setLastToolLog(`${beat.timeRange} · ${beat.actionLabel}`);

    const spoken = speakRecommendation(beat.narration, beat.narrationLang);
    setIsSpeaking(spoken);
  };

  const handleResetWalkthrough = () => {
    handleStopAudio();
    setActiveBeatId(null);
    setCompletedBeatIds([]);
    setLastToolLog('Walkthrough reset to 0s');
    onExecuteTool({ type: 'setLang', lang: 'en' });
    onExecuteTool({ type: 'applyPreset', presetId: 'mr-nashik-tomato' });
    onExecuteTool({ type: 'togglePreCooling', enabled: false });
    onExecuteTool({ type: 'toggleWeatherShock', enabled: false });
    onExecuteTool({ type: 'switchTab', tab: 'harvest' });
  };

  const handleSaveAgentId = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = agentInput.trim();
    if (!cleaned) {
      setActiveAgentId('');
      setAgentError(null);
      setScriptStatus('idle');
      try {
        window.sessionStorage.removeItem(SESSION_AGENT_KEY);
      } catch {
        // Ignore storage error
      }
      return;
    }

    if (!AGENT_ID_REGEX.test(cleaned)) {
      setAgentError('Enter a valid ElevenLabs Agent ID (8–128 letters, numbers, hyphens, or underscores).');
      return;
    }

    setAgentError(null);
    setActiveAgentId(cleaned);
    try {
      window.sessionStorage.setItem(SESSION_AGENT_KEY, cleaned);
    } catch {
      // Ignore storage error
    }
  };

  const handleClearAgentId = () => {
    setAgentInput('');
    setActiveAgentId('');
    setAgentError(null);
    setScriptStatus('idle');
    try {
      window.sessionStorage.removeItem(SESSION_AGENT_KEY);
    } catch {
      // Ignore storage error
    }
  };

  const handleSpeakOpener = () => {
    const ok = speakRecommendation(ELEVENLABS_FIRST_MESSAGE, 'en');
    setIsSpeaking(ok);
    setLastToolLog('Narrating 25s stage opener via offline-safe Web Speech TTS');
  };

  const handleCopyPrompt = async () => {
    const bundle = `FIRST MESSAGE:\n${ELEVENLABS_FIRST_MESSAGE}\n\nSYSTEM PROMPT:\n${ELEVENLABS_SYSTEM_PROMPT}`;
    try {
      await navigator.clipboard.writeText(bundle);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 2400);
    } catch {
      setLastToolLog('Clipboard blocked — select prompt text manually from pitchKnowledgeBase.ts');
    }
  };

  const handleQuickToolTest = (toolCommand: PitchClientToolCommand, label: string) => {
    onExecuteTool(toolCommand);
    setLastToolLog(`Manual trigger → ${label}`);
  };

  // Keep reference to JuryBeat type contract explicit for downstream static audit
  const _beatContractCheck: readonly JuryBeat[] = QUICK_PITCH_BEATS;
  void _beatContractCheck;

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pitch-assistant-title"
      onClick={() => {
        handleStopAudio();
        onClose();
      }}
    >
      <aside
        className="reveal-enter flex h-full w-full max-w-xl flex-col border-l"
        style={{
          backgroundColor: 'var(--ground)',
          borderColor: 'var(--border-strong)',
          color: 'var(--ink-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* DRAWER HEADER */}
        <div
          className="flex items-start justify-between gap-3 border-b px-5 py-4"
          style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Radio className="h-5 w-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              <h2
                id="pitch-assistant-title"
                className="font-display truncate text-base font-bold sm:text-lg"
                style={{ color: 'var(--ink-primary)' }}
              >
                AI Pitch Assistant (ElevenLabs)
              </h2>
            </div>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-secondary)' }}>
              Live voice co-pilot &amp; 90-second interactive jury deck with offline stage fallback
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => {
              handleStopAudio();
              onClose();
            }}
            aria-label="Close AI Pitch Assistant"
            className="tactile-btn flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border"
            style={{
              backgroundColor: 'var(--surface-2)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* MODE SWITCHER */}
        <div
          className="border-b px-5 py-3"
          style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
        >
          <div
            role="tablist"
            aria-label="Pitch assistant mode"
            className="grid grid-cols-2 gap-2 rounded-lg border p-1"
            style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'walkthrough'}
              onClick={() => setMode('walkthrough')}
              className="tactile-btn flex min-h-12 items-center justify-center gap-2 rounded-md px-3 text-xs font-bold sm:text-sm"
              style={{
                backgroundColor: mode === 'walkthrough' ? 'var(--accent-primary)' : 'transparent',
                color: mode === 'walkthrough' ? 'var(--on-accent-primary)' : 'var(--ink-primary)',
              }}
            >
              <Play className="h-4 w-4 shrink-0" />
              <span>90s Jury Walkthrough</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'live-agent'}
              onClick={() => setMode('live-agent')}
              className="tactile-btn flex min-h-12 items-center justify-center gap-2 rounded-md px-3 text-xs font-bold sm:text-sm"
              style={{
                backgroundColor: mode === 'live-agent' ? 'var(--accent-primary)' : 'transparent',
                color: mode === 'live-agent' ? 'var(--on-accent-primary)' : 'var(--ink-primary)',
              }}
            >
              <Mic className="h-4 w-4 shrink-0" />
              <span>Live ElevenLabs Voice</span>
            </button>
          </div>

          {/* Live App Telemetry Strip */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5" style={{ color: 'var(--ink-secondary)' }}>
              <span>Live State:</span>
              <span
                className="font-mono-num rounded-md border px-2 py-0.5 font-semibold"
                style={{
                  backgroundColor: 'var(--surface-2)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--ink-primary)',
                }}
              >
                {TAB_PRESETS[activeTab].label}
              </span>
              <span
                className="font-mono-num rounded-md border px-2 py-0.5 font-semibold"
                style={{
                  backgroundColor: 'var(--surface-2)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--ink-primary)',
                }}
              >
                {input.ambientTempC}°C · {Math.round(recommendation.bestMandi.spoilageFraction * 100)}% loss · ₹
                {Math.round(recommendation.bestNetValueInr).toLocaleString('en-IN')}
              </span>
            </div>

            {isSpeaking && (
              <button
                type="button"
                onClick={handleStopAudio}
                className="tactile-btn inline-flex min-h-12 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--status-danger-soft)',
                  borderColor: 'var(--status-danger)',
                  color: 'var(--status-danger)',
                }}
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                Stop Voice
              </button>
            )}
          </div>

          {lastToolLog && (
            <p
              className="font-mono-num mt-2 truncate rounded-md border px-2.5 py-1.5 text-[11px]"
              style={{
                backgroundColor: 'var(--accent-primary-soft)',
                borderColor: 'var(--accent-primary)',
                color: 'var(--accent-primary)',
              }}
              aria-live="polite"
            >
              {lastToolLog}
            </p>
          )}
        </div>

        {/* DRAWER BODY */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {mode === 'walkthrough' ? (
            <>
              {/* 90-second Progress Header */}
              <div
                className="rounded-xl border p-4"
                style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold" style={{ color: 'var(--ink-primary)' }}>
                      90-Second Interactive Jury Walkthrough
                    </h3>
                    <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                      Tap any beat card to narrate via browser TTS and trigger the live app state.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="font-mono-num rounded-md border px-2.5 py-1 text-xs font-bold"
                      style={{
                        backgroundColor: 'var(--accent-secondary-soft)',
                        borderColor: 'var(--accent-secondary)',
                        color: 'var(--on-accent-secondary)',
                      }}
                    >
                      {elapsedSeconds}s / 90s
                    </span>
                    <button
                      type="button"
                      onClick={handleResetWalkthrough}
                      aria-label="Reset 90-second walkthrough"
                      className="tactile-btn flex h-12 w-12 items-center justify-center rounded-lg border"
                      style={{
                        backgroundColor: 'var(--surface-2)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--ink-primary)',
                      }}
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div
                  className="mt-3 h-2 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--surface-2)' }}
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, Math.round((elapsedSeconds / 90) * 100))}%`,
                      backgroundColor: 'var(--accent-primary)',
                    }}
                  />
                </div>
              </div>

              {/* 6 One-Tap Beat Cards */}
              <div className="space-y-3">
                {STAGE_90S_WALKTHROUGH.map((beat, idx) => {
                  const isCurrent = activeBeatId === beat.id;
                  const isDone = completedBeatIds.includes(beat.id);
                  return (
                    <article
                      key={beat.id}
                      className="rounded-xl border p-4"
                      style={{
                        backgroundColor: 'var(--surface-1)',
                        borderColor: isCurrent ? 'var(--accent-primary)' : 'var(--border-subtle)',
                        borderWidth: isCurrent ? '2px' : '1px',
                      }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="font-mono-num rounded-md px-2 py-0.5 text-[11px] font-bold"
                              style={{
                                backgroundColor: isCurrent
                                  ? 'var(--accent-primary)'
                                  : 'var(--surface-2)',
                                color: isCurrent
                                  ? 'var(--on-accent-primary)'
                                  : 'var(--ink-primary)',
                              }}
                            >
                              {idx + 1}. {beat.timeRange}
                            </span>
                            <span
                              className="text-[11px] font-semibold"
                              style={{ color: 'var(--ink-secondary)' }}
                            >
                              {beat.actionLabel}
                            </span>
                          </div>
                          <h4
                            className="font-display mt-1.5 text-sm font-bold"
                            style={{ color: 'var(--ink-primary)' }}
                          >
                            {beat.title}
                          </h4>
                        </div>
                        {isDone && (
                          <CheckCircle2
                            className="h-5 w-5 shrink-0"
                            style={{ color: 'var(--accent-primary)' }}
                            aria-label="Beat completed"
                          />
                        )}
                      </div>

                      <ul
                        className="mt-2.5 space-y-1 pl-4 text-xs leading-relaxed list-disc"
                        style={{ color: 'var(--ink-secondary)' }}
                      >
                        {beat.talkingPoints.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTriggerBeat(beat)}
                          className="tactile-btn inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg px-4 text-xs font-bold sm:text-sm"
                          style={{
                            backgroundColor: isCurrent
                              ? 'var(--accent-primary)'
                              : 'var(--surface-2)',
                            borderColor: isCurrent
                              ? 'var(--accent-primary)'
                              : 'var(--border-strong)',
                            color: isCurrent
                              ? 'var(--on-accent-primary)'
                              : 'var(--ink-primary)',
                            borderWidth: '1px',
                          }}
                        >
                          <Volume2 className="h-4 w-4 shrink-0" />
                          <span>{isCurrent ? 'Replay Beat & Live Action' : 'Narrate & Trigger Live'}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Collapsible Jury Q&A Bank */}
              <div
                className="rounded-xl border"
                style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
              >
                <button
                  type="button"
                  onClick={() => setQaOpen((open) => !open)}
                  aria-expanded={qaOpen}
                  className="flex min-h-12 w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-bold"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  <span className="flex items-center gap-2">
                    <HelpCircle className="h-4 w-4" style={{ color: 'var(--accent-secondary)' }} />
                    Verified Jury Q&amp;A Bank ({STRONG_POINTS_QA.length} questions)
                  </span>
                  {qaOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
                {qaOpen && (
                  <div
                    className="space-y-3 border-t p-4"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    {STRONG_POINTS_QA.map((item) => (
                      <div
                        key={item.question}
                        className="rounded-lg border p-3"
                        style={{
                          backgroundColor: 'var(--surface-2)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      >
                        <p className="text-xs font-bold" style={{ color: 'var(--ink-primary)' }}>
                          {item.question}
                        </p>
                        <p
                          className="mt-1 text-xs leading-relaxed"
                          style={{ color: 'var(--ink-secondary)' }}
                        >
                          {item.shortAnswer}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            const ok = speakRecommendation(item.detailedAnswer, 'en');
                            setIsSpeaking(ok);
                            setLastToolLog(`Speaking Q&A: ${item.question}`);
                          }}
                          className="tactile-btn mt-2 inline-flex min-h-12 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold"
                          style={{
                            backgroundColor: 'var(--surface-1)',
                            borderColor: 'var(--border-strong)',
                            color: 'var(--ink-primary)',
                          }}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Speak Full Answer
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* LIVE ELEVENLABS VOICE AGENT MODE */}
              <section
                className="rounded-xl border p-4"
                style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                    <h3 className="font-display text-sm font-bold" style={{ color: 'var(--ink-primary)' }}>
                      ElevenLabs Conversational AI Agent
                    </h3>
                  </div>
                  <span
                    className="font-mono-num rounded-md border px-2 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: activeAgentId
                        ? 'var(--accent-primary-soft)'
                        : 'var(--accent-secondary-soft)',
                      borderColor: activeAgentId
                        ? 'var(--accent-primary)'
                        : 'var(--accent-secondary)',
                      color: activeAgentId
                        ? 'var(--accent-primary)'
                        : 'var(--on-accent-secondary)',
                    }}
                  >
                    {activeAgentId
                      ? scriptStatus === 'error'
                        ? 'Offline Fallback Active'
                        : 'Convai Agent Linked'
                      : 'Stage Fallback Mode'}
                  </span>
                </div>

                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  Paste your ElevenLabs Convai Agent ID for this browser session (or set{' '}
                  <code className="font-mono-num">VITE_ELEVENLABS_AGENT_ID</code>) to mount the live{' '}
                  <code className="font-mono-num">&lt;elevenlabs-convai&gt;</code> widget with UI client-tools.
                </p>

                <form onSubmit={handleSaveAgentId} className="mt-3 space-y-2.5">
                  <div>
                    <label
                      htmlFor="elevenlabs-agent-id"
                      className="block text-xs font-semibold"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      Session ElevenLabs Agent ID
                    </label>
                    <input
                      id="elevenlabs-agent-id"
                      type="text"
                      value={agentInput}
                      onChange={(e) => setAgentInput(e.target.value)}
                      placeholder="e.g. agent_01jxyz1234567890"
                      autoComplete="off"
                      spellCheck={false}
                      className="font-mono-num mt-1.5 h-12 w-full rounded-lg border px-3 text-base"
                      style={{
                        backgroundColor: 'var(--surface-2)',
                        borderColor: agentError ? 'var(--status-danger)' : 'var(--border-strong)',
                        color: 'var(--ink-primary)',
                      }}
                    />
                    {agentError && (
                      <p className="mt-1 text-xs font-semibold" style={{ color: 'var(--status-danger)' }}>
                        {agentError}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      className="tactile-btn inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg px-4 text-xs font-bold sm:text-sm"
                      style={{
                        backgroundColor: 'var(--accent-primary)',
                        color: 'var(--on-accent-primary)',
                      }}
                    >
                      <Mic className="h-4 w-4" />
                      {activeAgentId ? 'Update Agent ID' : 'Connect Live Agent'}
                    </button>
                    {activeAgentId && (
                      <button
                        type="button"
                        onClick={handleClearAgentId}
                        className="tactile-btn inline-flex min-h-12 items-center justify-center rounded-lg border px-4 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--surface-2)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--ink-primary)',
                        }}
                      >
                        Disconnect
                      </button>
                    )}
                  </div>
                </form>

                {/* Embedded <elevenlabs-convai> Mount */}
                <div
                  ref={convaiHostRef}
                  className="mt-4 rounded-xl border p-4"
                  style={{
                    backgroundColor: 'var(--surface-2)',
                    borderColor: activeAgentId ? 'var(--accent-primary)' : 'var(--border-subtle)',
                  }}
                >
                  {activeAgentId ? (
                    scriptStatus === 'error' ? (
                      <div className="space-y-3">
                        <p className="text-xs font-bold" style={{ color: 'var(--status-danger)' }}>
                          Could not load ElevenLabs widget script (offline or blocked network).
                        </p>
                        <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                          Use the offline stage-safe Web Speech narration below or switch to the 90s Interactive Jury Walkthrough.
                        </p>
                        <button
                          type="button"
                          onClick={handleSpeakOpener}
                          className="tactile-btn inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-4 text-xs font-bold"
                          style={{
                            backgroundColor: 'var(--accent-primary)',
                            color: 'var(--on-accent-primary)',
                          }}
                        >
                          <Volume2 className="h-4 w-4" />
                          Speak 25s Stage Opener (Offline Fallback)
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold" style={{ color: 'var(--ink-primary)' }}>
                            Live Widget Mounted
                          </span>
                          <span className="font-mono-num text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                            {scriptStatus === 'loading' ? 'Loading widget…' : `ID: ${activeAgentId.slice(0, 14)}…`}
                          </span>
                        </div>
                        <div className="min-h-24 flex items-center justify-center">
                          <elevenlabs-convai agent-id={activeAgentId} />
                        </div>
                      </div>
                    )
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-start gap-2">
                        <ShieldCheck
                          className="mt-0.5 h-4 w-4 shrink-0"
                          style={{ color: 'var(--accent-primary)' }}
                        />
                        <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                          No Agent ID configured yet. MandiPulse stays 100% stage-safe with browser Web Speech TTS (EN / हिंदी / मराठी) and live UI client-tool triggers.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={handleSpeakOpener}
                          className="tactile-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-3 text-xs font-bold"
                          style={{
                            backgroundColor: 'var(--accent-primary)',
                            color: 'var(--on-accent-primary)',
                          }}
                        >
                          <Volume2 className="h-4 w-4" />
                          Speak 25s Stage Opener
                        </button>
                        <button
                          type="button"
                          onClick={() => setMode('walkthrough')}
                          className="tactile-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-bold"
                          style={{
                            backgroundColor: 'var(--surface-1)',
                            borderColor: 'var(--border-strong)',
                            color: 'var(--ink-primary)',
                          }}
                        >
                          <Play className="h-4 w-4" />
                          Open 90s Walkthrough
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Wired Client-Tool Quick Triggers */}
              <section
                className="rounded-xl border p-4"
                style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold" style={{ color: 'var(--ink-primary)' }}>
                      Live UI Client-Tool Bridge ({ELEVENLABS_CLIENT_TOOLS.length} tools)
                    </h3>
                    <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                      The ElevenLabs voice agent invokes these exact commands — tap any tool to test live.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyPrompt()}
                    className="tactile-btn inline-flex min-h-12 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--surface-2)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--ink-primary)',
                    }}
                  >
                    {copiedPrompt ? (
                      <>
                        <Check className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                        Prompt Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy Agent Prompt
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {ELEVENLABS_CLIENT_TOOLS.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => handleQuickToolTest(tool.command, tool.name)}
                      className="tactile-btn flex min-h-12 flex-col items-start justify-center rounded-lg border px-3 py-2 text-left"
                      style={{
                        backgroundColor: 'var(--surface-2)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--ink-primary)',
                      }}
                    >
                      <span className="text-xs font-bold">{tool.name}</span>
                      <span
                        className="mt-0.5 line-clamp-1 text-[11px]"
                        style={{ color: 'var(--ink-secondary)' }}
                      >
                        {tool.description}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>

        {/* DRAWER FOOTER */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3 text-[11px]"
          style={{
            backgroundColor: 'var(--surface-1)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--ink-secondary)',
          }}
        >
          <span className="font-mono-num">
            Active Lang: {lang.toUpperCase()} · Fallback: Web Speech API
          </span>
          <span>Zero external lock-in · Stage-ready offline</span>
        </div>
      </aside>
    </div>
  );
};
