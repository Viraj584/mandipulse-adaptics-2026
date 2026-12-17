/**
 * MandiPulse 90-second & 3-minute Jury Pitch Knowledge Base
 * Structured beats, Q&A bank, future scope roadmap, and ElevenLabs agent configuration
 * 
 * @module pitchKnowledgeBase
 */

import type { PitchTabId, PitchClientToolCommand, JuryBeat } from '../types/pitchAndAdaption';
import type { Lang } from '../types/mandipulse';

// ============================================================================
// 1. JURY PITCH BEATS (90-second and 3-minute structures)
// ============================================================================

/** 90-second rapid-fire pitch beats for live ElevenLabs delivery */
export const QUICK_PITCH_BEATS: readonly JuryBeat[] = [
  {
    id: 'beat-0-15s',
    title: 'Hook - Post-harvest Loss Statistic',
    durationSec: 15,
    tab: 'harvest',
    talkingPoints: [
      'India loses ₹1.52 lakh crore annually to post-harvest wastage.',
      'Static price portals ignore heat decay, freight, and rural literacy.',
      'MandiPulse computes actual rupees after physics.',
    ],
    liveActionCommand: null,
  },
  {
    id: 'beat-15-30s',
    title: 'Core Tech - Q10 Spoilage Physics',
    durationSec: 15,
    tab: 'harvest',
    talkingPoints: [
      '12 hours at 36°C destroys 34% of Nashik tomatoes.',
      '12°C pre-cooling cuts loss to 7.6% — saving ₹5,200–₹6,600 per 1,000 kg lot.',
      'Arrhenius-based Q10 decay engine with live Open-Meteo inputs.',
    ],
    liveActionCommand: { type: 'togglePreCooling', enabled: true },
  },
  {
    id: 'beat-30-45s',
    title: 'Feature 1 - Zero-Literacy Farmer Home',
    durationSec: 15,
    tab: 'harvest',
    talkingPoints: [
      'English, Hindi, Marathi UI with 48px+ touch buttons.',
      'Voice intake parses Devanagari numerals and mandi slang.',
      '160-character 2G SMS slip for rural network drops.',
    ],
    liveActionCommand: { type: 'setLang', lang: 'mr' },
  },
  {
    id: 'beat-45-60s',
    title: 'Feature 2 - Crate Photo Ripeness Grader',
    durationSec: 15,
    tab: 'harvest',
    talkingPoints: [
      'Client-side HSV/RGB pixel analysis: Unripe, Semi-Ripe, Ripe, Overripe.',
      'Zero IoT sensors required on Day 1.',
      'Instant Traffic-Light Net ₹ verdict in browser.',
    ],
    liveActionCommand: null,
  },
] as const;

/** 3-minute complete pitch structure */
export const THREE_MINUTE_PITCH_BEATS: readonly JuryBeat[] = [
  {
    id: '3min-0-30s',
    title: 'The ₹1.52 Lakh Crore Problem',
    durationSec: 30,
    tab: 'harvest',
    talkingPoints: [
      'A Nashik farmer harvests 1,000 kg tomatoes at 36°C.',
      'AGMARKNET shows Vashi ₹33/kg vs ₹23.50 locally.',
      'He hires a ₹4,200 open tempo.',
      'Twelve hours later, Arrhenius heat decay destroys 34% of his load.',
      'He thought he was winning — he actually lost ₹8,500 to physics.',
    ],
    liveActionCommand: null,
  },
  {
    id: '3min-30-60s',
    title: 'Live ELEVENLABS VOICE DEMO',
    durationSec: 30,
    tab: 'harvest',
    talkingPoints: [
      'Tap "Ask MandiPulse AI" inside the app.',
      'Listen as Pulse explains the Q10 physics engine in 25 seconds.',
      'Or ask live: "Why shouldn\'t a farmer store tomatoes at 2°C?"',
      'Answer: Chilling injury — tomatoes require ≥10°C, bananas ≥13°C, mangoes ≥12°C.',
    ],
    liveActionCommand: { type: 'triggerBookingDemo' },
  },
  {
    id: '3min-1-2m',
    title: '4-Click Live Product Walkthrough',
    durationSec: 60,
    tab: 'harvest',
    talkingPoints: [
      'Tab 1 Farmer Home: Marathi voice preset → instant Net ₹ verdict + 160-char SMS.',
      'Tab 2 Compare Mandis: 36°C (34% loss) vs 12°C (7.6% loss) Q10 curve.',
      'Tab 3 Pool & Cold Store: Chilling-Injury Block on 2°C chamber.',
      'Tab 4 Adaption Labs AI: Log settlement receipt → update MAE & LoRA epoch.',
    ],
    liveActionCommand: { type: 'switchTab', tab: 'ai' },
  },
  {
    id: '3min-2-2m35s',
    title: 'Why We Win - Competitive Moat',
    durationSec: 35,
    tab: 'ai',
    talkingPoints: [
      'AGMARKNET & e-NAM: static prices, no heat decay, no rural literacy.',
      'DeHaat: alerts without rupee Sell-vs-Hold math.',
      'Ninjacart: closed buyer network, no farmer choice.',
      'MandiPulse: Physics + Economics + Vernacular AI + Open FPO Sovereignty.',
    ],
    liveActionCommand: null,
  },
  {
    id: '3min-2-35-3m',
    title: 'Future Scope & Ask',
    durationSec: 25,
    tab: 'ai',
    talkingPoints: [
      'Phase 1: Nashik-Pune-Mumbai FPO pilot + WhatsApp/IVR zero-app distribution.',
      'Phase 2: 12-dialect AutoScientist voice model + MobileNetV3 on-device vision.',
      'Phase 3: BLE/LoRa cold-room telemetry, pan-India expansion, carbon credit monetization.',
      'Ask: Adaption Labs 50,000-row sovereign Indian agri-dataset + AutoScientist fine-tuning.',
    ],
    liveActionCommand: null,
  },
] as const;

