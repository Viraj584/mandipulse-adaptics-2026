import { describe, expect, it } from 'vitest';
import {
  COLD_STORES,
  CROPS,
  INITIAL_SETTLEMENTS,
  INITIAL_TRUCK_POOLS,
  MANDIS,
  ORIGIN_HUBS,
} from '../data/corridorData';
import type { CropId, HarvestLotInput } from '../types/mandipulse';
import {
  ENWR_ANNUAL_INTEREST_RATE,
  ENWR_LTV_RATIO,
  WEATHER_SHOCK_PRICE_LIFT,
  analyzeCrateImagePixels,
  computeAdaptionMetrics,
  computeRemainingSafeHours,
  computeSpoilageFraction,
  evaluateDecision,
} from './physicsEngine';

function makeSolidRgba(r: number, g: number, b: number, pixels = 64): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(pixels * 4);
  for (let i = 0; i < pixels; i += 1) {
    buf[i * 4] = r;
    buf[i * 4 + 1] = g;
    buf[i * 4 + 2] = b;
    buf[i * 4 + 3] = 255;
  }
  return buf;
}

const BASE_TOMATO_INPUT: HarvestLotInput = {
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
  holdHours: 48,
};

describe('corridorData integrity', () => {
  it('defines all 5 crops, 3 origin hubs, 5 mandis, 4 cold stores, 4 pools, and 5 settlements', () => {
    expect(Object.keys(CROPS)).toHaveLength(5);
    expect(Object.keys(ORIGIN_HUBS)).toHaveLength(3);
    expect(MANDIS).toHaveLength(5);
    expect(COLD_STORES).toHaveLength(4);
    expect(INITIAL_TRUCK_POOLS).toHaveLength(4);
    expect(INITIAL_SETTLEMENTS).toHaveLength(5);
  });
});

describe('Q10 spoilage physics benchmark', () => {
  it('matches the verified Nashik tomato 36C 12h semiripe 70% RH benchmark (~34.0%)', () => {
    const ambientLoss = computeSpoilageFraction(CROPS.tomato, 1, 36, 70, 12);
    expect(ambientLoss).toBeGreaterThanOrEqual(0.33);
    expect(ambientLoss).toBeLessThanOrEqual(0.35);
    expect(ambientLoss).toBeCloseTo(0.34, 2);
  });

  it('matches the verified pre-cooled 12C 12h semiripe 70% RH benchmark (~7.6%)', () => {
    const precooledLoss = computeSpoilageFraction('tomato', 1, 12, 70, 12);
    expect(precooledLoss).toBeGreaterThanOrEqual(0.07);
    expect(precooledLoss).toBeLessThanOrEqual(0.085);
    expect(precooledLoss).toBeCloseTo(0.0757, 3);
  });

  it('inverts spoilage accurately via computeRemainingSafeHours', () => {
    const safeAmbientHours = computeRemainingSafeHours(CROPS.tomato, 1, 36, 70, 0.2);
    const safeCooledHours = computeRemainingSafeHours(CROPS.tomato, 1, 12, 70, 0.2);

    expect(safeAmbientHours).toBeGreaterThan(5.5);
    expect(safeAmbientHours).toBeLessThan(7.5);
    expect(safeCooledHours).toBeGreaterThan(32);
    expect(computeSpoilageFraction(CROPS.tomato, 1, 36, 70, safeAmbientHours)).toBeCloseTo(0.2, 4);
  });
});

