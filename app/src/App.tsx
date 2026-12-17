import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CloudSun,
  Cpu,
  Moon,
  RefreshCw,
  Sprout,
  Sun,
  Truck,
} from 'lucide-react';
import { AdaptionAITab } from './components/AdaptionAITab';
import { BookingModal } from './components/BookingModal';
import { CompareMandisTab } from './components/CompareMandisTab';
import { FarmerHomeTab } from './components/FarmerHomeTab';
import { FarmerVoiceHelper } from './components/FarmerVoiceHelper';
import { PoolAndColdStoreTab } from './components/PoolAndColdStoreTab';
import {
  CROPS,
  INITIAL_SETTLEMENTS,
  ORIGIN_HUBS,
  getPoolsForHub,
} from './data/corridorData';
import { t } from './lib/i18n';
import { computeAdaptionMetrics, evaluateDecision } from './lib/physicsEngine';
import { fetchLiveHubWeather, getOfflineWeatherFallback } from './lib/weatherService';
import type {
  BookingConfirmation,
  ColdStoreEvaluation,
  HarvestLotInput,
  Lang,
  MandiNRVResult,
  SettlementReceipt,
  TruckPoolRecord,
  WeatherState,
} from './types/mandipulse';
import type { PitchTabId } from './types/pitchAndAdaption';

type TabId = PitchTabId;

const INITIAL_INPUT: HarvestLotInput = {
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
};

function generateOtp(): string {
  return String(1000 + Math.floor(Math.random() * 8999));
}

