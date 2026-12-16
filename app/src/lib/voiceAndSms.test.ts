import { describe, expect, it } from 'vitest';
import { evaluateDecision } from './physicsEngine';
import { buildLocalizedSms, parseVoiceTranscript } from './voiceAndSms';

describe('vernacular voice parser & 2G SMS builder', () => {
  it('parses Marathi tomato crates, hub, maturity, and temperature', () => {
    const parsed = parseVoiceTranscript(
      'माझ्याकडे नाशिकमध्ये ५० क्रेट अर्धपक्व टोमॅटो आहेत, ३६ डिग्री ऊन आहे'
    );
    expect(parsed.cropId).toBe('tomato');
    expect(parsed.originHub).toBe('nashik');
    expect(parsed.qtyKg).toBe(1000);
    expect(parsed.maturity).toBe(1);
    expect(parsed.ambientTempC).toBe(36);
  });

  it('parses Hindi rain shock & quintal quantities', () => {
    const parsed = parseVoiceTranscript(
      'नासिक में १० क्विंटल अधपके टमाटर हैं, परसों बारिश आने वाली है'
    );
    expect(parsed.cropId).toBe('tomato');
    expect(parsed.qtyKg).toBe(1000);
    expect(parsed.weatherShockExpected).toBe(true);
  });

  it('keeps localized 2G SMS strictly within 160 characters for EN, HI, and MR', () => {
    const rec = evaluateDecision({
      cropId: 'tomato',
      qtyKg: 1000,
      maturity: 1,
      originHub: 'nashik',
      ambientTempC: 36,
      humidityPct: 70,
      waitBeforeDispatchHours: 6,
      usePreCooling: false,
      useSharedTruckPool: true,
      weatherShockExpected: false,
      holdHours: 48,
    });
    for (const lang of ['en', 'hi', 'mr'] as const) {
      const sms = buildLocalizedSms(rec, 'tomato', 1000, lang);
      expect(sms.length).toBeGreaterThan(20);
      expect(sms.length).toBeLessThanOrEqual(160);
    }
  });
});
