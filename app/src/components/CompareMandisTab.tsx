import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CloudRain,
  Droplets,
  ShieldCheck,
  Snowflake,
  Thermometer,
  Truck,
  TrendingUp,
} from 'lucide-react';
import { CROPS } from '../data/corridorData';
import { t } from '../lib/i18n';
import type {
  DecisionRecommendation,
  HarvestLotInput,
  Lang,
  MandiNRVResult,
} from '../types/mandipulse';

interface CompareMandisTabProps {
  lang: Lang;
  input: HarvestLotInput;
  onUpdateInput: (patch: Partial<HarvestLotInput>) => void;
  recommendation: DecisionRecommendation;
  onBookMandi: (result: MandiNRVResult) => void;
}

export const CompareMandisTab: React.FC<CompareMandisTabProps> = ({
  lang,
  input,
  onUpdateInput,
  recommendation,
  onBookMandi,
}) => {
  const crop = CROPS[input.cropId];
  const toggles = [
    {
      key: 'precool',
      active: input.usePreCooling,
      label: `${t(lang, 'togglePreCool')} (${crop.optimalStoreC}°C)`,
      Icon: Snowflake,
      onClick: () => onUpdateInput({ usePreCooling: !input.usePreCooling }),
    },
    {
      key: 'pool',
      active: input.useSharedTruckPool,
      label: t(lang, 'togglePool'),
      Icon: Truck,
      onClick: () => onUpdateInput({ useSharedTruckPool: !input.useSharedTruckPool }),
    },
    {
      key: 'shock',
      active: input.weatherShockExpected,
      label: t(lang, 'toggleWeatherShock'),
      Icon: CloudRain,
      onClick: () => onUpdateInput({ weatherShockExpected: !input.weatherShockExpected }),
    },
  ];

  const chartData = recommendation.spoilageCurve.filter((pt) => pt.hour % 2 === 0);
  const openLabel = `${t(lang, 'openTruckLabel')} (${input.ambientTempC}°C)`;
  const cooledLabel = `${t(lang, 'preCooledLabel')} (${crop.optimalStoreC}°C)`;

  return (
    <div className="reveal-enter space-y-6">
      {/* Quick scenario toggles */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {toggles.map(({ key, active, label, Icon, onClick }) => (
          <button
            key={key}
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className="tactile-btn flex min-h-14 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left"
            style={{
              backgroundColor: active ? 'var(--accent-primary-soft)' : 'var(--surface-1)',
              borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <Icon
                className="h-5 w-5 shrink-0"
                style={{ color: active ? 'var(--accent-primary)' : 'var(--ink-secondary)' }}
              />
              <span className="text-sm font-semibold">{label}</span>
            </div>
            <span
              className="font-mono-num rounded-md px-2 py-0.5 text-xs font-bold"
              style={{
                backgroundColor: active ? 'var(--accent-primary)' : 'var(--surface-2)',
                color: active ? 'var(--on-accent-primary)' : 'var(--ink-secondary)',
              }}
            >
              {active ? 'ON' : 'OFF'}
            </span>
          </button>
        ))}
      </div>

      {/* Crop-Specific Transport & Spoilage Environment Guide */}
      <section
        className="rounded-xl border p-5 sm:p-6"
        style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Thermometer className="h-5 w-5" style={{ color: 'var(--accent-primary)' }} />
            <h2 className="font-display text-base font-bold sm:text-lg" style={{ color: 'var(--ink-primary)' }}>
              {t(lang, 'cropEnvTitle')} — {crop.names[lang]}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span
              className="font-mono-num inline-flex items-center gap-1 rounded-md border px-2.5 py-1"
              style={{
                backgroundColor: 'var(--accent-primary-soft)',
                borderColor: 'var(--accent-primary)',
                color: 'var(--accent-primary)',
              }}
            >
              <Snowflake className="h-3.5 w-3.5" />
              {t(lang, 'preCooledLabel')}: {crop.optimalStoreC}°C
            </span>
            <span
              className="font-mono-num inline-flex items-center gap-1 rounded-md border px-2.5 py-1"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink-primary)',
              }}
            >
              <Droplets className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
              {t(lang, 'idealRhLabel')}: {crop.optimalRhMin}–{crop.optimalRhMax}%
            </span>
            <span
              className="font-mono-num inline-flex items-center gap-1 rounded-md border px-2.5 py-1"
              style={{
                backgroundColor: 'var(--accent-secondary-soft)',
                borderColor: 'var(--accent-secondary)',
                color: 'var(--on-accent-secondary)',
              }}
            >
              {t(lang, 'safeTempFloorLabel')}: ≥{crop.chillingMinC}°C
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div
            className="rounded-xl border p-4"
            style={{
              backgroundColor: 'var(--accent-primary-soft)',
              borderColor: 'var(--accent-primary)',
            }}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--accent-primary)' }}>
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>{t(lang, 'idealEnvLabel')}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--ink-primary)' }}>
              {crop.idealTransportEnv[lang]}
            </p>
          </div>

          <div
            className="rounded-xl border p-4"
            style={{
              backgroundColor: 'var(--status-danger-soft)',
              borderColor: 'var(--status-danger)',
            }}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--status-danger)' }}>
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{t(lang, 'openTruckRiskLabel')}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--ink-primary)' }}>
              {crop.regularTransportSpoilage[lang]}
            </p>
          </div>
        </div>
      </section>

      {/* Hourly Q10 Spoilage Curve */}
      <section
        className="rounded-xl border p-5 sm:p-6"
        style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold" style={{ color: 'var(--ink-primary)' }}>
              {t(lang, 'chartTitle')} — {crop.names[lang]}
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--ink-secondary)' }}>
              {t(lang, 'chartSub')}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1.5" style={{ color: 'var(--status-danger)' }}>
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--status-danger)' }} />
              {openLabel}
            </span>
            <span className="flex items-center gap-1.5" style={{ color: 'var(--accent-primary)' }}>
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--accent-primary)' }} />
              {cooledLabel}
            </span>
          </div>
        </div>

        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis
                dataKey="hour"
                tickFormatter={(h) => `${h}h`}
                stroke="var(--ink-secondary)"
                fontSize={12}
              />
              <YAxis
                tickFormatter={(v) => `${v}%`}
                stroke="var(--ink-secondary)"
                fontSize={12}
                domain={[0, 100]}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--surface-1)',
                  borderColor: 'var(--border-strong)',
                  borderRadius: 10,
                  fontSize: 12,
                }}
                formatter={(value: number, name: string) => [
                  `${value}% ${t(lang, 'lossLabel')}`,
                  name === 'ambientLossPct' ? openLabel : cooledLabel,
                ]}
                labelFormatter={(h) => `${h}h`}
              />
              <Area
                type="monotone"
                dataKey="ambientLossPct"
                stroke="#b83227"
                fill="#b83227"
                fillOpacity={0.14}
                strokeWidth={2.5}
              />
              <Area
                type="monotone"
                dataKey="precooledLossPct"
                stroke="#1a7444"
                fill="#1a7444"
                fillOpacity={0.18}
                strokeWidth={2.5}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Ranked Regional Mandis Table */}
      <section
        className="rounded-xl border p-5 sm:p-6"
        style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" style={{ color: 'var(--accent-primary)' }} />
          <h2 className="font-display text-lg font-bold" style={{ color: 'var(--ink-primary)' }}>
            {t(lang, 'mandiTableTitle')}
          </h2>
        </div>

        <div className="mt-4 space-y-3">
          {recommendation.allMandis.map((m, idx) => {
            const isBest = idx === 0;
            return (
              <div
                key={m.mandi.id}
                className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
                style={{
                  backgroundColor: isBest ? 'var(--accent-primary-soft)' : 'var(--surface-2)',
                  borderColor: isBest ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-sm font-bold" style={{ color: 'var(--ink-primary)' }}>
                      #{idx + 1}
                    </span>
                    <h3 className="font-display text-base font-bold" style={{ color: 'var(--ink-primary)' }}>
                      {m.mandi.names[lang]}
                    </h3>
                    {isBest && (
                      <span
                        className="rounded-md px-2 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--on-accent-primary)',
                        }}
                      >
                        {t(lang, 'bestNetBadge')}
                      </span>
                    )}
                    {m.mandi.eNamEnabled && (
                      <span
                        className="rounded-md border px-1.5 py-0.5 text-[11px] font-medium"
                        style={{
                          backgroundColor: 'var(--surface-1)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--ink-secondary)',
                        }}
                      >
                        e-NAM
                      </span>
                    )}
                  </div>
                  <p className="font-mono-num mt-1 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    {m.distanceKm} km · {m.totalExposureHours.toFixed(1)} {t(lang, 'totalTimeUnit')} · {m.effectiveTempC}°C {t(lang, 'transitLabel')} · {m.mandi.dailyArrivalsMt} {t(lang, 'dailyArrivalsUnit')}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center sm:gap-5">
                  <div>
                    <span className="block text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      {t(lang, 'grossRate')}
                    </span>
                    <span className="font-mono-num text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
                      ₹{m.expectedPricePerKg.toFixed(1)}/kg
                    </span>
                    <span className="font-mono-num block text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      ₹{m.priceLowPerKg.toFixed(0)}–₹{m.priceHighPerKg.toFixed(0)}
                    </span>
                  </div>

                  <div>
                    <span className="block text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      {t(lang, 'spoilageLoss')}
                    </span>
                    <span className="font-mono-num text-sm font-semibold" style={{ color: 'var(--status-danger)' }}>
                      −₹{Math.round(m.spoilageLossInr).toLocaleString('en-IN')}
                    </span>
                    <span className="font-mono-num block text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      {(m.spoilageFraction * 100).toFixed(1)}% {t(lang, 'lossLabel')}
                    </span>
                  </div>

                  <div>
                    <span className="block text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      {t(lang, 'freightCost')}
                    </span>
                    <span className="font-mono-num text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
                      −₹{Math.round(m.transportCostInr).toLocaleString('en-IN')}
                    </span>
                    {m.transportSavedInr > 0 && (
                      <span className="font-mono-num block text-[11px] font-semibold" style={{ color: 'var(--accent-primary)' }}>
                        {t(lang, 'savedLabel')} ₹{Math.round(m.transportSavedInr).toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="block text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      {t(lang, 'netReturn')}
                    </span>
                    <span className="font-mono-num text-base font-bold" style={{ color: 'var(--accent-primary)' }}>
                      ₹{Math.round(m.netRealizableValueInr).toLocaleString('en-IN')}
                    </span>
                    <span className="font-mono-num block text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      ₹{m.netPerKgInr.toFixed(1)}{t(lang, 'perKgNetLabel')}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onBookMandi(m)}
                    className="tactile-btn col-span-2 min-h-12 rounded-lg border px-4 text-xs font-bold sm:col-span-1"
                    style={{
                      backgroundColor: isBest ? 'var(--accent-primary)' : 'var(--surface-1)',
                      borderColor: isBest ? 'var(--accent-primary)' : 'var(--border-strong)',
                      color: isBest ? 'var(--on-accent-primary)' : 'var(--ink-primary)',
                    }}
                  >
                    {t(lang, 'dispatchHere')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