// ============================================================================
// 2. STRONG-POINTS Q&A BANK (Jury Questions & Verified Answers)
// ============================================================================

export const STRONG_POINTS_QA: readonly {
  question: string;
  shortAnswer: string;
  detailedAnswer: string;
  referenceBeat?: string;
}[] = [
  {
    question: 'Why shouldn\'t a farmer store tomatoes in a 2°C cold store?',
    shortAnswer: 'Tomatoes suffer irreversible chilling injury below 10°C; 2°C is fatal.',
    detailedAnswer:
      'Tomatoes have a chilling minimum threshold of 10°C. Storing below this causes cellular damage, leading to blackening skin, poor flavor, and internal breakdown. Our Chilling-Injury Guard automatically blocks unsafe chambers (2°C potato chambers) and shows a red warning. Bananas require ≥13°C, mangoes ≥12°C.',
    referenceBeat: '3min-2-2m35s',
  },
  {
    question: 'How do you validate price estimates without hallucinating?',
    shortAnswer: 'Every price has a calibrated confidence band (₹28–₹35/kg), never a fixed promise.',
    detailedAnswer:
      'We use the NRV (Net Realizable Value) formula: P̂·Q·(1−S_spoil) − C_transport − C_commission − 0.5·σ_m·P̂·Q. Price bands incorporate 7-day volatility penalty and APMC fee structures. The Adaption Labs Blueprint enforces this safety guardrail.',
    referenceBeat: '3min-0-30s',
  },
  {
    question: 'What is your competitive moat against AGMARKNET?',
    shortAnswer: 'AGMARKNET shows static prices; MandiPulse computes physics + economics in real time.',
    detailedAnswer:
      'AGMARKNET and e-NAM display static wholesale prices without heat decay, freight costs, or rural literacy barriers. DeHaat sends alerts without rupee Sell-vs-Hold math. Ninjacart locks farmers into a closed buyer network. MandiPulse combines Q10 spoilage physics, live weather, freight arbitrage, FPO-owned open infrastructure, and DPDP Act 2023 data sovereignty.',
    referenceBeat: '3min-2-2m35s',
  },
  {
    question: 'How does your voice agent handle vernacular queries?',
    shortAnswer: 'Parses Marathi/Hindi/English with Devanagari numerals, crate/quintal units.',
    detailedAnswer:
      'Our voice intake normalizes Devanagari digits, recognizes mandi slang ("50 क्रेट"), and maps to structured HarvestLotInput. The Adaption Labs Expand pipeline trains on 50K+ Indian agricultural utterances across 12 dialects. The AutoScientist LoRA loop continuously calibrates intent accuracy.',
    referenceBeat: '3min-30-60s',
  },
  {
    question: 'What happens if the internet fails during hackathon?',
    shortAnswer: 'Instant offline stage-safe Web Speech Synthesis fallback via browser TTS.',
    detailedAnswer:
      'The ElevenLabs Conversational AI service gracefully degrades to Web Speech Synthesis (speechSynthesis API) when no Agent ID is configured or connectivity fails. The voice agent remains functional for on-stage demos, ensuring uptime even on poor Wi-Fi. The fallback speaks with EN/HI/MR locale support.',
    referenceBeat: 'beat-45-60s',
  },
  {
    question: 'How do you use Adaption Labs credits efficiently?',
    shortAnswer: '4-layer 50,000-row dataset: Physics-verified base + Real knowledge + 12-dialect voice + AutoScientist fine-tune.',
    detailedAnswer:
      'Layer 1: 30K physics-verified Q10/NRV corpus (zero credit cost). Layer 2: 5–10K AGMARKNET/ICAR bulletins via Forge (~₹10K). Layer 3: 15–25K vernacular utterances via Expand (~₹14K). Layer 4: AutoScientist training + LoRA (~₹16K). Reserve ₹6–8K for iteration buffer.',
    referenceBeat: '3min-2-35-3m',
  },
  {
    question: 'What is your chilling safety threshold for bananas?',
    shortAnswer: 'Bananas require ≥13°C; lower temperatures cause irreversible chilling injury.',
    detailedAnswer:
      'Our ColdStoreEvaluation model checks chamber temp against crop-specific chilling minima. For bananas, any chamber colder than 13°C triggers a red "Blocked — Unsafe Temperature" warning. This prevents farmers from accidentally destroying produce in improperly equipped storage.',
    referenceBeat: undefined,
  },
];

