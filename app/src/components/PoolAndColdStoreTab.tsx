import React from 'react';
import {
  CheckCircle2,
  Landmark,
  ShieldAlert,
  Snowflake,
  Truck,
  Users,
} from 'lucide-react';
import { CROPS } from '../data/corridorData';
import { t } from '../lib/i18n';
import type {
  ColdStoreEvaluation,
  HarvestLotInput,
  Lang,
  TruckPoolRecord,
} from '../types/mandipulse';

interface PoolAndColdStoreTabProps {
  lang: Lang;
  input: HarvestLotInput;
  onUpdateInput: (patch: Partial<HarvestLotInput>) => void;
  pools: TruckPoolRecord[];
  joinedPoolIds: string[];
  onJoinPool: (pool: TruckPoolRecord) => void;
  coldStores: ColdStoreEvaluation[];
  bookedStoreIds: string[];
  onBookColdStore: (evalItem: ColdStoreEvaluation) => void;
}

const HOLD_OPTIONS = [24, 48, 72];

export const PoolAndColdStoreTab: React.FC<PoolAndColdStoreTabProps> = ({
  lang,
  input,
  onUpdateInput,
  pools,
  joinedPoolIds,
  onJoinPool,
  coldStores,
  bookedStoreIds,
  onBookColdStore,
}) => {
  const crop = CROPS[input.cropId];

  return (
    <div className="reveal-enter space-y-6">
      {/* BLUE OCEAN #1 — SHARED FARMER GROUP TRUCKS */}
      <section
        className="rounded-xl border p-5 sm:p-6"
        style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: 'var(--accent-primary-soft)', color: 'var(--accent-primary)' }}
          >
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold" style={{ color: 'var(--ink-primary)' }}>
              {t(lang, 'poolsTitle')}
            </h2>
            <p className="mt-0.5 text-sm" style={{ color: 'var(--ink-secondary)' }}>
              {t(lang, 'poolsSub')}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {pools.map((pool) => {
            const joined = joinedPoolIds.includes(pool.id);
            const effectiveBooked = Math.min(pool.capacityKg, pool.bookedKg + (joined ? input.qtyKg : 0));
            const fillPct = Math.round((effectiveBooked / pool.capacityKg) * 100);
            const remainingKg = Math.max(0, pool.capacityKg - effectiveBooked);
            const pooledLotCost = Math.round(pool.pooledCostPerKg * input.qtyKg);
            const savedRs = Math.max(0, pool.soloCostInr - pooledLotCost);
            const canFit = joined || remainingKg >= Math.min(200, input.qtyKg);

            return (
              <div
                key={pool.id}
                className="flex flex-col justify-between rounded-xl border p-4"
                style={{
                  backgroundColor: joined ? 'var(--accent-primary-soft)' : 'var(--surface-2)',
                  borderColor: joined ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold" style={{ color: 'var(--ink-primary)' }}>
                      {pool.fpoNames[lang]}
                    </h3>
                    <span
                      className="font-mono-num rounded-md px-2 py-0.5 text-xs font-semibold"
                      style={{
                        backgroundColor:
                          pool.vehicleType === 'insulated-reefer'
                            ? 'var(--accent-primary-soft)'
                            : 'var(--surface-1)',
                        color: 'var(--ink-primary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {pool.vehicleLabels[lang]}
                    </span>
                  </div>

                  <p className="mt-1 text-sm font-medium" style={{ color: 'var(--ink-secondary)' }}>
                    {t(lang, 'toDestinationPrefix')}{' '}
                    <strong style={{ color: 'var(--ink-primary)' }}>{pool.targetMandiNames[lang]}</strong> ·{' '}
                    {pool.departureLabels[lang]}
                  </p>

                  {/* Fill bar */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1" style={{ color: 'var(--ink-secondary)' }}>
                        <Users className="h-3.5 w-3.5" />
                        {pool.farmersJoined + (joined ? 1 : 0)} {t(lang, 'neighborFarmersLabel')}
                      </span>
                      <span className="font-mono-num font-semibold" style={{ color: 'var(--ink-primary)' }}>
                        {effectiveBooked}/{pool.capacityKg} kg ({fillPct}%)
                      </span>
                    </div>
                    <div
                      className="mt-1.5 h-2 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--surface-1)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${fillPct}%`,
                          backgroundColor: 'var(--accent-primary)',
                        }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div
                      className="rounded-lg border p-2.5"
                      style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
                    >
                      <span style={{ color: 'var(--ink-secondary)' }}>{t(lang, 'soloTempoLabel')}</span>
                      <p className="font-mono-num mt-0.5 text-sm font-semibold line-through" style={{ color: 'var(--ink-secondary)' }}>
                        ₹{pool.soloCostInr.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div
                      className="rounded-lg border p-2.5"
                      style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
                    >
                      <span style={{ color: 'var(--ink-secondary)' }}>{t(lang, 'sharedCostLabel')}</span>
                      <p className="font-mono-num mt-0.5 text-sm font-bold" style={{ color: 'var(--accent-primary)' }}>
                        ₹{pooledLotCost.toLocaleString('en-IN')} ({t(lang, 'saveAmountLabel')} ₹{savedRs.toLocaleString('en-IN')})
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canFit}
                  onClick={() => onJoinPool(pool)}
                  className="tactile-btn mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-bold disabled:opacity-50"
                  style={{
                    backgroundColor: joined ? 'var(--surface-1)' : 'var(--accent-primary)',
                    border: joined ? '1px solid var(--accent-primary)' : 'none',
                    color: joined ? 'var(--accent-primary)' : 'var(--on-accent-primary)',
                  }}
                >
                  {joined ? <CheckCircle2 className="h-4 w-4" /> : <Truck className="h-4 w-4" />}
                  {joined ? t(lang, 'poolJoined') : t(lang, 'joinPool')}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* BLUE OCEAN #2 — CROP-SAFE COLD STORAGE + BANK PLEDGE LOAN */}
      <section
        className="rounded-xl border p-5 sm:p-6"
        style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: 'var(--accent-secondary-soft)', color: 'var(--accent-secondary)' }}
            >
              <Snowflake className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold" style={{ color: 'var(--ink-primary)' }}>
                {t(lang, 'coldTitle')}
              </h2>
              <p className="mt-0.5 text-sm" style={{ color: 'var(--ink-secondary)' }}>
                {t(lang, 'coldSub')} ({crop.names[lang]} {t(lang, 'safeTempFloorLabel')}: ≥{crop.chillingMinC}°C)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {HOLD_OPTIONS.map((hrs) => (
              <button
                key={hrs}
                type="button"
                onClick={() => onUpdateInput({ holdHours: hrs })}
                aria-pressed={input.holdHours === hrs}
                className="tactile-btn font-mono-num min-h-10 rounded-lg border px-3 text-xs font-semibold"
                style={{
                  backgroundColor: input.holdHours === hrs ? 'var(--accent-secondary)' : 'var(--surface-2)',
                  borderColor: input.holdHours === hrs ? 'var(--accent-secondary)' : 'var(--border-subtle)',
                  color: input.holdHours === hrs ? 'var(--on-accent-secondary)' : 'var(--ink-primary)',
                }}
              >
                {t(lang, 'holdHoursPrefix')} {hrs}h
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {coldStores.map((ev) => {
            const booked = bookedStoreIds.includes(ev.store.id);
            const localizedWarning = ev.chillingWarnings?.[lang] ?? ev.chillingWarning;
            return (
              <div
                key={ev.store.id}
                className="flex flex-col justify-between rounded-xl border p-4"
                style={{
                  backgroundColor: !ev.isChillingSafe
                    ? 'var(--status-danger-soft)'
                    : booked
                      ? 'var(--accent-primary-soft)'
                      : 'var(--surface-2)',
                  borderColor: !ev.isChillingSafe
                    ? 'var(--status-danger)'
                    : booked
                      ? 'var(--accent-primary)'
                      : 'var(--border-subtle)',
                }}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold" style={{ color: 'var(--ink-primary)' }}>
                        {ev.store.names[lang]}
                      </h3>
                      <p className="font-mono-num mt-0.5 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                        {ev.store.districtNames[lang]} · {ev.store.distanceKm} km · {ev.store.chamberTempC}°C · ₹{ev.store.tariffPerKgDay}/kg
                      </p>
                    </div>
                    <span
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold"
                      style={{
                        backgroundColor: ev.isChillingSafe ? 'var(--accent-primary)' : 'var(--status-danger)',
                        color: '#ffffff',
                      }}
                    >
                      {ev.isChillingSafe ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <ShieldAlert className="h-3.5 w-3.5" />
                      )}
                      {ev.isChillingSafe ? t(lang, 'safeForCrop') : t(lang, 'unsafeChilling')}
                    </span>
                  </div>

                  {localizedWarning && (
                    <p
                      className="mt-3 rounded-lg border p-2.5 text-xs font-semibold leading-relaxed"
                      style={{
                        backgroundColor: 'var(--surface-1)',
                        borderColor: 'var(--status-danger)',
                        color: 'var(--status-danger)',
                      }}
                    >
                      {localizedWarning}
                    </p>
                  )}

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div
                      className="rounded-lg border p-2.5"
                      style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
                    >
                      <span style={{ color: 'var(--ink-secondary)' }}>{t(lang, 'freeSpaceLabel')}</span>
                      <p className="font-mono-num mt-0.5 text-sm font-bold" style={{ color: 'var(--ink-primary)' }}>
                        {ev.store.freeCrates} / {ev.store.totalCrates} {t(lang, 'cratesUnitLabel')}
                      </p>
                    </div>
                    <div
                      className="rounded-lg border p-2.5"
                      style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
                    >
                      <span style={{ color: 'var(--ink-secondary)' }}>
                        {t(lang, 'holdNetDeltaLabel')} ({ev.holdHours}h)
                      </span>
                      <p
                        className="font-mono-num mt-0.5 text-sm font-bold"
                        style={{ color: ev.deltaVsBestSellNowInr >= 0 ? 'var(--accent-primary)' : 'var(--ink-primary)' }}
                      >
                        {ev.deltaVsBestSellNowInr >= 0 ? '+' : ''}₹{Math.round(ev.deltaVsBestSellNowInr).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>

                  {ev.isChillingSafe && ev.enwrLoanEligibleInr > 0 && (
                    <div
                      className="mt-3 flex items-start gap-2 rounded-lg border p-2.5 text-xs"
                      style={{
                        backgroundColor: 'var(--surface-1)',
                        borderColor: 'var(--accent-secondary)',
                      }}
                    >
                      <Landmark className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent-secondary)' }} />
                      <div>
                        <span className="font-semibold" style={{ color: 'var(--ink-primary)' }}>
                          {t(lang, 'enwrLoanLabel')}
                        </span>
                        <p className="font-mono-num mt-0.5 font-bold" style={{ color: 'var(--accent-primary)' }}>
                          {t(lang, 'instantCreditPrefix')} ₹{Math.round(ev.enwrLoanEligibleInr).toLocaleString('en-IN')}{' '}
                          {t(lang, 'instantCreditSuffix')} (~₹{Math.round(ev.enwrMonthlyInterestInr)}{t(lang, 'perMonthShort')})
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!ev.isChillingSafe}
                  onClick={() => onBookColdStore(ev)}
                  className="tactile-btn mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-55"
                  style={{
                    backgroundColor: !ev.isChillingSafe
                      ? 'var(--surface-1)'
                      : booked
                        ? 'var(--surface-1)'
                        : 'var(--accent-primary)',
                    border: !ev.isChillingSafe
                      ? '1px solid var(--status-danger)'
                      : booked
                        ? '1px solid var(--accent-primary)'
                        : 'none',
                    color: !ev.isChillingSafe
                      ? 'var(--status-danger)'
                      : booked
                        ? 'var(--accent-primary)'
                        : 'var(--on-accent-primary)',
                  }}
                >
                  {!ev.isChillingSafe
                    ? t(lang, 'blockedUnsafeTemp')
                    : booked
                      ? t(lang, 'coldReserved')
                      : t(lang, 'reserveCold')}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
