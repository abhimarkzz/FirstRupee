export type BusinessModelType =
  | "d2c_apparel"
  | "cloud_kitchen"
  | "campus_saas"
  | "social_thrift"
  | "custom";

export type SalesChannel =
  | "direct_upi"
  | "d2c_website"
  | "amazon_in"
  | "instagram_dm"
  | "campus_offline";

export interface VentureInput {
  name: string;
  model: BusinessModelType;
  channel: SalesChannel;
  sellingPriceINR: number;
  rawMaterialCostINR: number;
  packagingCostINR: number;
  monthlyFixedCostINR: number;
  marketingSpendMonthlyINR: number;
  expectedMonthlyUnits: number;
  codSharePct: number;
  returnRtoPct: number;
  wastagePct: number;
  founderHoursMonthly: number;
  founderHourlyRateINR: number;
  gstRegistered: boolean;
  startingCapitalINR: number;
}

export interface CostBreakdownItem {
  key: string;
  label: string;
  category: "obvious" | "quiet";
  perUnitINR: number;
  pctOfPrice: number;
  sourceNote: string;
}

export interface FragilityFactor {
  variable: string;
  label: string;
  baseProfitPerUnitINR: number;
  downsideProfitPerUnitINR: number;
  upsideProfitPerUnitINR: number;
  swingINR: number;
  severity: "critical" | "high" | "moderate";
}

export interface MonteCarloHistogramBucket {
  bucketINR: number;
  count: number;
}

export interface MonteCarloResult {
  trials: number;
  profitProbabilityPct: number;
  p10MonthlyProfitINR: number;
  medianMonthlyProfitINR: number;
  p90MonthlyProfitINR: number;
  histogram: MonteCarloHistogramBucket[];
}

export interface PriceCliffWarning {
  triggered: boolean;
  title: string;
  explanation: string;
  suggestedPriceINR: number;
  netGainPerUnitINR: number;
}

export interface MentorFix {
  id: string;
  title: string;
  action: string;
  patchedFields: Partial<VentureInput>;
  projectedMarginGainINR: number;
  projectedSurvivalGainPct: number;
}

export interface ReadinessBreakdown {
  totalScore: number;
  marginScore: number;
  resilienceScore: number;
  runwayScore: number;
  validationScore: number;
  grade: "Ready to Spend" | "Fix Fragilities" | "Do Not Spend Yet";
}

export interface SimulationResult {
  naiveMarginPerUnitINR: number;
  trueMarginPerUnitINR: number;
  trueMarginPct: number;
  breakEvenUnits: number | null;
  monthsToBreakEven: number;
  totalHiddenCostPerUnitINR: number;
  breakdown: CostBreakdownItem[];
  fragility: FragilityFactor[];
  monteCarlo: MonteCarloResult;
  priceCliff: PriceCliffWarning;
  mentorFixes: MentorFix[];
  readiness: ReadinessBreakdown;
}

export interface MilestoneItem {
  id: string;
  week: 1 | 2 | 3 | 4;
  title: string;
  proofRequired: string;
  targetCostINR: number;
  completed: boolean;
}

export interface SpendLogEntry {
  id: string;
  day: number;
  category: string;
  amountINR: number;
  type: "spend" | "revenue";
  note: string;
}

export interface DriftStatus {
  status: "safe" | "watch" | "redline";
  totalSpentINR: number;
  totalEarnedINR: number;
  plannedSpendINR: number;
  driftPct: number;
  alertMessage: string;
  nextAction: string;
}

export interface ECellCohortRow {
  id: string;
  ventureName: string;
  domain: string;
  stage: "idea" | "simulated" | "margin_positive" | "first_sale";
  readinessScore: number;
  trueMarginPct: number;
  firstSaleINR: number;
}
