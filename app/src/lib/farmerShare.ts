import { CROPS } from '../data/corridorData';
import type { DecisionRecommendation, HarvestLotInput, Lang } from '../types/mandipulse';

export function buildFarmerPlanMessage(
  rec: DecisionRecommendation,
  input: HarvestLotInput,
  lang: Lang,
): string {
  const crop = CROPS[input.cropId];
  const name = crop.names[lang];
  const kg = input.qtyKg;
  const crateCount = kg / crop.crateWeightKg;
  const crates = Math.max(1, Math.round(crateCount));
  const approx = crates === crateCount ? '' : '~';
  const mandi = rec.bestMandi.mandi.names[lang];
  const store = rec.action === 'HOLD_COLD_STORE' ? rec.bestSafeColdStore : null;
  const hours = store?.holdHours ?? input.holdHours;
  const net = Math.round(rec.bestNetValueInr).toLocaleString('en-IN');
  const saved = Math.round(rec.bestMandi.transportSavedInr).toLocaleString('en-IN');
  const lossFraction = store?.holdSpoilageFraction ?? rec.bestMandi.spoilageFraction;
  const loss = Math.round(lossFraction * 1000) / 10;

  if (lang === 'hi') {
    const action = {
      SELL_NOW: `${mandi} में अभी बेचें।`,
      POOL_TRUCK: `साझा गाड़ी से ${mandi} भेजें।`,
      HOLD_COLD_STORE: `${store?.store.names.hi ?? 'शीतगृह'} में ${hours} घंटे रखें।`,
      DIVERT_LOCAL: `पास में जल्दी बेचें। ${mandi} का अनुमान नीचे है।`,
    }[rec.action];
    return [
      `${name}, ${kg} किलो (${approx}${crates} ${crates === 1 ? 'पेटी' : 'पेटियाँ'})।`,
      action,
      `अनुमानित शुद्ध कमाई ₹${net}।`,
      `गर्मी से नुकसान ${loss}%।`,
      `भाड़े में बचत ₹${saved}।`,
    ].join('\n');
  }
  if (lang === 'mr') {
    const action = {
      SELL_NOW: `${mandi} येथे आजच विका.`,
      POOL_TRUCK: `सामायिक गाडीने ${mandi} येथे पाठवा.`,
      HOLD_COLD_STORE: `${store?.store.names.mr ?? 'शीतगृह'} येथे ${hours} तास ठेवा.`,
      DIVERT_LOCAL: `जवळच लगेच विका. ${mandi} येथील अंदाज खाली दिला आहे.`,
    }[rec.action];
    return [
      `${name}, ${kg} किलो (${approx}${crates} ${crates === 1 ? 'पेटी' : 'पेट्या'}).`,
      action,
      `अंदाजे निव्वळ रक्कम ₹${net}.`,
      `उष्णतेमुळे नुकसान ${loss}%.`,
      `भाड्यात बचत ₹${saved}.`,
    ].join('\n');
  }
  const action = {
    SELL_NOW: `Sell now at ${mandi}.`,
    POOL_TRUCK: `Share a truck to ${mandi}.`,
    HOLD_COLD_STORE: `Hold at ${store?.store.name ?? 'a cold store'} for ${hours}h.`,
    DIVERT_LOCAL: `Sell locally now. Figures below are for ${mandi}.`,
  }[rec.action];
  return [
    `${name}, ${kg} kg (${approx}${crates} ${crates === 1 ? 'crate' : 'crates'}).`,
    action,
    `Estimated net Rs ${net}.`,
    `Heat loss ${loss}%.`,
    `Freight saved Rs ${saved}.`,
  ].join('\n');
}

export function buildWhatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function buildSmsDeepLink(message: string): string {
  // Keep complete plan lines so a cut-off amount or market name cannot mislead.
  const lines = message.trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  let body = '';
  for (const line of lines) {
    const next = body ? `${body} ${line}` : line;
    if (next.length > 160) {
      if (!body) {
        const prefix = line.slice(0, 157).replace(/[\uD800-\uDBFF]$/, '');
        const boundary = prefix.lastIndexOf(' ');
        body = (boundary > 0 ? prefix.slice(0, boundary) : prefix) + '...';
      }
      break;
    }
    body = next;
  }
  return `sms:?body=${encodeURIComponent(body)}`;
}
