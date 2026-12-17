export type Lang = 'en' | 'hi' | 'mr';

export type CropId = 'tomato' | 'onion' | 'banana' | 'spinach' | 'mango' | 'grapes' | 'potato' | 'okra';

export type MaturityStage = 0 | 1 | 2 | 3;

export type RegionId = 'maharashtra' | 'karnataka' | 'madhya-pradesh' | 'gujarat';

export type OriginHubId = 'nashik' | 'lasalgaon' | 'satara' | 'kolar' | 'indore' | 'anand';

export type ActionType = 'SELL_NOW' | 'POOL_TRUCK' | 'HOLD_COLD_STORE' | 'DIVERT_LOCAL';

export interface CropSpec {
  id: CropId;
  names: Record<Lang, string>;
  lambda0PerDay: number;
  q10: number;
  tRefC: number;
  chillingMinC: number;
  optimalStoreC: number;
  optimalRhMin: number;
  optimalRhMax: number;
  humiditySensitivity: 'high-dry' | 'high-wet' | 'balanced';
  idealTransportEnv: Record<Lang, string>;
  regularTransportSpoilage: Record<Lang, string>;
  idealShelfDays: number;
  crateWeightKg: number;
  basePricePerKg: number;
  diversionThreshold: number;
}

export interface MandiRecord {
  region: RegionId;
  id: string;
  name: string;
  names: Record<Lang, string>;
  district: string;
  distanceKm: Record<OriginHubId, number>;
  transitHours: Record<OriginHubId, number>;
  apmcFeePct: number;
  priceMultiplier: Record<CropId, number>;
  volatilityCv: number;
  dailyArrivalsMt: number;
  eNamEnabled: boolean;
}

export interface ColdStoreRecord {
  region: RegionId;
  id: string;
  name: string;
  names: Record<Lang, string>;
  district: string;
  districtNames: Record<Lang, string>;
  distanceKm: number;
  chamberTempC: number;
  chamberType: 'multi-commodity' | 'potato-chiller' | 'controlled-atmosphere';
  freeCrates: number;
  totalCrates: number;
  tariffPerKgDay: number;
  wdraRegistered: boolean;
  preCoolingAvailable: boolean;
}

export interface TruckPoolRecord {
  region: RegionId;
  id: string;
  fpoName: string;
  fpoNames: Record<Lang, string>;
  targetMandiNames: Record<Lang, string>;
  departureLabels: Record<Lang, string>;
  vehicleLabels: Record<Lang, string>;
  originHub: OriginHubId;
  targetMandiId: string;
  targetMandiName: string;
  departureLabel: string;
  vehicleType: 'insulated-reefer' | 'covered-tempo';
  cabinTempC: number;
  capacityKg: number;
  bookedKg: number;
  farmersJoined: number;
  soloCostInr: number;
  pooledCostPerKg: number;
}

export interface WeatherState {
  hubId: OriginHubId;
  hubName: string;
  tempC: number;
  humidityPct: number;
  source: 'open-meteo-live' | 'offline-fallback' | 'manual-override';
  forecastNote: string;
  rainShockProbPct: number;
  updatedAt: string;
}

export interface HarvestLotInput {
  cropId: CropId;
  qtyKg: number;
  maturity: MaturityStage;
  originHub: OriginHubId;
  ambientTempC: number;
  humidityPct: number;
  waitBeforeDispatchHours: number;
  usePreCooling: boolean;
  useSharedTruckPool: boolean;
  weatherShockExpected: boolean;
  holdHours: number;
}

export interface MandiNRVResult {
  mandi: MandiRecord;
  distanceKm: number;
  totalExposureHours: number;
  effectiveTempC: number;
  expectedPricePerKg: number;
  priceLowPerKg: number;
  priceHighPerKg: number;
  grossValueInr: number;
  spoilageFraction: number;
  spoilageLossInr: number;
  transportCostInr: number;
  soloTransportCostInr: number;
  transportSavedInr: number;
  commissionInr: number;
  riskPenaltyInr: number;
  netRealizableValueInr: number;
  netPerKgInr: number;
  remainingSafeHours: number;
  isPooled: boolean;
}

export interface ColdStoreEvaluation {
  store: ColdStoreRecord;
  isChillingSafe: boolean;
  chillingWarning: string | null;
  chillingWarnings: Record<Lang, string> | null;
  holdHours: number;
  holdSpoilageFraction: number;
  storageCostInr: number;
  projectedFuturePricePerKg: number;
  projectedNetValueInr: number;
  deltaVsBestSellNowInr: number;
  enwrLoanEligibleInr: number;
  enwrMonthlyInterestInr: number;
}

export interface SpoilagePoint {
  hour: number;
  ambientLossPct: number;
  precooledLossPct: number;
  ambientValueInr: number;
  precooledValueInr: number;
}

export interface DecisionRecommendation {
  action: ActionType;
  headlineKey: string;
  bestMandi: MandiNRVResult;
  nearestMandi: MandiNRVResult;
  allMandis: MandiNRVResult[];
  coldStoreEvaluations: ColdStoreEvaluation[];
  bestSafeColdStore: ColdStoreEvaluation | null;
  bestNetValueInr: number;
  extraRupeesVsNearestInr: number;
  avoidedSpoilageInr: number;
  spoilageCurve: SpoilagePoint[];
  smsFallback160: string;
  confidenceLabel: 'high' | 'medium' | 'cautious';
  q10Debug: {
    lambda0: number;
    fMaturity: number;
    tAccelAmbient: number;
    tAccelCooled: number;
    gRh: number;
  };
}

export interface BookingConfirmation {
  bookingId: string;
  type: 'truck-pool' | 'cold-store' | 'direct-mandi';
  title: string;
  subtitle: string;
  otp: string;
  qtyKg: number;
  estimatedNetInr: number;
  createdAt: string;
}

export interface SettlementReceipt {
  id: string;
  date: string;
  cropId: CropId;
  mandiName: string;
  qtyKg: number;
  predictedPricePerKg: number;
  actualPricePerKg: number;
  predictedSpoilagePct: number;
  actualSpoilagePct: number;
  verifiedByFpo: boolean;
}

export interface AdaptionMetrics {
  settlementCount: number;
  spoilageMaePct: number;
  priceMapePct: number;
  vernacularIntentAccPct: number;
  loraEpoch: string;
  activeDialects: number;
}