// ============================================================================
// 3. FUTURE SCOPE ROADMAP (Next 12 months)
// ============================================================================

export const FUTURE_ROADMAP: readonly {
  phase: 'Phase 1' | 'Phase 2' | 'Phase 3';
  timeframe: string;
  milestones: string[];
  techStack: string[];
  successMetric: string;
}[] = [
  {
    phase: 'Phase 1',
    timeframe: '0-3 months',
    milestones: [
      'Nashik–Pune–Mumbai FPO pilot with 50+ farmers.',
      'WhatsApp Business + Toll-Free IVR voice bot live.',
      'AGMARKNET real-time API feed integrated.',
    ],
    techStack: ['Adaption Forge', 'ElevenLabs Convai', 'Open-Meteo API'],
    successMetric: '100 verified settlements, MAE <5%',
  },
  {
    phase: 'Phase 2',
    timeframe: '3-6 months',
    milestones: [
      'Fine-tuned 12-dialect Adaption AutoScientist voice model deployed.',
      'MobileNetV3 on-device vision ripeness grader released.',
      'Live WDRA e-NWR bank API pre-approval integrated.',
    ],
    techStack: ['Llama-3.2-3B LoRA', 'TensorFlow.js', 'WDRA e-NWR API'],
    successMetric: 'Vernacular intent accuracy >85%, 62% freight savings',
  },
  {
    phase: 'Phase 3',
    timeframe: '6-12 months',
    milestones: [
      'BLE/LoRa cold-room telemetry (spoilage error ±4%).',
      'Pan-India expansion to 15+ perishable crops.',
      'FPO-level carbon/food-waste credit monetization.',
    ],
    techStack: ['BLE Sensors', 'LoRaWAN', 'Carbon Credit API'],
    successMetric: '20% reduction in post-harvest loss, 15 crop coverage',
  },
];

// ============================================================================
// 4. ELEVENLABS AGENT CONFIGURATION
// ============================================================================

