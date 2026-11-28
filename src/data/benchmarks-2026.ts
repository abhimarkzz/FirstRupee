import type { ECellCohortRow, VentureInput } from "@/types/contracts";

export interface BenchmarkSource {
  id: string;
  label: string;
  source: string;
  url: string;
  secondarySource?: string;
  secondaryUrl?: string;
}

export const BENCHMARK_SOURCES: Record<string, BenchmarkSource> = {
  razorpay: {
    id: "razorpay",
    label: "Razorpay Payment Gateway & UPI QR Pricing",
    source: "Razorpay Pricing 2026",
    url: "https://razorpay.com/pricing/",
  },
  amazon: {
    id: "amazon",
    label: "Amazon.in Referral, Closing, Weight Handling, GST & TCS/TDS",
    source: "Amazon.in / Complylocal Nov 2026",
    url: "https://sell.amazon.in/fees-and-pricing",
    secondarySource: "Complylocal India Seller Fees",
    secondaryUrl: "https://complylocal.com/blog/amazon-seller-fees-india/",
  },
  rto: {
    id: "rto",
    label: "India D2C COD & Prepaid RTO Rates and Loaded RTO Cost",
    source: "ClickPost Nov 2026 / Unicommerce FY26 / GoKwik",
    url: "https://www.clickpost.ai/blog/ecommerce-rto-statistics-india",
    secondarySource: "Unicommerce India D2C Report 2026",
    secondaryUrl: "https://unicommerce.com/india-d2c-report-2026-april/",
  },
  guesss: {
    id: "guesss",
    label: "GUESSS India 2025 Student Entrepreneurship Survey",
    source: "GUESSS India 2025 (PIB Oct 21, 2026)",
    url: "https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2326409&reg=42&lang=1",
  },
};

export const RAZORPAY_BENCHMARKS = {
  pgBaseFeeRate: 0.02,
  gstOnFeeRate: 0.18,
  pgEffectiveFeeRate: 0.0236, // 2% + 18% GST = 2.36%
  directUpiQrMdrRate: 0, // 0% MDR
  source: "Razorpay Pricing 2026",
  url: "https://razorpay.com/pricing/",
} as const;

export const AMAZON_IN_BENCHMARKS = {
  priceCliffThresholdINR: 1000,
  referralRateAtOrBelowThreshold: 0, // 0% <= ₹1,000 (apparel/general)
  referralRateAboveThreshold: 0.08, // 8% > ₹1,000
  closingFeeINR: 30,
  weightHandlingFeeINR: 65,
  gstOnFeesRate: 0.18,
  tcsRate: 0.005, // 0.5% TCS cash lockup
  tdsRate: 0.001, // 0.1% TDS cash lockup
  source: "Amazon.in / Complylocal Nov 2026",
  url: "https://sell.amazon.in/fees-and-pricing",
  secondaryUrl: "https://complylocal.com/blog/amazon-seller-fees-india/",
} as const;

export const INDIA_RTO_BENCHMARKS = {
  codRtoDefaultPct: 24,
  codRtoApparelPct: 28,
  prepaidRtoPct: 3.5,
  forwardShippingINR: 70,
  reverseShippingINR: 70,
  rtoPackagingINR: 20,
  rtoHandlingINR: 15,
  damagedCogsRate: 0.1, // 10% damaged COGS per RTO event
  source: "ClickPost Nov 2026 / Unicommerce FY26 / GoKwik",
  url: "https://www.clickpost.ai/blog/ecommerce-rto-statistics-india",
  secondaryUrl: "https://unicommerce.com/india-d2c-report-2026-april/",
} as const;

export const GUESSS_INDIA_2025_STATS = {
  sampleSize: 25783,
  startedVenturePct: 22,
  firstSaleIndiaPct: 10,
  firstSaleGlobalPct: 23,
  noFounderNetworkPct: 50,
  source: "GUESSS India 2025, n=25,783 (PIB Oct 21, 2026)",
  url: "https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2326409&reg=42&lang=1",
} as const;

export interface VenturePreset {
  id: string;
  label: string;
  tagline: string;
  input: VentureInput;
}

