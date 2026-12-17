import { CROPS, ORIGIN_HUBS } from '../data/corridorData';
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
  {
    id: 'hi-kolar-grapes',
    lang: 'hi',
    label: 'कोलार से २० पेटी अंगूर',
    transcript: 'कोलार में २० पेटी अंगूर हैं। कहाँ बेचूँ?',
    patch: { cropId: 'grapes', qtyKg: 200, originHub: 'kolar' },
  },
  {
    id: 'hi-indore-potato',
    lang: 'hi',
    label: 'इंदौर से ५ क्विंटल आलू',
    transcript: 'इंदौर में ५ क्विंटल आलू हैं। किस मंडी में बेचूँ?',
    patch: { cropId: 'potato', qtyKg: 500, originHub: 'indore' },
  },
  {
    id: 'mr-anand-okra',
    lang: 'mr',
    label: 'आणंदहून १५० किलो भेंडी',
    transcript: 'आणंदहून १५० किलो भेंडी कुठे पाठवू?',
    patch: { cropId: 'okra', qtyKg: 150, originHub: 'anand' },
  },
];

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

function normalizeDigits(text: string): string {
  return text.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] ?? d);
}

export function parseVoiceTranscript(raw: string, lang?: Lang): Partial<HarvestLotInput> & { matchedSummary: string } {
  const norm = normalizeDigits(raw.toLowerCase());
  let summaryLang = lang ?? 'en';
  if (!lang && /[अ-ह]/.test(norm)) {
    const isMarathi = /माझ|आहे|आणि|कुठे|हून|मध्ये|भेंडी|द्राक्ष|बटाट|केळी|कांद|आंब|टोमॅटो/.test(norm);
    summaryLang = isMarathi ? 'mr' : 'hi';
  }
  const patch: Partial<HarvestLotInput> = {};
  const parts: string[] = [];

  const cropRules: Array<[CropId, RegExp]> = [
    ['tomato', /tomato|टमाटर|टोमॅटो/],
    ['onion', /onion|प्याज|कांदा/],
    ['banana', /banana|केला|केले|केलों|केळी|केळ्य/],
    ['spinach', /spinach|palak|leafy|पालक/],
    ['mango', /mango|(?<![\p{L}\p{M}])आम(?:ों)?(?![\p{L}\p{M}])|आंबा|आंबे/iu],
    ['grapes', /grape|अंगूर|अंगुर|द्राक्ष/],
    ['potato', /potato|आलू|आलु|बटाट/],
    ['okra', /okra|lady.?s?\s*finger|bhindi|भिंडी|भिण्डी|भेंडी/],
  ];
  for (const [cid, re] of cropRules) {
    if (re.test(norm)) {
      patch.cropId = cid;
      parts.push(CROPS[cid].names[summaryLang]);
      break;
    }
  }

  const hubRules: Array<[OriginHubId, RegExp]> = [
    ['lasalgaon', /lasalgaon|लासलगाव|लासलगांव/],
    ['kolar', /kolar|कोलार/],
    ['indore', /indore|इंदौर|इन्दौर|इंदूर/],
    ['anand', /anand|आणंद|आनंद/],
    ['satara', /satara|सातारा|सतारा/],
    ['nashik', /nashik|नाशिक|नासिक/],
  ];
  for (const [hid, re] of hubRules) {
    if (re.test(norm)) {
      patch.originHub = hid;
      parts.push(ORIGIN_HUBS[hid].names[summaryLang]);
      break;
    }
  }

  const crateMatch = norm.match(/(\d+)\s*(crates?|क्रेट|पेटी|पेटियाँ|पेट्या)/);
  const quintalMatch = norm.match(/(\d+)\s*(quintals?|क्विंटल|क्विन्टल)/);
  const kgMatch = norm.match(/(\d+)\s*(kg|kilo|किलो)/);
  const crateWt = CROPS[patch.cropId ?? 'tomato'].crateWeightKg;

  if (crateMatch) {
    patch.qtyKg = Math.min(5000, Math.max(50, Number(crateMatch[1]) * crateWt));
  } else if (quintalMatch) {
    patch.qtyKg = Math.min(5000, Math.max(50, Number(quintalMatch[1]) * 100));
  } else if (kgMatch) {
    patch.qtyKg = Math.min(5000, Math.max(50, Number(kgMatch[1])));
  }

  if (patch.qtyKg !== undefined) parts.push(`${patch.qtyKg} ${summaryLang === 'en' ? 'kg' : 'किलो'}`);

  const maturityRules: Array<[MaturityStage, RegExp]> = [
    [3, /overripe|अधिक पका|अतिपिक|खराब|urgent/],
    [1, /semi|breaker|अधपक|अर्धपक्व/],
    [0, /unripe|raw|firm|कच्च[ाेी]|कडक/],
    [2, /ripe|पके|पका|पिकले/],
  ];
  for (const [stage, re] of maturityRules) {
    if (re.test(norm)) {
      patch.maturity = stage;
      break;
    }
  }

  const tempMatch = norm.match(/(\d{2})\s*(°|c\b|degree|डिग्री|अंश)/);
  if (tempMatch) {
    const val = Number(tempMatch[1]);
    if (val >= 10 && val <= 48) {
      patch.ambientTempC = val;
      parts.push(summaryLang === 'en' ? `${val}°C` : `${val}°से.`);
    }
  }

  if (/rain|storm|बारिश|पाऊस|अवकाळी/.test(norm)) {
    patch.weatherShockExpected = true;
    parts.push({ en: 'Rain shock ON', hi: 'बारिश की आशंका', mr: 'पावसाची शक्यता' }[summaryLang]);
  }

  return {
    ...patch,
    matchedSummary: parts.length
      ? `${{ en: 'Parsed', hi: 'समझी गई जानकारी', mr: 'समजलेली माहिती' }[summaryLang]}: ${parts.join(' · ')}`
      : { en: 'Parsed general harvest query', hi: 'फसल के बारे में सवाल', mr: 'पिकाबद्दल प्रश्न' }[summaryLang],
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
  const hold = rec.action === 'HOLD_COLD_STORE' ? rec.bestSafeColdStore : null;
  const loss = Math.round((hold?.holdSpoilageFraction ?? rec.bestMandi.spoilageFraction) * 100);

  const advice = hold ? {
    en: `Hold at ${hold.store.name} for ${hold.holdHours}h`,
    hi: `${hold.store.names.hi} में ${hold.holdHours} घंटे रखें`,
    mr: `${hold.store.names.mr} येथे ${hold.holdHours} तास ठेवा`,
  }[lang] : actionLabel(lang, rec.action);

  if (lang === 'mr') {
    return `${qtyKg} किलो ${cropName} साठी सल्ला: ${advice}. सर्वोत्तम बाजार ${mandiName}, निव्वळ नफा अंदाजे ${net} रुपये, उष्णतेमुळे नासाडी ${loss} टक्के.`;
  }
  if (lang === 'hi') {
    return `${qtyKg} किलो ${cropName} के लिए सलाह: ${advice}। सबसे अच्छी मंडी ${mandiName}, अनुमानित शुद्ध कमाई ${net} रुपये और गर्मी से नुकसान ${loss} प्रतिशत है।`;
  }
  return `Recommendation for ${qtyKg} kg ${cropName}: ${advice}. Top market ${mandiName} with estimated net return of ${net} rupees and ${loss} percent heat spoilage.`;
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
  const hold = rec.action === 'HOLD_COLD_STORE' ? rec.bestSafeColdStore : null;
  const loss = Math.round((hold?.holdSpoilageFraction ?? rec.bestMandi.spoilageFraction) * 100);
  if (lang === 'en') return rec.smsFallback160;
  const action = lang === 'hi' ? {
    SELL_NOW: `${mandi} में अभी बेचें`,
    POOL_TRUCK: `साझा गाड़ी से ${mandi} भेजें`,
    HOLD_COLD_STORE: `${hold?.store.names.hi ?? 'शीतगृह'} में ${hold?.holdHours ?? 0} घंटे रखें`,
    DIVERT_LOCAL: 'पास ही जल्दी बेचें',
  } : {
    SELL_NOW: `${mandi} येथे आजच विका`,
    POOL_TRUCK: `सामायिक गाडीने ${mandi} येथे पाठवा`,
    HOLD_COLD_STORE: `${hold?.store.names.mr ?? 'शीतगृह'} येथे ${hold?.holdHours ?? 0} तास ठेवा`,
    DIVERT_LOCAL: 'जवळच लगेच विका',
  };
  const msg = lang === 'hi'
    ? `${qtyKg} किलो ${crop}। ${action[rec.action]}। अनुमानित कमाई ₹${net}। नुकसान ${loss}%।`
    : `${qtyKg} किलो ${crop}. ${action[rec.action]}. अंदाजे निव्वळ रक्कम ₹${net}. नासाडी ${loss}%.`;
  return msg.length <= 160 ? msg : `${msg.slice(0, 157)}...`;
}