describe('chilling injury guard & WDRA e-NWR pledge loan', () => {
  it('flags the 2C potato-chiller for tomato, banana, and mango while allowing onion and spinach', () => {
    const chillingSensitive: CropId[] = ['tomato', 'banana', 'mango'];
    for (const cropId of chillingSensitive) {
      const rec = evaluateDecision({ ...BASE_TOMATO_INPUT, cropId });
      const potatoChiller = rec.coldStoreEvaluations.find(
        (ev) => ev.store.chamberType === 'potato-chiller',
      );
      expect(potatoChiller).toBeDefined();
      expect(potatoChiller?.isChillingSafe).toBe(false);
      expect(potatoChiller?.chillingWarning).toMatch(/chilling injury/i);
      expect(potatoChiller?.enwrLoanEligibleInr).toBe(0);
    }

    const coldTolerant: CropId[] = ['onion', 'spinach'];
    for (const cropId of coldTolerant) {
      const rec = evaluateDecision({ ...BASE_TOMATO_INPUT, cropId });
      const potatoChiller = rec.coldStoreEvaluations.find(
        (ev) => ev.store.chamberType === 'potato-chiller',
      );
      expect(potatoChiller?.isChillingSafe).toBe(true);
      expect(potatoChiller?.chillingWarning).toBeNull();
    }
  });

  it('computes WDRA e-NWR loan as 70% of stored value at 7% p.a. only for WDRA chilling-safe stores', () => {
    const rec = evaluateDecision(BASE_TOMATO_INPUT);
    const storedValueInr = CROPS.tomato.basePricePerKg * BASE_TOMATO_INPUT.qtyKg;
    const expectedLoan = Math.round(storedValueInr * ENWR_LTV_RATIO);
    const expectedMonthlyInterest = Math.round((expectedLoan * ENWR_ANNUAL_INTEREST_RATE) / 12);

    const wdraSafeStores = rec.coldStoreEvaluations.filter(
      (ev) => ev.store.wdraRegistered && ev.isChillingSafe,
    );
    expect(wdraSafeStores.length).toBeGreaterThan(0);
    for (const ev of wdraSafeStores) {
      expect(ev.enwrLoanEligibleInr).toBe(expectedLoan);
      expect(ev.enwrMonthlyInterestInr).toBe(expectedMonthlyInterest);
    }

    const nonWdraStores = rec.coldStoreEvaluations.filter((ev) => !ev.store.wdraRegistered);
    expect(nonWdraStores.length).toBeGreaterThan(0);
    for (const ev of nonWdraStores) {
      expect(ev.enwrLoanEligibleInr).toBe(0);
      expect(ev.enwrMonthlyInterestInr).toBe(0);
    }
  });
});

