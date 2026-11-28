export type BusinessModelType =
  | "d2c_apparel"
  | "food_kitchen"
  | "homemade_artisan"
  | "thrift_resale"
  | "micro_saas"
  | "digital_products"
  | "freelance_agency"
  | "campus_service"
  | "event_merch"
  | "fmcg_snacks"
  | "rental_sharing"
  | "custom_other";

export type SalesChannel =
  | "amazon_in"
  | "flipkart"
  | "meesho"
  | "ondc"
  | "quick_commerce"
  | "d2c_website"
  | "instagram_dm"
  | "whatsapp_business"
  | "food_aggregator"
  | "creator_platform"
  | "direct_upi"
  | "campus_offline"
  | "b2b_institutional";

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
  ideaDescription?: string;
  customTradeMarginPct?: number;
  customFirstSteps?: string[];
}

export interface AnalyzeIdeaResponse {
  mode: "gemini_live" | "offline_verified";
  ventureName: string;
  businessModel: BusinessModelType;
  salesChannel: SalesChannel;
  sellingPriceINR: number;
  rawMaterialCostINR: number;
  packagingCostINR: number;
  expectedMonthlyUnits: number;
  startingCapitalINR: number;
  codSharePct: number;
  marketingSpendMonthlyINR: number;
  founderHoursMonthly: number;
  tailoredRisks: [string, string, string];
  customFirstSteps: [string, string, string, string];
  reasoning: string;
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
  cashLockupPerUnitINR: number;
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

export interface CrisisScenarioResult {
  id: "vacation_shock" | "material_inflation" | "marketing_surge";
  title: string;
  shockSummary: string;
  survivalScore: number;
  monthlyProfitINR: number;
  cashRunwayMonths: number | null;
  warning: string;
}

export interface First100TrajectoryPoint {
  order: number;
  p10INR: number;
  p50INR: number;
  p90INR: number;
}

export interface First100RuinResult {
  trials: 1000;
  ruinProbabilityPct: number;
  survivalThrough100Pct: number;
  medianLowestCashINR: number;
  dangerOrderWindow: string;
  trajectory: First100TrajectoryPoint[];
}

export interface ReversePriceResult {
  targetMarginPct: number;
  minViablePriceINR: number | null;
  achievable: boolean;
  deadZoneNote: string | null;
  resultingMarginPct: number;
  breakEvenUnits: number | null;
}

export interface LaunchModelComparison {
  bulkUnits: number;
  preOrderUnits: number;
  bulkCashAtRiskINR: number;
  preOrderCashAtRiskINR: number;
  bulkMaxLossINR: number;
  preOrderMaxLossINR: number;
  cashSavedINR: number;
  bulkReadiness: number;
  preOrderReadiness: number;
  readinessGain: number;
}

export type BuyerPersonaId =
  | "hostel_peer"
  | "working_parent"
  | "instagram_bargainer";

export interface NegotiationOffer {
  offeredPriceINR: number;
  freeShipping: boolean;
  allowCod: boolean;
}

export interface NegotiationTurn {
  role: "buyer" | "founder";
  text: string;
  offerSnapshot?: NegotiationOffer;
  marginAfterOfferINR?: number;
}

export interface NegotiationScorecard {
  completed: boolean;
  priceHeldScore: number;
  marginProtected: boolean;
  finalTrueMarginINR: number;
  topObjection: string;
  coachingTip: string;
}

export interface MentorHistoryTurn {
  role: "user" | "assistant";
  text: string;
}

export interface MentorWorkspaceContext {
  completedMilestones: number;
  totalMilestones: number;
  spentINR: number;
  earnedINR: number;
  spendDriftPct: number;
  ruinProbPct?: number;
  minViablePriceINR?: number;
  savedVentureNames?: string[];
}

export interface MentorVerifiedProfile {
  fullName: string | null;
  role: "student" | "organizer" | null;
  founderStage: "have_startup" | "building_idea" | "exploring" | null;
  orgName: string | null;
}

export type MentorTabTarget = "simulator" | "risk" | "buyer" | "route" | "cohort";

export interface MentorProposedAction {
  label: string;
  type: "update_inputs" | "switch_tab" | "apply_preorder";
  patch?: Partial<VentureInput>;
  targetTab?: MentorTabTarget;
}