export const VENTURE_PRESETS: VenturePreset[] = [
  {
    id: "campus_apparel_d2c",
    label: "Campus Apparel D2C",
    tagline: "₹1,050 oversized tees on Amazon.in with 70% COD (triggers RTO shock & ₹1,000 cliff)",
    input: {
      name: "Campus Threads Oversized Tees",
      model: "d2c_apparel",
      channel: "amazon_in",
      sellingPriceINR: 1050,
      rawMaterialCostINR: 380,
      packagingCostINR: 30,
      monthlyFixedCostINR: 6000,
      marketingSpendMonthlyINR: 18000,
      expectedMonthlyUnits: 120,
      codSharePct: 70,
      returnRtoPct: 28,
      wastagePct: 4,
      founderHoursMonthly: 80,
      founderHourlyRateINR: 150,
      gstRegistered: false,
      startingCapitalINR: 25000,
    },
  },
  {
    id: "hostel_cloud_kitchen",
    label: "Hostel Cloud Kitchen",
    tagline: "Late-night hostel bowls & Maggi via direct UPI QR with perishable spoilage risk",
    input: {
      name: "Midnight Bowls Hostel Kitchen",
      model: "cloud_kitchen",
      channel: "direct_upi",
      sellingPriceINR: 149,
      rawMaterialCostINR: 52,
      packagingCostINR: 14,
      monthlyFixedCostINR: 8500,
      marketingSpendMonthlyINR: 2500,
      expectedMonthlyUnits: 320,
      codSharePct: 20,
      returnRtoPct: 5,
      wastagePct: 9,
      founderHoursMonthly: 90,
      founderHourlyRateINR: 120,
      gstRegistered: false,
      startingCapitalINR: 15000,
    },
  },
  {
    id: "college_notes_saas",
    label: "College Notes Micro-SaaS",
    tagline: "₹299/sem AI PYQ & notes subscription via Razorpay PG with zero physical RTO",
    input: {
      name: "SemPrep AI Notes Vault",
      model: "campus_saas",
      channel: "d2c_website",
      sellingPriceINR: 299,
      rawMaterialCostINR: 18,
      packagingCostINR: 0,
      monthlyFixedCostINR: 2200,
      marketingSpendMonthlyINR: 4000,
      expectedMonthlyUnits: 180,
      codSharePct: 0,
      returnRtoPct: 0,
      wastagePct: 0,
      founderHoursMonthly: 60,
      founderHourlyRateINR: 200,
      gstRegistered: false,
      startingCapitalINR: 10000,
    },
  },
  {
    id: "instagram_thrift_store",
    label: "Instagram Thrift Store",
    tagline: "₹699 curated vintage drops via Instagram DM with 45% COD & reel ad burn",
    input: {
      name: "Campus Archive Thrift",
      model: "social_thrift",
      channel: "instagram_dm",
      sellingPriceINR: 699,
      rawMaterialCostINR: 220,
      packagingCostINR: 25,
      monthlyFixedCostINR: 2000,
      marketingSpendMonthlyINR: 6500,
      expectedMonthlyUnits: 75,
      codSharePct: 45,
      returnRtoPct: 24,
      wastagePct: 6,
      founderHoursMonthly: 70,
      founderHourlyRateINR: 150,
      gstRegistered: false,
      startingCapitalINR: 18000,
    },
  },
];

export const SYNTHETIC_COHORT_DISCLAIMER =
  "Synthetic sample E-Cell cohort (12 fictional student teams calibrated to GUESSS India 2025 baseline rates: 22% started, 10% first sale).";

export const SYNTHETIC_ECELL_COHORT: ECellCohortRow[] = [
  {
    id: "syn-01",
    ventureName: "Campus Threads (Synthetic)",
    domain: "D2C Apparel",
    stage: "simulated",
    readinessScore: 34,
    trueMarginPct: -1.8,
    firstSaleINR: 0,
  },
  {
    id: "syn-02",
    ventureName: "Midnight Bowls (Synthetic)",
    domain: "Hostel Cloud Kitchen",
    stage: "first_sale",
    readinessScore: 74,
    trueMarginPct: 16.4,
    firstSaleINR: 149,
  },
  {
    id: "syn-03",
    ventureName: "SemPrep AI Vault (Synthetic)",
    domain: "Campus Micro-SaaS",
    stage: "first_sale",
    readinessScore: 82,
    trueMarginPct: 58.2,
    firstSaleINR: 299,
  },
  {
    id: "syn-04",
    ventureName: "Campus Archive Thrift (Synthetic)",
    domain: "Social Thrift",
    stage: "margin_positive",
    readinessScore: 61,
    trueMarginPct: 11.5,
    firstSaleINR: 0,
  },
  {
    id: "syn-05",
    ventureName: "ChaiCycle Express (Synthetic)",
    domain: "Campus Beverage Cart",
    stage: "first_sale",
    readinessScore: 71,
    trueMarginPct: 19.8,
    firstSaleINR: 40,
  },
  {
    id: "syn-06",
    ventureName: "HostelPrint 24x7 (Synthetic)",
    domain: "Campus Services",
    stage: "margin_positive",
    readinessScore: 66,
    trueMarginPct: 14.2,
    firstSaleINR: 0,
  },
  {
    id: "syn-07",
    ventureName: "KalaKriti Tote Lab (Synthetic)",
    domain: "D2C Accessories",
    stage: "simulated",
    readinessScore: 43,
    trueMarginPct: 3.1,
    firstSaleINR: 0,
  },
  {
    id: "syn-08",
    ventureName: "SkillSwap Hostel (Synthetic)",
    domain: "EdTech Micro-Cohort",
    stage: "idea",
    readinessScore: 28,
    trueMarginPct: -6.5,
    firstSaleINR: 0,
  },
  {
    id: "syn-09",
    ventureName: "DesiProtein Laddoo (Synthetic)",
    domain: "D2C Nutrition",
    stage: "simulated",
    readinessScore: 49,
    trueMarginPct: 5.7,
    firstSaleINR: 0,
  },
  {
    id: "syn-10",
    ventureName: "RoomieSplit UPI (Synthetic)",
    domain: "Fintech Utility",
    stage: "idea",
    readinessScore: 31,
    trueMarginPct: 0,
    firstSaleINR: 0,
  },
  {
    id: "syn-11",
    ventureName: "SneakerClean Campus (Synthetic)",
    domain: "Hyperlocal Care",
    stage: "first_sale",
    readinessScore: 78,
    trueMarginPct: 24.6,
    firstSaleINR: 249,
  },
  {
    id: "syn-12",
    ventureName: "FestMerch Drop (Synthetic)",
    domain: "Event Apparel",
    stage: "margin_positive",
    readinessScore: 58,
    trueMarginPct: 9.4,
    firstSaleINR: 0,
  },
];
