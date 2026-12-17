import type { Lang } from './mandipulse';

export interface ElevenLabsPitchConfig {
  /** Null when the stage demo has no configured ElevenLabs agent. */
  agentId: string | null;
  mode: 'jury-pitch' | 'farmer-copilot';
  voiceLang: Lang;
  fallbackToBrowserTts: boolean;
}

export type PitchTabId = 'harvest' | 'mandis' | 'pool' | 'ai';

/** IDs from the app's VOICE_PRESETS catalog. */
export type PitchPresetId =
  | 'mr-nashik-tomato'
  | 'hi-rain-shock'
  | 'mr-lasalgaon-onion'
  | 'hi-satara-banana'
  | 'en-mango-urgent'
  | 'en-spinach-overripe';

/** Toggle commands carry the desired state so replaying a beat is idempotent. */
export type PitchClientToolCommand =
  | { type: 'switchTab'; tab: PitchTabId }
  | { type: 'applyPreset'; presetId: PitchPresetId }
  | { type: 'togglePreCooling'; enabled: boolean }
  | { type: 'toggleWeatherShock'; enabled: boolean }
  | { type: 'setLang'; lang: Lang }
  | { type: 'triggerBookingDemo' };

export interface JuryBeat {
  id: string;
  title: string;
  durationSec: number;
  tab: PitchTabId;
  talkingPoints: readonly string[];
  /** Null for a narration-only beat. */
  liveActionCommand: PitchClientToolCommand | null;
}

/** Percentage fields use 95 for 95%. Unmeasured results are null. */
export interface AdaptionCorpusStats {
  totalRows: number;
  languagesCount: number;
  blueprintPassRatePct: number | null;
  autoscientistRunId: string | null;
  baseModel: string;
  baselineMaePct: number | null;
  tunedMaePct: number | null;
  creditsBudgetInr: number;
}
