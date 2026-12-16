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
import { CloudRain, Snowflake, Truck, TrendingUp } from 'lucide-react';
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
  const toggles = [
    {
      key: 'precool',
      active: input.usePreCooling,
      label: t(lang, 'togglePreCool'),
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

      {/* Hourly Q10 Spoilage Curve */}
      <section
        className="rounded-xl border p-5 sm:p-6"
        style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold" style={{ color: 'var(--ink-primary)' }}>
              {t(lang, 'chartTitle')}
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--ink-secondary)' }}>
              {t(lang, 'chartSub')}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1.5" style={{ color: 'var(--status-danger)' }}>
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--status-danger)' }} />
              Open ({input.ambientTempC}°C)
            </span>
            <span className="flex items-center gap-1.5" style={{ color: 'var(--accent-primary)' }}>
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--accent-primary)' }} />
              Pre-Cooled (12°C)
            </span>
          </div>
        </div>

        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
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
                  borderRadius: '8px',
                  color: 'var(--ink-primary)',
                  fontSize: '12px',
                }}
                formatter={(value: number, name: string) => [
                  `${value.toFixed(1)}% loss`,
                  name === 'ambientLossPct' ? `Open Truck (${input.ambientTempC}°C)` : 'Pre-Cooled (12°C)',
                ]}
                labelFormatter={(h) => `Hours after harvest: ${h}h`}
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

      {/* Ranked Mandi Comparison Table / Cards */}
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
                className="flex flex-col justify-between gap-4 rounded-xl border p-4 md:flex-row md:items-center"
                style={{
                  backgroundColor: isBest ? 'var(--accent-primary-soft)' : 'var(--surface-2)',
                  borderColor: isBest ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold" style={{ color: 'var(--ink-primary)' }}>
                      #{idx + 1} {m.mandi.names[lang]}
                    </span>
                    {isBest && (
                      <span
                        className="rounded-md px-2 py-0.5 text-xs font-bold"
                        style={{
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--on-accent-primary)',
                        }}
                      >
                        BEST NET ₹
                      </span>
                    )}
                    {m.mandi.eNamEnabled && (
                      <span
                        className="rounded-md border px-2 py-0.5 text-xs font-medium"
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
                    {m.distanceKm} km · {m.totalExposureHours.toFixed(1)}h total · {m.effectiveTempC}°C transit · {m.mandi.dailyArrivalsMt} MT/day
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:gap-5">
                  <div>
                    <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                      {t(lang, 'grossRate')}
                    </div>
                    <div className="font-mono-num text-sm font-bold" style={{ color: 'var(--ink-primary)' }}>
                      ₹{m.expectedPricePerKg.toFixed(1)}/kg
                    </div>
                    <div className="font-mono-num text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      ₹{m.priceLowPerKg.toFixed(0)}–₹{m.priceHighPerKg.toFixed(0)}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                      {t(lang, 'spoilageLoss')}
                    </div>
                    <div
                      className="font-mono-num text-sm font-bold"
                      style={{ color: m.spoilageFraction >= 0.2 ? 'var(--status-danger)' : 'var(--ink-primary)' }}
                    >
                      -₹{Math.round(m.spoilageLossInr).toLocaleString('en-IN')}
                    </div>
                    <div className="font-mono-num text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      {(m.spoilageFraction * 100).toFixed(1)}% loss
                    </div>
                  </div>

                  <div>
                    <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                      {t(lang, 'freightCost')}
                    </div>
                    <div className="font-mono-num text-sm font-bold" style={{ color: 'var(--ink-primary)' }}>
                      -₹{Math.round(m.transportCostInr).toLocaleString('en-IN')}
                    </div>
                    {m.transportSavedInr > 0 && (
                      <div className="font-mono-num text-[11px] font-semibold" style={{ color: 'var(--accent-primary)' }}>
                        Saved ₹{Math.round(m.transportSavedInr).toLocaleString('en-IN')}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                      {t(lang, 'netReturn')}
                    </div>
                    <div className="font-mono-num text-base font-bold" style={{ color: 'var(--accent-primary)' }}>
                      ₹{Math.round(m.netRealizableValueInr).toLocaleString('en-IN')}
                    </div>
                    <div className="font-mono-num text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      ₹{m.netPerKgInr.toFixed(1)}/kg net
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onBookMandi(m)}
                  className="tactile-btn min-h-12 shrink-0 rounded-lg px-4 text-sm font-semibold"
                  style={{
                    backgroundColor: isBest ? 'var(--accent-primary)' : 'var(--surface-1)',
                    border: isBest ? 'none' : '1px solid var(--border-strong)',
                    color: isBest ? 'var(--on-accent-primary)' : 'var(--ink-primary)',
                  }}
                >
                  {t(lang, 'dispatchHere')}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
