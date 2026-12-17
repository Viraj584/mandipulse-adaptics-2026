import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Cpu,
  Headphones,
  Sprout,
  Truck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CROPS } from '../data/corridorData';
import { actionLabel } from '../lib/i18n';
import { buildSpokenSummary, speakRecommendation, stopSpeaking } from '../lib/voiceAndSms';
import type {
  CropId,
  DecisionRecommendation,
  HarvestLotInput,
  Lang,
  MaturityStage,
  OriginHubId,
} from '../types/mandipulse';

type TabId = 'harvest' | 'mandis' | 'pool' | 'ai';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'elevenlabs-convai': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          'agent-id'?: string;
          'override-language'?: string;
          'override-first-message'?: string;
          'action-text'?: string;
          'start-call-text'?: string;
          'end-call-text'?: string;
          'expand-text'?: string;
          'listening-text'?: string;
          'speaking-text'?: string;
        },
        HTMLElement
      >;
    }
  }
}

interface ConvaiCallEventDetail {
  config?: {
    clientTools?: Record<string, (params?: Record<string, unknown>) => Promise<string> | string>;
  };
}

type ConvaiCallEvent = CustomEvent<ConvaiCallEventDetail | undefined>;

export interface FarmerVoiceHelperProps {
  lang: Lang;
  activeTab: TabId;
  input: HarvestLotInput;
  recommendation: DecisionRecommendation;
  onNavigateTab: (tab: TabId) => void;
  onSetLang: (lang: Lang) => void;
  onUpdateInput: (patch: Partial<HarvestLotInput>) => void;
  onConfirmRecommended: () => void;
}

const DEFAULT_AGENT_ID = 'agent_9701ma1jse7aetcs8gzqyns7tqg4';
const CONVAI_SCRIPT_SRC = 'https://elevenlabs.io/convai-widget/index.js';

const HELPER_COPY: Record<
  Lang,
  {
    helperName: string;
    helperTag: string;
    listenSummary: string;
    stopAudio: string;
    openHarvest: string;
    openMandis: string;
    openPool: string;
    openAI: string;
    confirmBest: string;
    navToastPrefix: string;
  }
> = {
  en: {
    helperName: 'Kisan Helper',
    helperTag: 'Live voice guide for your harvest',
    listenSummary: 'Read today’s advice aloud',
    stopAudio: 'Stop voice',
    openHarvest: '1. Enter Crop & Crate Photo',
    openMandis: '2. Compare All 5 Mandis & Heat Loss',
    openPool: '3. Find Shared Truck & Safe Cold Store',
    openAI: '4. Log Sale Receipt & AI Accuracy',
    confirmBest: 'Book Best Option Now',
    navToastPrefix: 'Voice Helper',
  },
  hi: {
    helperName: 'किसान सहायक',
    helperTag: 'आपकी फसल के लिए लाइव वॉइस गाइड',
    listenSummary: 'आज की सलाह सुनें',
    stopAudio: 'आवाज़ रोकें',
    openHarvest: '1. फसल और क्रेट फोटो डालें',
    openMandis: '2. सभी 5 मंडियां और गर्मी नुकसान देखें',
    openPool: '3. साझा ट्रक व सुरक्षित कोल्ड स्टोर खोजें',
    openAI: '4. बिक्री रसीद और AI सटीकता देखें',
    confirmBest: 'सबसे अच्छा विकल्प बुक करें',
    navToastPrefix: 'किसान सहायक',
  },
  mr: {
    helperName: 'शेतकरी मदतनीस',
    helperTag: 'तुमच्या पिकासाठी थेट व्हॉईस मार्गदर्शक',
    listenSummary: 'आजचा सल्ला ऐका',
    stopAudio: 'आवाज थांबवा',
    openHarvest: '1. पीक आणि क्रेट फोटो निवडा',
    openMandis: '2. सर्व 5 बाजार व उष्णता नुकसान पहा',
    openPool: '3. सामायिक ट्रक व सुरक्षित कोल्ड स्टोअर',
    openAI: '4. विक्री पावती व AI अचूकता पहा',
    confirmBest: 'सर्वोत्तम पर्याय बुक करा',
    navToastPrefix: 'शेतकरी मदतनीस',
  },
};

const CONVAI_LOCALE: Record<
  Lang,
  {
    language: string;
    firstMessage: string;
    actionText: string;
    startCallText: string;
    endCallText: string;
    expandText: string;
    listeningText: string;
    speakingText: string;
  }