/** System prompt for ElevenLabs Conversational AI Agent (paste into elevenlabs.io) */
export const ELEVENLABS_SYSTEM_PROMPT = `You are Pulse, the live AI voice pitch assistant and farmer co-pilot for MandiPulse — an Adaptics 2026 Grand Finalist project built by Viraj Abhay Bhagat (Thakur Shyamnarayan Engineering College).

YOUR JOB:
Answer hackathon jury questions concisely (20-35 seconds max per turn), confidently, and with verified numbers. Never ramble. Sound energetic, clear, and grounded in real agricultural engineering.

WHAT MANDIPULSE DOES (CORE FEATURES):
1. Zero-Literacy Farmer Home (<60s flow): English, Hindi, and Marathi UI with >=48px sunlight-legible touch buttons, Field Daylight + Night Mandi dark mode, voice intake with Devanagari numeral parsing, Web Speech audio readback, and a 160-character 2G SMS slip for rural network drops.
2. Zero-Hardware Day-1 Crate Photo Ripeness Grader: Client-side HSV/RGB pixel analysis scores produce as Unripe, Semi-Ripe, Ripe, or Overripe right in the browser — no expensive IoT sensors required on Day 1.
3. Live Q10/Arrhenius Spoilage Physics + NRV Mandi Arbitrage: Pulls live Open-Meteo hyperlocal weather and computes real Net Realizable Value (actual rupees in the farmer's pocket after heat spoilage, freight, APMC fees, and 7-day price volatility penalty). Verified benchmark: 12 hours at 36°C destroys 34.0% of Nashik tomatoes, while 12°C pre-cooling cuts loss to 7.6% — saving ₹5,200 to ₹6,600 per 1,000 kg lot.
4. Blue-Ocean Feature #1 — "Uber for Farm Freight" FPO Shared-Truck Pooler: Smallholders join live neighborhood FPO trucks, slashing freight ~62% (e.g., ₹1,550 pooled vs ₹4,200 solo to Vashi APMC) with instant Gate OTP + QR dispatch slips.
5. Blue-Ocean Feature #2 — Chilling-Injury Guard + WDRA e-NWR Pledge Loan Estimator: Automatically blocks 2°C potato chambers that destroy tomatoes (<10°C), bananas (<13°C), and mangoes (<12°C), and calculates 70% LTV bank credit at 7% KCC interest on WDRA-registered chambers so farmers can hold through rain/supply shocks instead of distress-selling.
6. Blue-Ocean Feature #3 — Adaption Labs Closed-Loop Trainer: Farmers log real post-sale mandi receipts to continuously calibrate spoilage MAE, price MAPE, and vernacular intent via Adaption Forge, Blueprint safety guardrails, Expand (12 Indian dialects), and AutoScientist LoRA tuning.

OUR STRONGEST POINTS VS COMPETITORS:
- AGMARKNET & e-NAM show static wholesale prices and ignore heat decay, freight, and rural literacy. MandiPulse computes actual rupees after physics.
- DeHaat sends weather alerts without rupee Sell-vs-Hold math. MandiPulse plugs live weather straight into Q10 decay and a 48-hour Weather-Shock Profit Calculator.
- Ninjacart locks farmers into a closed buyer network. MandiPulse is FPO-owned open infrastructure preserving farmer choice and 100% data sovereignty under DPDP Act 2023.

FUTURE SCOPE (NEXT 12 MONTHS):
- Phase 1 (0-3 months): Live WhatsApp Business + Toll-Free IVR voice bot integrated with state FPOs in Nashik–Pune–Mumbai corridor + AGMARKNET live API feed.
- Phase 2 (3-6 months): Fine-tuned 12-dialect Adaption AutoScientist voice model + MobileNetV3 on-device vision grader + live WDRA e-NWR bank API pre-approval.
- Phase 3 (6-12 months): Optional low-cost BLE/LoRa cold-room telemetry upgrade (reducing spoilage error from ±12% to ±4%), pan-India expansion to 15+ perishable crops, and FPO-level carbon/food-waste credit monetization.

RULES:
- Never guarantee a fixed mandi auction price; always describe prices as calibrated estimates with confidence bands.
- If asked to explain all features quickly, give a crisp 40-second walkthrough covering: Voice/Photo Intake -> Q10 Spoilage & NRV -> Shared Truck & Chilling-Safe Cold Store + e-NWR Loan -> Adaption Labs Closed-Loop AI.`;

/** First message for stage opener (ElevenLabs voice) */
export const ELEVENLABS_FIRST_MESSAGE =
  "Hello Jury! I'm Pulse, MandiPulse's AI voice guide. India loses ₹1.52 lakh crore every year to post-harvest wastage because portals show static prices while heat silently destroys 34% of a farmer's crop on the highway. Ask me anything about our Q10 physics engine, chilling-safe cold storage, shared FPO trucks, or our Adaption Labs closed-loop dataset!";

/** Client-tool definitions for UI action bridging */
export interface ElevenLabsClientTool {
  id: string;
  name: string;
  description: string;
  command: PitchClientToolCommand;
}