describe('NRV arbitrage, shared-truck pooling, weather shock, spoilage curve, and SMS', () => {
  it('shared-truck pool beats solo transport cost and saves freight', () => {
    const pooledRec = evaluateDecision({
      ...BASE_TOMATO_INPUT,
      useSharedTruckPool: true,
    });
    const soloRec = evaluateDecision({
      ...BASE_TOMATO_INPUT,
      useSharedTruckPool: false,
    });

    const vashiPooled = pooledRec.allMandis.find((m) => m.mandi.id === 'vashi-mumbai');
    const vashiSolo = soloRec.allMandis.find((m) => m.mandi.id === 'vashi-mumbai');

    expect(vashiPooled).toBeDefined();
    expect(vashiSolo).toBeDefined();
    expect(vashiPooled!.isPooled).toBe(true);
    expect(vashiPooled!.transportCostInr).toBeLessThan(vashiPooled!.soloTransportCostInr);
    expect(vashiPooled!.transportSavedInr).toBeGreaterThan(2000);
    expect(vashiPooled!.transportCostInr).toBeLessThan(vashiSolo!.transportCostInr);
    expect(vashiPooled!.netRealizableValueInr).toBeGreaterThan(vashiSolo!.netRealizableValueInr);
  });

  it('implements exact NRV equation with riskPenalty = 0.5 * cv * P_hat * Q', () => {
    const rec = evaluateDecision(BASE_TOMATO_INPUT);
    for (const m of rec.allMandis) {
      const exactGross = m.expectedPricePerKg * BASE_TOMATO_INPUT.qtyKg;
      const exactRisk = 0.5 * m.mandi.volatilityCv * exactGross;
      const exactCommission = exactGross * m.mandi.apmcFeePct;
      const exactNrv =
        exactGross * (1 - m.spoilageFraction) -
        m.transportCostInr -
        exactCommission -
        exactRisk;

      expect(m.riskPenaltyInr).toBe(Math.round(exactRisk));
      expect(m.netRealizableValueInr).toBe(Math.round(exactNrv));
    }
  });

  it('applies 14% weather-shock price lift and recommends HOLD_COLD_STORE when profitable', () => {
    const shockRec = evaluateDecision({
      ...BASE_TOMATO_INPUT,
      weatherShockExpected: true,
      holdHours: 48,
    });

    expect(shockRec.bestSafeColdStore).not.toBeNull();
    expect(shockRec.bestSafeColdStore!.projectedFuturePricePerKg).toBeCloseTo(
      shockRec.bestMandi.expectedPricePerKg * (1 + WEATHER_SHOCK_PRICE_LIFT),
      2,
    );
    expect(shockRec.bestSafeColdStore!.deltaVsBestSellNowInr).toBeGreaterThan(0);
    expect(shockRec.action).toBe('HOLD_COLD_STORE');
  });

  it('produces a 0..48h hourly spoilageCurve with 49 points and preserves <= 160 char SMS', () => {
    const scenarios: HarvestLotInput[] = [
      BASE_TOMATO_INPUT,
      { ...BASE_TOMATO_INPUT, weatherShockExpected: true, holdHours: 48 },
      { ...BASE_TOMATO_INPUT, useSharedTruckPool: false, usePreCooling: true },
      {
        ...BASE_TOMATO_INPUT,
        cropId: 'spinach',
        maturity: 3,
        ambientTempC: 42,
        waitBeforeDispatchHours: 24,
      },
      {
        ...BASE_TOMATO_INPUT,
        cropId: 'mango',
        qtyKg: 12500,
        originHub: 'satara',
        weatherShockExpected: true,
      },
    ];

    for (const scenario of scenarios) {
      const rec = evaluateDecision(scenario);
      expect(rec.spoilageCurve).toHaveLength(49);
      expect(rec.spoilageCurve[0].hour).toBe(0);
      expect(rec.spoilageCurve[48].hour).toBe(48);
      expect(rec.spoilageCurve[12].ambientLossPct).toBeGreaterThanOrEqual(
        rec.spoilageCurve[12].precooledLossPct,
      );
      expect(rec.smsFallback160.length).toBeGreaterThan(20);
      expect(rec.smsFallback160.length).toBeLessThanOrEqual(160);
    }
  });
});

describe('analyzeCrateImagePixels HSV ripeness classifier', () => {
  it('classifies green, breaker yellow-orange, ripe red-orange, and dark-spotted overripe crates', () => {
    const unripe = analyzeCrateImagePixels(makeSolidRgba(62, 168, 56));
    expect(unripe.maturity).toBe(0);
    expect(unripe.confidencePct).toBeGreaterThanOrEqual(64);

    const breaker = analyzeCrateImagePixels(makeSolidRgba(232, 170, 42));
    expect(breaker.maturity).toBe(1);

    const ripe = analyzeCrateImagePixels(makeSolidRgba(218, 44, 34));
    expect(ripe.maturity).toBe(2);

    const overripe = analyzeCrateImagePixels(makeSolidRgba(68, 34, 26));
    expect(overripe.maturity).toBe(3);
  });
});

describe('computeAdaptionMetrics closed-loop telemetry', () => {
  it('computes spoilage MAE, price MAPE, and LoRA calibration from settlement receipts', () => {
    const metrics = computeAdaptionMetrics(INITIAL_SETTLEMENTS);
    expect(metrics.settlementCount).toBe(5);
    expect(metrics.spoilageMaePct).toBeGreaterThan(0);
    expect(metrics.spoilageMaePct).toBeLessThan(3);
    expect(metrics.priceMapePct).toBeGreaterThan(0);
    expect(metrics.priceMapePct).toBeLessThan(6);
    expect(metrics.vernacularIntentAccPct).toBeGreaterThan(90);
    expect(metrics.loraEpoch).toMatch(/^v2\./);

    const empty = computeAdaptionMetrics([]);
    expect(empty.settlementCount).toBe(0);
    expect(empty.loraEpoch).toBe('v1.0-base');
  });
});