export function App() {
  const [lang, setLang] = useState<Lang>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [activeTab, setActiveTab] = useState<TabId>('harvest');
  const [input, setInput] = useState<HarvestLotInput>(INITIAL_INPUT);
  const [weather, setWeather] = useState<WeatherState>(() => getOfflineWeatherFallback('nashik'));
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [joinedPoolIds, setJoinedPoolIds] = useState<string[]>([]);
  const [bookedStoreIds, setBookedStoreIds] = useState<string[]>([]);
  const [receipts, setReceipts] = useState<SettlementReceipt[]>(INITIAL_SETTLEMENTS);
  const [booking, setBooking] = useState<BookingConfirmation | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const loadWeather = async (hubId: HarvestLotInput['originHub'], applyTemp: boolean) => {
    setWeatherLoading(true);
    const next = await fetchLiveHubWeather(hubId);
    setWeather(next);
    if (applyTemp && next.source === 'open-meteo-live') {
      setInput((prev) => ({
        ...prev,
        ambientTempC: next.tempC,
        humidityPct: next.humidityPct,
      }));
    }
    setWeatherLoading(false);
  };

  useEffect(() => {
    void loadWeather(input.originHub, false);
  }, [input.originHub]);

  const handleUpdateInput = (patch: Partial<HarvestLotInput>) => {
    setInput((prev) => ({ ...prev, ...patch }));
  };

  const recommendation = useMemo(() => evaluateDecision(input), [input]);
  const adaptionMetrics = useMemo(() => computeAdaptionMetrics(receipts), [receipts]);

  const handleBookMandi = (result: MandiNRVResult) => {
    setBooking({
      bookingId: `MP-${Date.now().toString().slice(-5)}`,
      type: result.isPooled ? 'truck-pool' : 'direct-mandi',
      title: `${result.mandi.names[lang]} (${result.isPooled ? t(lang, 'sharedTruckTag') : t(lang, 'directSaleTag')})`,
      subtitle: `${input.qtyKg} kg ${CROPS[input.cropId].names[lang]} · Est. Net ₹${Math.round(result.netRealizableValueInr).toLocaleString('en-IN')}`,
      otp: generateOtp(),
      qtyKg: input.qtyKg,
      estimatedNetInr: Math.round(result.netRealizableValueInr),
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  };

  const handleJoinPool = (pool: TruckPoolRecord) => {
    setJoinedPoolIds((prev) => (prev.includes(pool.id) ? prev : [...prev, pool.id]));
    setInput((prev) => ({
      ...prev,
      useSharedTruckPool: true,
      usePreCooling: pool.vehicleType === 'insulated-reefer' ? true : prev.usePreCooling,
    }));
    setBooking({
      bookingId: `POOL-${Date.now().toString().slice(-4)}`,
      type: 'truck-pool',
      title: `${pool.fpoNames[lang]} → ${pool.targetMandiNames[lang]}`,
      subtitle: `${pool.departureLabels[lang]} · ${pool.cabinTempC}°C · Shared Freight ₹${Math.round(pool.pooledCostPerKg * input.qtyKg).toLocaleString('en-IN')}`,
      otp: generateOtp(),
      qtyKg: input.qtyKg,
      estimatedNetInr: Math.round(recommendation.bestNetValueInr),
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  };

  const handleBookColdStore = (evalItem: ColdStoreEvaluation) => {
    if (!evalItem.isChillingSafe) return;
    setBookedStoreIds((prev) =>
      prev.includes(evalItem.store.id) ? prev : [...prev, evalItem.store.id]
    );
    setBooking({
      bookingId: `COLD-${Date.now().toString().slice(-4)}`,
      type: 'cold-store',
      title: `${evalItem.store.names[lang]} (${evalItem.store.chamberTempC}°C)`,
      subtitle: `Hold ${evalItem.holdHours}h · Storage ₹${Math.round(evalItem.storageCostInr).toLocaleString('en-IN')}${
        evalItem.enwrLoanEligibleInr > 0
          ? ` · e-NWR Credit ₹${Math.round(evalItem.enwrLoanEligibleInr).toLocaleString('en-IN')}`
          : ''
      }`,
      otp: generateOtp(),
      qtyKg: input.qtyKg,
      estimatedNetInr: Math.round(evalItem.projectedNetValueInr),
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  };

  const handleQuickConfirm = () => {
    if (recommendation.action === 'HOLD_COLD_STORE' && recommendation.bestSafeColdStore) {
      handleBookColdStore(recommendation.bestSafeColdStore);
      return;
    }
    handleBookMandi(recommendation.bestMandi);
  };

  const navItems: Array<{ id: TabId; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'harvest', label: t(lang, 'tabHarvest'), Icon: Sprout },
    { id: 'mandis', label: t(lang, 'tabMandis'), Icon: BarChart3 },
    { id: 'pool', label: t(lang, 'tabPool'), Icon: Truck },
    { id: 'ai', label: t(lang, 'tabAI'), Icon: Cpu },
  ];

  return (
    <div className="min-h-screen pb-24 lg:pb-8" style={{ backgroundColor: 'var(--ground)', color: 'var(--ink-primary)' }}>
      {/* TOP BAR */}
      <header
        className="sticky top-0 z-30 border-b"
        style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand mark */}
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-lg"
              style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--on-accent-primary)' }}
              aria-hidden="true"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20V10" />
                <path d="M12 14c-4.5 0-7-2.5-7-7 4.5 0 7 2.5 7 7Z" />
                <path d="M12 11c3.5 0 6-2 6-6-3.5 0-6 2-6 6Z" />
                <path d="M3 20h18" />
              </svg>
            </div>
            <div>
              <h1 className="font-display text-lg font-bold leading-tight" style={{ color: 'var(--ink-primary)' }}>
                {t(lang, 'appName')}
              </h1>
              <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                {t(lang, 'appTagline')}
              </p>
            </div>
          </div>

          {/* Live Weather + Language + Theme controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadWeather(input.originHub, true)}
              title="Sync live Open-Meteo weather into lot temperature"
              className="tactile-btn inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink-primary)',
              }}
            >
              <CloudSun className="h-4 w-4" style={{ color: 'var(--accent-secondary)' }} />
              <span className="font-mono-num">
                {ORIGIN_HUBS[input.originHub].names[lang]} {weather.tempC}°C
              </span>
              <span className="hidden text-[11px] sm:inline" style={{ color: 'var(--ink-secondary)' }}>
                · {weather.source === 'open-meteo-live' ? t(lang, 'liveWeather') : t(lang, 'offlineWeather')}
              </span>
              <RefreshCw className={`h-3.5 w-3.5 ${weatherLoading ? 'animate-spin' : ''}`} />
            </button>

            {/* Language Switcher: EN / हिंदी / मराठी */}
            <div
              role="group"
              aria-label="Language"
              className="inline-flex rounded-lg border p-0.5"
              style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border-subtle)' }}
            >
              {([
                ['en', 'EN'],
                ['hi', 'हिंदी'],
                ['mr', 'मराठी'],
              ] as Array<[Lang, string]>).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  aria-pressed={lang === code}
                  className="tactile-btn min-h-9 rounded-md px-2.5 text-xs font-bold"
                  style={{
                    backgroundColor: lang === code ? 'var(--accent-primary)' : 'transparent',
                    color: lang === code ? 'var(--on-accent-primary)' : 'var(--ink-primary)',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setTheme((cur) => (cur === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? t(lang, 'nightMode') : t(lang, 'daylightMode')}
              className="tactile-btn inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink-primary)',
              }}
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              <span className="hidden md:inline">
                {theme === 'light' ? t(lang, 'nightMode') : t(lang, 'daylightMode')}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN SHELL: DESKTOP LEFT RAIL + CONTENT */}
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 pt-6 sm:px-6 lg:flex-row">
        <nav aria-label="Main navigation" className="hidden w-56 shrink-0 flex-col gap-1.5 lg:flex">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={active ? 'page' : undefined}
                className="tactile-btn flex min-h-12 items-center gap-3 rounded-xl border px-3.5 text-left text-sm font-semibold"
                style={{
                  backgroundColor: active ? 'var(--accent-primary)' : 'var(--surface-1)',
                  borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                  color: active ? 'var(--on-accent-primary)' : 'var(--ink-primary)',
                }}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}

          <div
            className="mt-4 rounded-xl border p-4 text-xs leading-relaxed"
            style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}
          >
            <p className="font-semibold" style={{ color: 'var(--ink-primary)' }}>
              Adaptics 2026 Prototype
            </p>
            <p className="mt-1">
              Built by Viraj Abhay Bhagat (TSEC) for MnM × Adaption Labs Open Innovation Hackathon.
            </p>
            <p className="font-mono-num mt-2 text-[11px]">
              NABCONS 2022 · Agri Census · Open-Meteo · Q10 Physics
            </p>
          </div>
        </nav>

        <main className="min-w-0 flex-1">
          {activeTab === 'harvest' && (
            <FarmerHomeTab
              lang={lang}
              input={input}
              onUpdateInput={handleUpdateInput}
              recommendation={recommendation}
              onQuickConfirm={handleQuickConfirm}
              onGoToTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'mandis' && (
            <CompareMandisTab
              lang={lang}
              input={input}
              onUpdateInput={handleUpdateInput}
              recommendation={recommendation}
              onBookMandi={handleBookMandi}
            />
          )}

          {activeTab === 'pool' && (
            <PoolAndColdStoreTab
              lang={lang}
              input={input}
              onUpdateInput={handleUpdateInput}
              pools={getPoolsForHub(input.originHub)}
              joinedPoolIds={joinedPoolIds}
              onJoinPool={handleJoinPool}
              coldStores={recommendation.coldStoreEvaluations}
              bookedStoreIds={bookedStoreIds}
              onBookColdStore={handleBookColdStore}
            />
          )}

          {activeTab === 'ai' && (
            <AdaptionAITab
              lang={lang}
              input={input}
              onAddReceipt={(rec) => setReceipts((prev) => [rec, ...prev])}
              recommendation={recommendation}
              receipts={receipts}
              metrics={adaptionMetrics}
            />
          )}
        </main>
      </div>

      {/* MOBILE THUMB-REACH BOTTOM DOCK */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t lg:hidden"
        style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
      >
        {navItems.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={active ? 'page' : undefined}
              className="flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold"
              style={{
                color: active ? 'var(--accent-primary)' : 'var(--ink-secondary)',
                borderTop: active ? '2px solid var(--accent-primary)' : '2px solid transparent',
              }}
            >
              <Icon className="h-5 w-5" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      <FarmerVoiceHelper
        lang={lang}
        activeTab={activeTab}
        input={input}
        recommendation={recommendation}
        onNavigateTab={setActiveTab}
        onSetLang={setLang}
        onUpdateInput={handleUpdateInput}
        onConfirmRecommended={handleQuickConfirm}
      />

      <BookingModal lang={lang} booking={booking} onClose={() => setBooking(null)} />
    </div>
  );
}

export default App;
