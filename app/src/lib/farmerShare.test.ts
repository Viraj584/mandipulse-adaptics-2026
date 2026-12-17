import { describe, expect, it } from 'vitest';
import type { DecisionRecommendation, HarvestLotInput, Lang } from '../types/mandipulse';
import {
  buildFarmerPlanMessage,
  buildSmsDeepLink,
  buildWhatsAppShareUrl,
} from './farmerShare';
import { evaluateDecision } from './physicsEngine';

const INPUT: HarvestLotInput = {
  cropId: 'tomato',
  qtyKg: 1000,
  maturity: 1,
  originHub: 'nashik',
  ambientTempC: 36,
  humidityPct: 70,
  waitBeforeDispatchHours: 2,
  usePreCooling: false,
  useSharedTruckPool: true,
  weatherShockExpected: false,
  holdHours: 0,
};

const RECOMMENDATION: DecisionRecommendation = {
  ...evaluateDecision(INPUT),
  action: 'SELL_NOW',
};

const LOCALIZED_CASES: ReadonlyArray<{
  lang: Lang;
  crop: string;
  quantity: string;
  action: string;
  net: string;
  loss: string;
  freightSaved: string;
}> = [
  {
    lang: 'en',
    crop: 'Tomato',
    quantity: '1000 kg',
    action: 'Sell now at',
    net: 'Estimated net Rs',
    loss: 'Heat loss',
    freightSaved: 'Freight saved Rs',
  },
  {
    lang: 'hi',
    crop: 'टमाटर',
    quantity: '1000 किलो',
    action: 'में अभी बेचें।',
    net: 'अनुमानित शुद्ध कमाई',
    loss: 'गर्मी से नुकसान',
    freightSaved: 'भाड़े में बचत',
  },
  {
    lang: 'mr',
    crop: 'टोमॅटो',
    quantity: '1000 किलो',
    action: 'येथे आजच विका.',
    net: 'अंदाजे निव्वळ रक्कम',
    loss: 'उष्णतेमुळे नुकसान',
    freightSaved: 'भाड्यात बचत',
  },
];

describe('buildFarmerPlanMessage', () => {
  it.each(LOCALIZED_CASES)(
    'builds a complete farmer plan in $lang',
    ({ lang, crop, quantity, action, net, loss, freightSaved }) => {
      const message = buildFarmerPlanMessage(RECOMMENDATION, INPUT, lang);
      const destination = RECOMMENDATION.bestMandi.mandi.names[lang];
      const estimatedNet = Math.round(RECOMMENDATION.bestNetValueInr).toLocaleString('en-IN');

      expect(message.split('\n')).toHaveLength(5);
      expect(message).toContain(crop);
      expect(message).toContain(quantity);
      expect(message).toContain(action);
      expect(message).toContain(destination);
      expect(message).toContain(net);
      expect(message).toContain(estimatedNet);
      expect(message).toContain(loss);
      expect(message).toContain(freightSaved);
    },
  );
});

describe('buildWhatsAppShareUrl', () => {
  it('builds a wa.me link with an encoded, round-trippable message', () => {
    const message = buildFarmerPlanMessage(RECOMMENDATION, INPUT, 'hi');
    const prefix = 'https://wa.me/?text=';

    const url = buildWhatsAppShareUrl(message);

    expect(url.startsWith(prefix)).toBe(true);
    expect(url).toBe(`${prefix}${encodeURIComponent(message)}`);
    expect(decodeURIComponent(url.slice(prefix.length))).toBe(message);
    expect(url).not.toContain('\n');
  });
});

describe('buildSmsDeepLink', () => {
  it.each(LOCALIZED_CASES)(
    'builds a concise SMS deep link in $lang',
    ({ lang, crop, action }) => {
      const message = buildFarmerPlanMessage(RECOMMENDATION, INPUT, lang);
      const prefix = 'sms:?body=';

      const url = buildSmsDeepLink(message);
      const body = decodeURIComponent(url.slice(prefix.length));

      expect(url.startsWith(prefix)).toBe(true);
      expect(body.length).toBeGreaterThan(20);
      expect(body.length).toBeLessThanOrEqual(160);
      expect(body).not.toContain('\n');
      expect(body).toContain(crop);
      expect(body).toContain(action);
      expect(body).toContain(RECOMMENDATION.bestMandi.mandi.names[lang]);
      expect(body).toContain(Math.round(RECOMMENDATION.bestNetValueInr).toLocaleString('en-IN'));
    },
  );

  it('caps an oversized decoded body at 160 characters', () => {
    const url = buildSmsDeepLink('Tomato, 1000 kg. ' + 'market details '.repeat(20));
    const body = decodeURIComponent(url.slice('sms:?body='.length));

    expect(body.length).toBeLessThanOrEqual(160);
    expect(body.startsWith('Tomato, 1000 kg.')).toBe(true);
  });
});
