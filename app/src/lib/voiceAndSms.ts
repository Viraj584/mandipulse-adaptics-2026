import { CROPS } from '../data/corridorData';
import type {
  CropId,
  DecisionRecommendation,
  HarvestLotInput,
  Lang,
  MaturityStage,
  OriginHubId,
} from '../types/mandipulse';
import { actionLabel } from './i18n';

export interface VoicePreset {
  id: string;
  lang: Lang;
  label: string;
  transcript: string;
  patch: Partial<HarvestLotInput>;
}

export const VOICE_PRESETS: VoicePreset[] = [
  {
    id: 'mr-nashik-tomato',
    lang: 'mr',
    label: 'मराठी: नाशिक ५० क्रेट अर्धपक्व टोमॅटो',
    transcript: 'माझ्याकडे नाशिकमध्ये ५० क्रेट अर्धपक्व टोमॅटो आहेत, ३६ डिग्री ऊन आहे',
    patch: {
      cropId: 'tomato',
      qtyKg: 1000,
      maturity: 1,
      originHub: 'nashik',
      ambientTempC: 36,
      humidityPct: 70,
      waitBeforeDispatchHours: 6,
      weatherShockExpected: false,
    },
  },
  {
    id: 'hi-rain-shock',
    lang: 'hi',
    label: 'हिंदी: कल बारिश है, १० क्विंटल टमाटर रोकूं या बेचूं?',
    transcript: 'नासिक में १० क्विंटल अधपके टमाटर हैं, परसों बारिश आने वाली है',
    patch: {
      cropId: 'tomato',
      qtyKg: 1000,
      maturity: 1,
      originHub: 'nashik',
      ambientTempC: 34,
      humidityPct: 74,
      weatherShockExpected: true,
      holdHours: 48,
    },
  },
  {
    id: 'mr-lasalgaon-onion',
    lang: 'mr',
    label: 'मराठी: लासलगाव २० क्विंटल कांदा',
    transcript: 'लासलगावमध्ये २० क्विंटल कडक कांदा आहे, चांगला भाव कुठे मिळेल',
    patch: {
      cropId: 'onion',
      qtyKg: 2000,
      maturity: 0,
      originHub: 'lasalgaon',
      ambientTempC: 35,
      humidityPct: 62,
      weatherShockExpected: true,
      holdHours: 48,
    },
  },
  {
    id: 'hi-satara-banana',
    lang: 'hi',
    label: 'हिंदी: सातारा ८०० किलो पके केले',
    transcript: 'सातारा में ८०० किलो पके केले हैं, मुंबई या पुणे भेजना सही रहेगा',
    patch: {
      cropId: 'banana',
      qtyKg: 800,
      maturity: 2,
      originHub: 'satara',
      ambientTempC: 33,
      humidityPct: 72,
      useSharedTruckPool: true,
      weatherShockExpected: false,
    },
  },
  {
    id: 'en-mango-urgent',
    lang: 'en',
    label: 'EN: 600 kg ripe mangoes, Nashik summer heat',
    transcript: 'I have 600 kg ripe mangoes in Nashik at 37 degrees',
    patch: {
      cropId: 'mango',
      qtyKg: 600,
      maturity: 2,
      originHub: 'nashik',
      ambientTempC: 37,
      humidityPct: 65,
      usePreCooling: true,
      useSharedTruckPool: true,
    },
  },
  {
    id: 'en-spinach-overripe',
    lang: 'en',
    label: 'EN: 250 kg leafy greens, urgent local dispatch',
    transcript: '250 kg overripe spinach harvested this morning in 36C heat',
    patch: {
      cropId: 'spinach',
      qtyKg: 250,
      maturity: 3,
      originHub: 'nashik',
      ambientTempC: 36,
      humidityPct: 78,
      waitBeforeDispatchHours: 8,
      usePreCooling: false,
      weatherShockExpected: false,
    },
  },
];

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

function normalizeDigits(text: string): string {
  return text.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] ?? d);
}