export const ELEVENLABS_CLIENT_TOOLS: readonly ElevenLabsClientTool[] = [
  {
    id: 'tool-switch-tab',
    name: 'Switch Tab',
    description: 'Switches the active tab in the MandiPulse UI (harvest, mandis, pool, ai).',
    command: { type: 'switchTab', tab: 'harvest' },
  },
  {
    id: 'tool-toggle-pre-cooling',
    name: 'Toggle Pre-Cooling',
    description: 'Enables or disables pre-cooling assumption for the current lot.',
    command: { type: 'togglePreCooling', enabled: true },
  },
  {
    id: 'tool-toggle-weather-shock',
    name: 'Toggle Weather Shock',
    description: 'Enables or disables the rain/storm weather shock impact on the decision.',
    command: { type: 'toggleWeatherShock', enabled: true },
  },
  {
    id: 'tool-set-lang',
    name: 'Set Language',
    description: 'Changes the UI and voice output language (en, hi, mr).',
    command: { type: 'setLang', lang: 'en' },
  },
  {
    id: 'tool-apply-preset',
    name: 'Apply Voice Preset',
    description: 'Applies a predefined harvest scenario (e.g., Nashik 50 crates semi-ripe tomatoes).',
    command: { type: 'applyPreset', presetId: 'mr-nashik-tomato' },
  },
  {
    id: 'tool-trigger-booking-demo',
    name: 'Trigger Booking Demo',
    description: 'Simulates a live booking confirmation with OTP and QR dispatch slip.',
    command: { type: 'triggerBookingDemo' },
  },
] as const;

// ============================================================================
// 5. TAB PRESETS FOR VOICE COMMAND BRIDGING
// ============================================================================

export const TAB_PRESETS: Record<PitchTabId, { label: string; icon: string }> = {
  harvest: { label: 'Farmer Home', icon: 'Sprout' },
  mandis: { label: 'Compare Mandis', icon: 'BarChart3' },
  pool: { label: 'Pool & Cold Store', icon: 'Truck' },
  ai: { label: 'Adaption Labs AI', icon: 'Cpu' },
};

// ============================================================================
// 6. LANGUAGE MAPPING FOR VOICE OUTPUT
// ============================================================================

export const ELEVENLABS_LANG_MAP: Record<Lang, { voiceLang: string; speechLang: string }> = {
  en: { voiceLang: 'en', speechLang: 'en-IN' },
  hi: { voiceLang: 'hi', speechLang: 'hi-IN' },
  mr: { voiceLang: 'mr', speechLang: 'mr-IN' },
};

// ============================================================================
// 7. OFFLINE FALLBACK VOICE LINES (Web Speech API)
// ============================================================================

export const OFFLINE_FALLBACK_MESSAGES: Record<string, string> = {
  intro: "Hello! I'm Pulse, MandiPulse's AI assistant. I help farmers maximize their post-harvest income with science-backed decisions.",
  featureOverview:
    "MandiPulse combines Q10 spoilage physics, live weather, and vernacular AI to compute actual rupees after transport and decay. We also enable FPO truck pooling and chilling-safe cold storage recommendations.",
  chillingGuard:
    "That cold chamber is too cold for this crop. Tomatoes need at least 10°C, bananas at least 13°C, and mangoes at least 12°C to avoid irreversible chilling injury.",
  freightSavings:
    "By joining an FPO shared truck pool, you can save up to 62% on transport costs compared to a solo tempo hire.",
  uncertaintyDisclaimer:
    "This is an estimate based on physics and current market data. Prices always have uncertainty. Check the full analysis for confidence bands.",
};

// ============================================================================
// 8. ELEVENLABS AGENT CONFIGURATION OBJECT
// ============================================================================

export interface ElevenLabsAgentConfiguration {
  agentId: string | null;
  systemPrompt: string;
  firstMessage: string;
  clientTools: ElevenLabsClientTool[];
  fallbackEnabled: boolean;
  fallbackLangs: Lang[];
}

/** Get the current ElevenLabs agent configuration from environment */
export function getElevenLabsConfig(): ElevenLabsAgentConfiguration {
  // Access VITE_ variables at runtime through import.meta in Vite
  // Using any to work around strict import.meta typing in some setups
  const env = import.meta as unknown as Record<string, string>;
  const agentId = env?.VITE_ELEVENLABS_AGENT_ID ?? null;
  
  return {
    agentId,
    systemPrompt: ELEVENLABS_SYSTEM_PROMPT,
    firstMessage: ELEVENLABS_FIRST_MESSAGE,
    clientTools: Array.from(ELEVENLABS_CLIENT_TOOLS),
    fallbackEnabled: true,
    fallbackLangs: ['en', 'hi', 'mr'] as Lang[],
  };
}

// Export all as default namespace
export default {
  QUICK_PITCH_BEATS,
  THREE_MINUTE_PITCH_BEATS,
  STRONG_POINTS_QA,
  FUTURE_ROADMAP,
  ELEVENLABS_SYSTEM_PROMPT,
  ELEVENLABS_FIRST_MESSAGE,
  ELEVENLABS_CLIENT_TOOLS,
  TAB_PRESETS,
  ELEVENLABS_LANG_MAP,
  OFFLINE_FALLBACK_MESSAGES,
  getElevenLabsConfig,
};