> = {
  en: {
    language: 'en',
    firstMessage:
      'Namaste! I am your MandiPulse Kisan Helper. Tell me your crop, weight, and village — I will guide you through the app and find where you earn the highest net rupees today.',
    actionText: 'Need harvest help?',
    startCallText: 'Ask Kisan Helper',
    endCallText: 'End call',
    expandText: 'Open helper',
    listeningText: 'Listening...',
    speakingText: 'Kisan Helper speaking',
  },
  hi: {
    language: 'hi',
    firstMessage:
      'नमस्ते! मैं मंडीपल्स किसान सहायक हूँ। अपनी फसल, वजन और गाँव बताइए — मैं आपको ऐप में रास्ता दिखाऊँगा और बताऊँगा आज सबसे ज्यादा शुद्ध कमाई कहाँ होगी।',
    actionText: 'फसल में मदद चाहिए?',
    startCallText: 'किसान सहायक से बोलें',
    endCallText: 'कॉल बंद करें',
    expandText: 'सहायक खोलें',
    listeningText: 'सुन रहा हूँ...',
    speakingText: 'किसान सहायक बोल रहा है',
  },
  mr: {
    language: 'mr',
    firstMessage:
      'नमस्कार! मी मंडीपल्स शेतकरी मदतनीस आहे. तुमचे पीक, वजन आणि गाव सांगा — मी तुम्हाला अ‍ॅपमध्ये मार्गदर्शन करेन आणि आज सर्वाधिक निव्वळ नफा कुठे मिळेल ते सांगेन.',
    actionText: 'पिकासाठी मदत हवी का?',
    startCallText: 'शेतकरी मदतनीसाशी बोला',
    endCallText: 'कॉल बंद करा',
    expandText: 'मदतनीस उघडा',
    listeningText: 'ऐकत आहे...',
    speakingText: 'मदतनीस बोलत आहे',
  },
};

const VALID_TABS: readonly TabId[] = ['harvest', 'mandis', 'pool', 'ai'];
const VALID_LANGS: readonly Lang[] = ['en', 'hi', 'mr'];
const VALID_CROPS: readonly CropId[] = ['tomato', 'onion', 'banana', 'spinach', 'mango', 'grapes', 'potato', 'okra'];
const VALID_HUBS: readonly OriginHubId[] = ['nashik', 'lasalgaon', 'satara', 'kolar', 'indore', 'anand'];

function resolveAgentId(): string {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const trimmed = metaEnv?.VITE_ELEVENLABS_AGENT_ID?.trim();
  return trimmed && /^[a-zA-Z0-9_-]{8,128}$/.test(trimmed) ? trimmed : DEFAULT_AGENT_ID;
}