export function parseVoiceTranscript(raw: string): Partial<HarvestLotInput> & { matchedSummary: string } {
  const norm = normalizeDigits(raw.toLowerCase());
  const patch: Partial<HarvestLotInput> = {};
  const parts: string[] = [];

  const cropRules: Array<[CropId, RegExp]> = [
    ['tomato', /tomato|टमाटर|टोमॅटो/],
    ['onion', /onion|प्याज|कांदा/],
    ['banana', /banana|केल|केळी/],
    ['spinach', /spinach|palak|leafy|पालक/],
    ['mango', /mango|आम|आंबा/],
  ];
  for (const [cid, re] of cropRules) {
    if (re.test(norm)) {
      patch.cropId = cid;
      parts.push(CROPS[cid].names.en);
      break;
    }
  }

  const hubRules: Array<[OriginHubId, RegExp]> = [
    ['lasalgaon', /lasalgaon|लासलगाव|लासलगांव/],
    ['satara', /satara|सातारा|सतारा/],
    ['nashik', /nashik|नाशिक|नासिक/],
  ];
  for (const [hid, re] of hubRules) {
    if (re.test(norm)) {
      patch.originHub = hid;
      parts.push(hid);
      break;
    }
  }

  const crateMatch = norm.match(/(\d+)\s*(crate|crates|क्रेट)/);
  const quintalMatch = norm.match(/(\d+)\s*(quintal|quintals|क्विंटल)/);
  const kgMatch = norm.match(/(\d+)\s*(kg|kilo|किलो)/);
  const crateWt = CROPS[patch.cropId ?? 'tomato'].crateWeightKg;

  if (crateMatch) {
    patch.qtyKg = Math.min(5000, Math.max(50, Number(crateMatch[1]) * crateWt));
    parts.push(`${patch.qtyKg} kg`);
  } else if (quintalMatch) {
    patch.qtyKg = Math.min(5000, Math.max(50, Number(quintalMatch[1]) * 100));
    parts.push(`${patch.qtyKg} kg`);
  } else if (kgMatch) {
    patch.qtyKg = Math.min(5000, Math.max(50, Number(kgMatch[1])));
    parts.push(`${patch.qtyKg} kg`);
  }

  const maturityRules: Array<[MaturityStage, RegExp]> = [
    [3, /overripe|अधिक पका|अतिपिक|खराब|urgent/],
    [1, /semi|breaker|अधपक|अर्धपक्व/],
    [0, /unripe|raw|firm|कच्चा|कडक/],
    [2, /ripe|पके|पका|पिकले/],
  ];
  for (const [stage, re] of maturityRules) {
    if (re.test(norm)) {
      patch.maturity = stage;
      break;
    }
  }

  const tempMatch = norm.match(/(\d{2})\s*(°|c|degree|डिग्री)/);
  if (tempMatch) {
    const val = Number(tempMatch[1]);
    if (val >= 10 && val <= 48) {
      patch.ambientTempC = val;
      parts.push(`${val}°C`);
    }
  }

  if (/rain|storm|बारिश|पाऊस|अवकाळी/.test(norm)) {
    patch.weatherShockExpected = true;
    parts.push('Rain shock ON');
  }

  return {
    ...patch,
    matchedSummary: parts.length > 0 ? `Parsed: ${parts.join(' · ')}` : 'Parsed general harvest query',
  };
}

export function buildSpokenSummary(
  rec: DecisionRecommendation,
  cropId: CropId,
  qtyKg: number,
  lang: Lang
): string {
  const cropName = CROPS[cropId].names[lang];
  const mandiName = rec.bestMandi.mandi.names[lang];
  const net = Math.round(rec.bestNetValueInr).toLocaleString('en-IN');
  const loss = Math.round(rec.bestMandi.spoilageFraction * 100);

  if (lang === 'mr') {
    return `${qtyKg} किलो ${cropName} साठी सल्ला: ${actionLabel('mr', rec.action)}. सर्वोत्तम मंडी ${mandiName}, निव्वळ नफा अंदाजे ${net} रुपये, उष्णतेमुळे नासाडी ${loss} टक्के.`;
  }
  if (lang === 'hi') {
    return `${qtyKg} किलो ${cropName} के लिए सलाह: ${actionLabel('hi', rec.action)}। सबसे अच्छी मंडी ${mandiName}, अनुमानित शुद्ध कमाई ${net} रुपये और गर्मी से नुकसान ${loss} प्रतिशत है।`;
  }
  return `Recommendation for ${qtyKg} kg ${cropName}: ${actionLabel('en', rec.action)}. Top market ${mandiName} with estimated net return of ${net} rupees and ${loss} percent heat spoilage.`;
}

export function speakRecommendation(text: string, lang: Lang): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === 'mr' ? 'mr-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    utter.rate = 0.96;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function buildLocalizedSms(
  rec: DecisionRecommendation,
  cropId: CropId,
  qtyKg: number,
  lang: Lang
): string {
  const crop = CROPS[cropId].names[lang];
  const mandi = rec.bestMandi.mandi.names[lang];
  const net = Math.round(rec.bestNetValueInr);
  const loss = Math.round(rec.bestMandi.spoilageFraction * 100);
  const safeH = Math.round(rec.bestMandi.remainingSafeHours);

  let msg: string;
  if (lang === 'mr') {
    msg = `MandiPulse: ${qtyKg}kg ${crop} -> ${mandi}. निव्वळ ₹${net} (नासाडी ${loss}%, सुरक्षित ${safeH}h). सल्ला: ${actionLabel('mr', rec.action)}`;
  } else if (lang === 'hi') {
    msg = `MandiPulse: ${qtyKg}kg ${crop} -> ${mandi}. शुद्ध ₹${net} (नुकसान ${loss}%, सुरक्षित ${safeH}h). सलाह: ${actionLabel('hi', rec.action)}`;
  } else {
    msg = rec.smsFallback160;
  }
  return msg.length <= 160 ? msg : `${msg.slice(0, 157)}...`;
}