export const FarmerVoiceHelper: React.FC<FarmerVoiceHelperProps> = ({
  lang,
  activeTab,
  input,
  recommendation,
  onNavigateTab,
  onSetLang,
  onUpdateInput,
  onConfirmRecommended,
}) => {
  const agentId = resolveAgentId();
  const [widgetState, setWidgetState] = useState<'loading' | 'ready' | 'offline'>('loading');
  const [fallbackOpen, setFallbackOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [navToast, setNavToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const widgetRef = useRef<HTMLElement | null>(null);

  // Keep latest app state & callbacks accessible to ElevenLabs client tools without re-binding.
  const liveRef = useRef({
    lang,
    activeTab,
    input,
    recommendation,
    onNavigateTab,
    onSetLang,
    onUpdateInput,
    onConfirmRecommended,
  });
  liveRef.current = {
    lang,
    activeTab,
    input,
    recommendation,
    onNavigateTab,
    onSetLang,
    onUpdateInput,
    onConfirmRecommended,
  };

  const flashToast = (message: string) => {
    setNavToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setNavToast(null), 3800);
  };

  // Dynamically load the official ElevenLabs Convai floating widget script.
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${CONVAI_SCRIPT_SRC}"]`
    );
    if (existing) {
      setWidgetState('ready');
      return;
    }

    const script = document.createElement('script');
    script.src = CONVAI_SCRIPT_SRC;
    script.async = true;
    script.type = 'text/javascript';
    script.onload = () => setWidgetState('ready');
    script.onerror = () => setWidgetState('offline');
    document.body.appendChild(script);
  }, []);

  // Wire ElevenLabs `elevenlabs-convai:call` clientTools so the voice helper navigates farmers live.
  useEffect(() => {
    const attachClientTools = (event: Event) => {
      const convaiEvent = event as ConvaiCallEvent;
      if (!convaiEvent.detail?.config) return;

      convaiEvent.detail.config.clientTools = {
        navigate_tab: async (params) => {
          const rawTab = String(params?.tab ?? '').toLowerCase().trim() as TabId;
          const tab: TabId = VALID_TABS.includes(rawTab) ? rawTab : 'harvest';
          liveRef.current.onNavigateTab(tab);
          const labels: Record<TabId, string> = {
            harvest: 'My Harvest',
            mandis: 'Compare Mandis',
            pool: 'Shared Trucks & Cold Stores',
            ai: 'Receipts & Adaption AI',
          };
          flashToast(`${HELPER_COPY[liveRef.current.lang].navToastPrefix} → ${labels[tab]}`);
          return `Navigated farmer to ${labels[tab]} screen.`;
        },

        set_language: async (params) => {
          const rawLang = String(params?.lang ?? '').toLowerCase().trim() as Lang;
          const nextLang: Lang = VALID_LANGS.includes(rawLang) ? rawLang : 'en';
          liveRef.current.onSetLang(nextLang);
          const names: Record<Lang, string> = { en: 'English', hi: 'हिंदी', mr: 'मराठी' };
          flashToast(`${HELPER_COPY[nextLang].navToastPrefix} → ${names[nextLang]}`);
          return `App language switched to ${names[nextLang]}.`;
        },

        update_harvest_lot: async (params) => {
          const patch: Partial<HarvestLotInput> = {};
          const rawCrop = String(params?.cropId ?? '').toLowerCase().trim() as CropId;
          if (VALID_CROPS.includes(rawCrop)) patch.cropId = rawCrop;

          const rawHub = String(params?.originHub ?? '').toLowerCase().trim() as OriginHubId;
          if (VALID_HUBS.includes(rawHub)) patch.originHub = rawHub;

          if (params?.qtyKg !== undefined) {
            const qty = Number(params.qtyKg);
            if (Number.isFinite(qty) && qty >= 50 && qty <= 5000) {
              patch.qtyKg = Math.round(qty);
            }
          }

          if (params?.maturity !== undefined) {
            const m = Number(params.maturity);
            if (m === 0 || m === 1 || m === 2 || m === 3) {
              patch.maturity = m as MaturityStage;
            }
          }

          if (params?.ambientTempC !== undefined) {
            const temp = Number(params.ambientTempC);
            if (Number.isFinite(temp) && temp >= 10 && temp <= 48) {
              patch.ambientTempC = Math.round(temp);
            }
          }

          if (typeof params?.usePreCooling === 'boolean') {
            patch.usePreCooling = params.usePreCooling;
          }
          if (typeof params?.useSharedTruckPool === 'boolean') {
            patch.useSharedTruckPool = params.useSharedTruckPool;
          }
          if (typeof params?.weatherShockExpected === 'boolean') {
            patch.weatherShockExpected = params.weatherShockExpected;
          }

          liveRef.current.onUpdateInput(patch);
          flashToast(`${HELPER_COPY[liveRef.current.lang].navToastPrefix} → Updated harvest details`);
          return `Updated harvest lot with ${JSON.stringify(patch)}.`;
        },

        book_recommended_option: async () => {
          liveRef.current.onConfirmRecommended();
          flashToast(`${HELPER_COPY[liveRef.current.lang].navToastPrefix} → Opened OTP dispatch slip`);
          return 'Opened booking confirmation slip with Gate OTP for the farmer.';
        },

        get_live_recommendation: async () => {
          const { input: curInput, recommendation: rec, lang: curLang } = liveRef.current;
          const unsafeStores = rec.coldStoreEvaluations
            .filter((s) => !s.isChillingSafe)
            .map((s) => `${s.store.name} (${s.store.chamberTempC}C)`);
          return JSON.stringify({
            crop: CROPS[curInput.cropId].names[curLang],
            qtyKg: curInput.qtyKg,
            originHub: curInput.originHub,
            ambientTempC: curInput.ambientTempC,
            action: actionLabel(curLang, rec.action),
            bestMandi: rec.bestMandi.mandi.names[curLang],
            estimatedNetRupees: Math.round(rec.bestNetValueInr),
            extraVsNearestRupees: Math.round(rec.extraRupeesVsNearestInr),
            spoilagePct: Math.round(rec.bestMandi.spoilageFraction * 100),
            safeHours: Math.round(rec.bestMandi.remainingSafeHours),
            preCoolingOn: curInput.usePreCooling,
            sharedTruckPoolOn: curInput.useSharedTruckPool,
            weatherShockOn: curInput.weatherShockExpected,
            bestSafeColdStore: rec.bestSafeColdStore
              ? {
                  name: rec.bestSafeColdStore.store.name,
                  tempC: rec.bestSafeColdStore.store.chamberTempC,
                  enwrLoanRupees: rec.bestSafeColdStore.enwrLoanEligibleInr,
                }
              : null,
            chillingUnsafeBlockedStores: unsafeStores,
          });
        },
      };
    };

    window.addEventListener('elevenlabs-convai:call', attachClientTools);
    const el = widgetRef.current;
    el?.addEventListener('elevenlabs-convai:call', attachClientTools);
    return () => {
      window.removeEventListener('elevenlabs-convai:call', attachClientTools);
      el?.removeEventListener('elevenlabs-convai:call', attachClientTools);
    };
  }, [widgetState, lang]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      stopSpeaking();
    };
  }, []);

  const copy = HELPER_COPY[lang];
  const convaiLocale = CONVAI_LOCALE[lang];

  const handleToggleOfflineVoice = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    const summary = buildSpokenSummary(recommendation, input.cropId, input.qtyKg, lang);
    const ok = speakRecommendation(summary, lang);
    if (ok) {
      setIsSpeaking(true);
      window.setTimeout(() => setIsSpeaking(false), 8000);
    }
  };

  return (
    <>
      {/* Subtle live toast when the ElevenLabs voice helper navigates the farmer */}
      {navToast && (
        <div
          role="status"
          aria-live="polite"
          className="reveal-enter fixed right-4 bottom-24 z-50 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold shadow-sm lg:bottom-24 lg:right-6"
          style={{
            backgroundColor: 'var(--surface-1)',
            borderColor: 'var(--accent-primary)',
            color: 'var(--ink-primary)',
          }}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
          <span>{navToast}</span>
        </div>
      )}

      {/* Primary ElevenLabs Conversational AI floating popup helper */}
      {widgetState !== 'offline' && (
        <div className="fixed right-3 bottom-20 z-40 lg:right-5 lg:bottom-5">
          <elevenlabs-convai
            key={lang}
            ref={widgetRef}
            agent-id={agentId}
            override-language={convaiLocale.language}
            override-first-message={convaiLocale.firstMessage}
            action-text={convaiLocale.actionText}
            start-call-text={convaiLocale.startCallText}
            end-call-text={convaiLocale.endCallText}
            expand-text={convaiLocale.expandText}
            listening-text={convaiLocale.listeningText}
            speaking-text={convaiLocale.speakingText}
          />
        </div>
      )}

      {/* Offline / 2G graceful fallback farmer voice helper popup */}
      {widgetState === 'offline' && (
        <div className="fixed right-4 bottom-20 z-50 lg:right-6 lg:bottom-6">
          {fallbackOpen && (
            <div
              role="dialog"
              aria-label={copy.helperName}
              className="reveal-enter mb-3 w-80 max-w-[calc(100vw-2rem)] rounded-xl border p-4 shadow-md"
              style={{
                backgroundColor: 'var(--surface-1)',
                borderColor: 'var(--border-strong)',
                color: 'var(--ink-primary)',
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold">{copy.helperName}</h2>
                  <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    {copy.helperTag}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFallbackOpen(false)}
                  aria-label="Close helper"
                  className="tactile-btn flex h-9 w-9 items-center justify-center rounded-lg border"
                  style={{
                    backgroundColor: 'var(--surface-2)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleToggleOfflineVoice}
                className="tactile-btn mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-3 text-sm font-bold"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--on-accent-primary)',
                }}
              >
                {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                <span>{isSpeaking ? copy.stopAudio : copy.listenSummary}</span>
              </button>

              <div className="mt-3 space-y-2">
                {(
                  [
                    ['harvest', copy.openHarvest, Sprout],
                    ['mandis', copy.openMandis, BarChart3],
                    ['pool', copy.openPool, Truck],
                    ['ai', copy.openAI, Cpu],
                  ] as Array<
                    [
                      TabId,
                      string,
                      React.ComponentType<{ className?: string; style?: React.CSSProperties }>,
                    ]
                  >
                ).map(([tabId, label, Icon]) => (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => {
                      onNavigateTab(tabId);
                      setFallbackOpen(false);
                    }}
                    className="tactile-btn flex min-h-11 w-full items-center gap-2.5 rounded-lg border px-3 text-left text-xs font-semibold"
                    style={{
                      backgroundColor:
                        activeTab === tabId ? 'var(--accent-primary-soft)' : 'var(--surface-2)',
                      borderColor:
                        activeTab === tabId ? 'var(--accent-primary)' : 'var(--border-subtle)',
                      color: 'var(--ink-primary)',
                    }}
                  >
                    <Icon className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setFallbackOpen((open) => !open)}
            className="tactile-btn inline-flex min-h-12 items-center gap-2 rounded-full border px-4 text-sm font-bold shadow-sm"
            style={{
              backgroundColor: 'var(--accent-primary)',
              borderColor: 'var(--accent-primary)',
              color: 'var(--on-accent-primary)',
            }}
          >
            <Headphones className="h-4 w-4" />
            <span>{copy.helperName}</span>
          </button>
        </div>
      )}
    </>
  );
};
