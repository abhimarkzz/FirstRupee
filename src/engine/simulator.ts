import type {
  CostBreakdownItem,
  FragilityFactor,
  MentorFix,
  MonteCarloHistogramBucket,
  MonteCarloResult,
  PriceCliffWarning,
  ReadinessBreakdown,
  SimulationResult,
  VentureInput,
} from "@/types/contracts";
import {
  AMAZON_IN_BENCHMARKS,
  INDIA_RTO_BENCHMARKS,
  RAZORPAY_BENCHMARKS,
} from "../data/benchmarks-2026";

function finiteNonNeg(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

interface SanitizedInput extends VentureInput {
  codSharePct: number;
  returnRtoPct: number;
  wastagePct: number;
}

function sanitizeInput(input: VentureInput): SanitizedInput {
  return {
    ...input,
    sellingPriceINR: finiteNonNeg(input.sellingPriceINR),
    rawMaterialCostINR: finiteNonNeg(input.rawMaterialCostINR),
    packagingCostINR: finiteNonNeg(input.packagingCostINR),
    monthlyFixedCostINR: finiteNonNeg(input.monthlyFixedCostINR),
    marketingSpendMonthlyINR: finiteNonNeg(input.marketingSpendMonthlyINR),
    expectedMonthlyUnits: finiteNonNeg(input.expectedMonthlyUnits),
    codSharePct: clamp(input.codSharePct, 0, 100),
    returnRtoPct: clamp(input.returnRtoPct, 0, 85),
    wastagePct: clamp(input.wastagePct, 0, 95),
    founderHoursMonthly: finiteNonNeg(input.founderHoursMonthly),
    founderHourlyRateINR: finiteNonNeg(input.founderHourlyRateINR),
    startingCapitalINR: finiteNonNeg(input.startingCapitalINR),
  };
}

function isPhysicalShippingModel(input: SanitizedInput): boolean {
  if (input.model === "campus_saas") return false;
  if (input.channel === "campus_offline") return false;
  return true;
}

function computeAmazonFeesPerUnit(priceINR: number): {
  referralFee: number;
  closingFee: number;
  weightHandling: number;
  gstOnFees: number;
  totalFeeWithGst: number;
  tcsTdsLockup: number;
} {
  if (priceINR <= 0) {
    return {
      referralFee: 0,
      closingFee: 0,
      weightHandling: 0,
      gstOnFees: 0,
      totalFeeWithGst: 0,
      tcsTdsLockup: 0,
    };
  }
  const referralRate =
    priceINR <= AMAZON_IN_BENCHMARKS.priceCliffThresholdINR
      ? AMAZON_IN_BENCHMARKS.referralRateAtOrBelowThreshold
      : AMAZON_IN_BENCHMARKS.referralRateAboveThreshold;
  const referralFee = priceINR * referralRate;
  const closingFee = AMAZON_IN_BENCHMARKS.closingFeeINR;
  const weightHandling = AMAZON_IN_BENCHMARKS.weightHandlingFeeINR;
  const baseFees = referralFee + closingFee + weightHandling;
  const gstOnFees = baseFees * AMAZON_IN_BENCHMARKS.gstOnFeesRate;
  const totalFeeWithGst = baseFees + gstOnFees;
  const tcsTdsLockup =
    priceINR * (AMAZON_IN_BENCHMARKS.tcsRate + AMAZON_IN_BENCHMARKS.tdsRate);
  return {
    referralFee,
    closingFee,
    weightHandling,
    gstOnFees,
    totalFeeWithGst,
    tcsTdsLockup,
  };
}

function computeEffectiveRtoRate(input: SanitizedInput): number {
  if (input.model === "campus_saas" || input.channel === "campus_offline") {
    return 0;
  }
  const codShare = input.codSharePct / 100;
  const codRto = input.returnRtoPct / 100;
  const prepaidRto = Math.min(codRto, INDIA_RTO_BENCHMARKS.prepaidRtoPct / 100);
  return clamp(codShare * codRto + (1 - codShare) * prepaidRto, 0, 0.85);
}

interface UnitEconomicsSnapshot {
  naiveMarginPerUnitINR: number;
  trueMarginPerUnitINR: number;
  trueMarginPct: number;
  totalHiddenCostPerUnitINR: number;
  breakEvenUnits: number | null;
  monthsToBreakEven: number;
  deliveredUnits: number;
  effectiveRtoRate: number;
  monthlyNetProfitINR: number;
  breakdown: CostBreakdownItem[];
}

function computeUnitEconomics(input: SanitizedInput): UnitEconomicsSnapshot {
  const price = input.sellingPriceINR;
  const pct = (cost: number): number =>
    price > 0 ? round2((cost / price) * 100) : 0;

  const effectiveRtoRate = computeEffectiveRtoRate(input);
  const orderedUnits = input.expectedMonthlyUnits;
  const deliveredUnits = orderedUnits * (1 - effectiveRtoRate);
  const allocationDenominator = deliveredUnits > 0 ? deliveredUnits : 1;

  // Obvious costs
  const rawMaterial = input.rawMaterialCostINR;
  const packaging = input.packagingCostINR;
  const outboundShipping =
    input.channel === "amazon_in" || !isPhysicalShippingModel(input)
      ? 0
      : input.model === "cloud_kitchen"
        ? 0
        : INDIA_RTO_BENCHMARKS.forwardShippingINR;

  // Quiet costs
  const codShare = input.codSharePct / 100;
  const prepaidShare = 1 - codShare;

  let pgFee = 0;
  let pgNote: string = RAZORPAY_BENCHMARKS.source;
  if (input.channel === "d2c_website") {
    pgFee = price * prepaidShare * RAZORPAY_BENCHMARKS.pgEffectiveFeeRate;
    pgNote = `${RAZORPAY_BENCHMARKS.source} (2.36% PG on ${(prepaidShare * 100).toFixed(0)}% prepaid)`;
  } else if (input.channel === "direct_upi" || input.channel === "campus_offline") {
    pgFee = 0;
    pgNote = `${RAZORPAY_BENCHMARKS.source} (0% MDR direct UPI QR)`;
  } else if (input.channel === "instagram_dm") {
    pgFee = 0;
    pgNote = `${RAZORPAY_BENCHMARKS.source} (0% MDR UPI QR on DM orders)`;
  } else {
    pgFee = 0;
    pgNote = "Included in Amazon.in closing fee";
  }

  let marketplaceFee = 0;
  let tcsTdsLockup = 0;
  if (input.channel === "amazon_in" && price > 0) {
    const amz = computeAmazonFeesPerUnit(price);
    marketplaceFee = amz.totalFeeWithGst;
    tcsTdsLockup = amz.tcsTdsLockup;
  }

  const rtoLoadedPerEvent =
    effectiveRtoRate > 0
      ? INDIA_RTO_BENCHMARKS.forwardShippingINR +
        INDIA_RTO_BENCHMARKS.reverseShippingINR +
        INDIA_RTO_BENCHMARKS.rtoPackagingINR +
        INDIA_RTO_BENCHMARKS.rtoHandlingINR +
        INDIA_RTO_BENCHMARKS.damagedCogsRate * rawMaterial
      : 0;

  const rtoLossPerDeliveredUnit =
    effectiveRtoRate > 0
      ? (effectiveRtoRate / (1 - effectiveRtoRate)) * rtoLoadedPerEvent
      : 0;

  const wastageCost = (input.wastagePct / 100) * (rawMaterial + packaging);

  const cacPerUnit =
    orderedUnits > 0 ? input.marketingSpendMonthlyINR / allocationDenominator : 0;
  const fixedPerUnit =
    orderedUnits > 0 ? input.monthlyFixedCostINR / allocationDenominator : 0;
  const founderMonthlyCost =
    input.founderHoursMonthly * input.founderHourlyRateINR;
  const founderCostPerUnit =
    orderedUnits > 0 ? founderMonthlyCost / allocationDenominator : 0;

  const breakdown: CostBreakdownItem[] = [
    {
      key: "raw_material",
      label: "Raw Material / COGS",
      category: "obvious",
      perUnitINR: round2(rawMaterial),
      pctOfPrice: pct(rawMaterial),
      sourceNote: "Founder input COGS per unit",
    },
    {
      key: "packaging",
      label: "Packaging",
      category: "obvious",
      perUnitINR: round2(packaging),
      pctOfPrice: pct(packaging),
      sourceNote: "Founder input packaging per unit",
    },
    {
      key: "outbound_shipping",
      label: "Outbound Forward Shipping",
      category: "obvious",
      perUnitINR: round2(outboundShipping),
      pctOfPrice: pct(outboundShipping),
      sourceNote:
        input.channel === "amazon_in"
          ? "Bundled inside Amazon.in weight handling"
          : `${INDIA_RTO_BENCHMARKS.source} (₹70 forward)`,
    },
    {
      key: "pg_fee",
      label: "Payment Gateway + 18% GST",
      category: "quiet",
      perUnitINR: round2(pgFee),
      pctOfPrice: pct(pgFee),
      sourceNote: pgNote,
    },
    {
      key: "marketplace_fee",
      label: "Amazon.in Referral, Closing & Weight + GST",
      category: "quiet",
      perUnitINR: round2(marketplaceFee),
      pctOfPrice: pct(marketplaceFee),
      sourceNote:
        input.channel === "amazon_in"
          ? `${AMAZON_IN_BENCHMARKS.source} (${price <= 1000 ? "0%" : "8%"} referral + ₹30 + ₹65 + 18% GST)`
          : "N/A for non-marketplace channel",
    },
    {
      key: "tcs_tds_lockup",
      label: "Marketplace TCS (0.5%) + TDS (0.1%) Lockup",
      category: "quiet",
      perUnitINR: round2(tcsTdsLockup),
      pctOfPrice: pct(tcsTdsLockup),
      sourceNote:
        input.channel === "amazon_in"
          ? AMAZON_IN_BENCHMARKS.source
          : "N/A for non-marketplace channel",
    },
    {
      key: "rto_loss",
      label: "COD & Prepaid RTO Loaded Loss",
      category: "quiet",
      perUnitINR: round2(rtoLossPerDeliveredUnit),
      pctOfPrice: pct(rtoLossPerDeliveredUnit),
      sourceNote: `${INDIA_RTO_BENCHMARKS.source} (Eff. RTO ${(effectiveRtoRate * 100).toFixed(1)}%)`,
    },
    {
      key: "wastage",
      label: "Wastage & Spoilage",
      category: "quiet",
      perUnitINR: round2(wastageCost),
      pctOfPrice: pct(wastageCost),
      sourceNote: `${input.wastagePct.toFixed(1)}% of COGS + packaging`,
    },
    {
      key: "cac",
      label: "Customer Acquisition Cost (CAC)",
      category: "quiet",
      perUnitINR: round2(cacPerUnit),
      pctOfPrice: pct(cacPerUnit),
      sourceNote: "Monthly marketing spend / delivered units",
    },
    {
      key: "fixed_overhead",
      label: "Monthly Fixed Overhead",
      category: "quiet",
      perUnitINR: round2(fixedPerUnit),
      pctOfPrice: pct(fixedPerUnit),
      sourceNote: "Monthly fixed cost / delivered units",
    },
    {
      key: "founder_opportunity",
      label: "Unpaid Founder Opportunity Cost",
      category: "quiet",
      perUnitINR: round2(founderCostPerUnit),
      pctOfPrice: pct(founderCostPerUnit),
      sourceNote: "Founder monthly hours × hourly rate / delivered units",
    },
  ];

  const obviousCost = rawMaterial + packaging + outboundShipping;
  const hiddenCost =
    pgFee +
    marketplaceFee +
    tcsTdsLockup +
    rtoLossPerDeliveredUnit +
    wastageCost +
    cacPerUnit +
    fixedPerUnit +
    founderCostPerUnit;

  const naiveMargin = price - obviousCost;
  const trueMargin = price - obviousCost - hiddenCost;
  const trueMarginPct = price > 0 ? (trueMargin / price) * 100 : 0;

  // Contribution margin before fixed commitments (fixed + marketing + founder)
  const variableCostPerUnit =
    obviousCost +
    pgFee +
    marketplaceFee +
    tcsTdsLockup +
    rtoLossPerDeliveredUnit +
    wastageCost;
  const unitContribution = price - variableCostPerUnit;
  // Convert contribution to ordered-unit basis (same unit basis as expectedMonthlyUnits)
  const orderedContributionPerUnit =
    (1 - effectiveRtoRate) * unitContribution;
  const monthlyCommitments =
    input.monthlyFixedCostINR +
    input.marketingSpendMonthlyINR +
    founderMonthlyCost;

  let breakEvenUnits: number | null = null;
  let monthsToBreakEven = 0;
  if (orderedContributionPerUnit > 0) {
    if (monthlyCommitments <= 0) {
      breakEvenUnits = 0;
    } else {
      breakEvenUnits = Math.ceil(
        monthlyCommitments / orderedContributionPerUnit
      );
      if (orderedUnits > 0) {
        monthsToBreakEven = round2(breakEvenUnits / orderedUnits);
      }
    }
  }

  const monthlyNetProfitINR =
    deliveredUnits > 0
      ? deliveredUnits * unitContribution - monthlyCommitments
      : -monthlyCommitments;

  return {
    naiveMarginPerUnitINR: round2(naiveMargin),
    trueMarginPerUnitINR: round2(trueMargin),
    trueMarginPct: round2(trueMarginPct),
    totalHiddenCostPerUnitINR: round2(hiddenCost),
    breakEvenUnits,
    monthsToBreakEven,
    deliveredUnits,
    effectiveRtoRate,
    monthlyNetProfitINR: round2(monthlyNetProfitINR),
    breakdown,
  };
}

function detectPriceCliff(input: SanitizedInput): PriceCliffWarning {
  if (input.channel !== "amazon_in" || input.sellingPriceINR <= 1000) {
    return {
      triggered: false,
      title: "No Marketplace Price Cliff",
      explanation:
        input.channel === "amazon_in"
          ? "Selling price is at or below ₹1,000, keeping Amazon.in referral fee at 0%."
          : "Amazon.in ₹1,000 referral cliff does not apply to this sales channel.",
      suggestedPriceINR: input.sellingPriceINR,
      netGainPerUnitINR: 0,
    };
  }

  const currentAmz = computeAmazonFeesPerUnit(input.sellingPriceINR);
  const netAtCurrent =
    input.sellingPriceINR -
    currentAmz.totalFeeWithGst -
    currentAmz.tcsTdsLockup;

  const cliffPrice = AMAZON_IN_BENCHMARKS.priceCliffThresholdINR - 1; // ₹999
  const cliffAmz = computeAmazonFeesPerUnit(cliffPrice);
  const netAt999 =
    cliffPrice - cliffAmz.totalFeeWithGst - cliffAmz.tcsTdsLockup;

  const netGain = netAt999 - netAtCurrent;
  const triggered = netGain > 0;

  if (!triggered) {
    return {
      triggered: false,
      title: "Above ₹1,000 Cliff Zone",
      explanation: `At ₹${input.sellingPriceINR}, higher selling price outweighs the 8% Amazon.in referral fee vs ₹999.`,
      suggestedPriceINR: input.sellingPriceINR,
      netGainPerUnitINR: 0,
    };
  }

  return {
    triggered: true,
    title: "Amazon.in ₹1,000 Referral Fee Cliff Triggered",
    explanation: `Pricing at ₹${input.sellingPriceINR} triggers an 8% referral fee (+18% GST). Dropping to ₹999 qualifies for 0% referral fee and nets ₹${netGain.toFixed(2)} MORE per unit.`,
    suggestedPriceINR: cliffPrice,
    netGainPerUnitINR: round2(netGain),
  };
}

function computeFragility(
  input: SanitizedInput,
  baseTrueMargin: number
): FragilityFactor[] {
  const scenarios: Array<{
    variable: keyof SanitizedInput;
    label: string;
    adverseDelta: number;
    favorableDelta: number;
  }> = [
    {
      variable: "returnRtoPct",
      label: "RTO Return Rate (±25%)",
      adverseDelta: 0.25,
      favorableDelta: -0.25,
    },
    {
      variable: "marketingSpendMonthlyINR",
      label: "Marketing / CAC (±25%)",
      adverseDelta: 0.25,
      favorableDelta: -0.25,
    },
    {
      variable: "sellingPriceINR",
      label: "Selling Price (±25%)",
      adverseDelta: -0.25,
      favorableDelta: 0.25,
    },
    {
      variable: "rawMaterialCostINR",
      label: "Raw Material COGS (±25%)",
      adverseDelta: 0.25,
      favorableDelta: -0.25,
    },
    {
      variable: "wastagePct",
      label: "Wastage & Spoilage (±25%)",
      adverseDelta: 0.25,
      favorableDelta: -0.25,
    },
    {
      variable: "monthlyFixedCostINR",
      label: "Monthly Fixed Costs (±25%)",
      adverseDelta: 0.25,
      favorableDelta: -0.25,
    },
  ];

  const factors: FragilityFactor[] = scenarios.map((s) => {
    const baseVal = input[s.variable] as number;
    const adverseInput = sanitizeInput({
      ...input,
      [s.variable]: baseVal * (1 + s.adverseDelta),
    });
    const favorableInput = sanitizeInput({
      ...input,
      [s.variable]: baseVal * (1 + s.favorableDelta),
    });

    const downside = computeUnitEconomics(adverseInput).trueMarginPerUnitINR;
    const upside = computeUnitEconomics(favorableInput).trueMarginPerUnitINR;
    const swingINR = round2(Math.abs(upside - downside));

    let severity: FragilityFactor["severity"] = "moderate";
    if (
      swingINR >= Math.max(50, input.sellingPriceINR * 0.15) ||
      (downside < 0 && baseTrueMargin >= 0)
    ) {
      severity = "critical";
    } else if (swingINR >= Math.max(20, input.sellingPriceINR * 0.06)) {
      severity = "high";
    }

    return {
      variable: s.variable,
      label: s.label,
      baseProfitPerUnitINR: baseTrueMargin,
      downsideProfitPerUnitINR: downside,
      upsideProfitPerUnitINR: upside,
      swingINR,
      severity,
    };
  });

  factors.sort((a, b) => b.swingINR - a.swingINR);
  return factors;
}

// Deterministic Mulberry32 PRNG
function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashInputSeed(input: SanitizedInput): number {
  let h = 2166136261;
  const nums = [
    input.sellingPriceINR,
    input.rawMaterialCostINR,
    input.packagingCostINR,
    input.monthlyFixedCostINR,
    input.marketingSpendMonthlyINR,
    input.expectedMonthlyUnits,
    input.codSharePct,
    input.returnRtoPct,
    input.wastagePct,
  ];
  for (let i = 0; i < nums.length; i++) {
    h ^= Math.round(nums[i] * 100);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function runMonteCarlo(input: SanitizedInput): MonteCarloResult {
  const trials = 2000;
  const rng = createSeededRng(hashInputSeed(input));
  const profits = new Float64Array(trials);

  const price = input.sellingPriceINR;
  const baseUnits = input.expectedMonthlyUnits;
  const baseCogs = input.rawMaterialCostINR;
  const packaging = input.packagingCostINR;
  const baseMarketing = input.marketingSpendMonthlyINR;
  const fixedCost = input.monthlyFixedCostINR;
  const founderCost = input.founderHoursMonthly * input.founderHourlyRateINR;
  const wastageRate = input.wastagePct / 100;
  const codShare = input.codSharePct / 100;
  const prepaidShare = 1 - codShare;
  const physical = isPhysicalShippingModel(input);
  const outboundShip =
    input.channel === "amazon_in" || !physical || input.model === "cloud_kitchen"
      ? 0
      : INDIA_RTO_BENCHMARKS.forwardShippingINR;

  let pgPerUnit = 0;
  if (input.channel === "d2c_website") {
    pgPerUnit = price * prepaidShare * RAZORPAY_BENCHMARKS.pgEffectiveFeeRate;
  }

  let amazonCostPerUnit = 0;
  if (input.channel === "amazon_in" && price > 0) {
    const amz = computeAmazonFeesPerUnit(price);
    amazonCostPerUnit = amz.totalFeeWithGst + amz.tcsTdsLockup;
  }

  let profitableCount = 0;
  let minProfit = Infinity;
  let maxProfit = -Infinity;

  for (let i = 0; i < trials; i++) {
    // Two pairs of Box-Muller standard normals
    const u1 = Math.max(1e-7, rng());
    const u2 = rng();
    const r1 = Math.sqrt(-2 * Math.log(u1));
    const t1 = 2 * Math.PI * u2;
    const zDemand = r1 * Math.cos(t1);
    const zRto = r1 * Math.sin(t1);

    const u3 = Math.max(1e-7, rng());
    const u4 = rng();
    const r2 = Math.sqrt(-2 * Math.log(u3));
    const t2 = 2 * Math.PI * u4;
    const zCac = r2 * Math.cos(t2);
    const zCogs = r2 * Math.sin(t2);

    const simUnits = Math.max(0, baseUnits * (1 + 0.22 * zDemand));
    const simCogs = Math.max(0, baseCogs * (1 + 0.12 * zCogs));
    const simMarketing = Math.max(0, baseMarketing * (1 + 0.2 * zCac));

    let effRto = 0;
    if (input.model !== "campus_saas" && input.channel !== "campus_offline") {
      const simCodRto = clamp((input.returnRtoPct / 100) * (1 + 0.25 * zRto), 0, 0.85);
      const prepaidRto = Math.min(simCodRto, INDIA_RTO_BENCHMARKS.prepaidRtoPct / 100);
      effRto = clamp(codShare * simCodRto + prepaidShare * prepaidRto, 0, 0.85);
    }

    const delivered = simUnits * (1 - effRto);
    const rtoEvents = simUnits * effRto;
    const rtoLoadedPerEvent =
      effRto > 0
        ? INDIA_RTO_BENCHMARKS.forwardShippingINR +
          INDIA_RTO_BENCHMARKS.reverseShippingINR +
          INDIA_RTO_BENCHMARKS.rtoPackagingINR +
          INDIA_RTO_BENCHMARKS.rtoHandlingINR +
          INDIA_RTO_BENCHMARKS.damagedCogsRate * simCogs
        : 0;

    const wastagePerUnit = wastageRate * (simCogs + packaging);
    const variablePerDelivered =
      simCogs +
      packaging +
      outboundShip +
      pgPerUnit +
      amazonCostPerUnit +
      wastagePerUnit;

    const monthlyProfit =
      delivered * (price - variablePerDelivered) -
      rtoEvents * rtoLoadedPerEvent -
      simMarketing -
      fixedCost -
      founderCost;

    profits[i] = monthlyProfit;
    if (monthlyProfit > 0) profitableCount++;
    if (monthlyProfit < minProfit) minProfit = monthlyProfit;
    if (monthlyProfit > maxProfit) maxProfit = monthlyProfit;
  }

  profits.sort();
  const p10 = profits[Math.floor(trials * 0.1)];
  const p50 = profits[Math.floor(trials * 0.5)];
  const p90 = profits[Math.floor(trials * 0.9)];

  const binCount = 12;
  const span = maxProfit - minProfit;
  const binWidth = span > 0 ? span / binCount : 100;
  const counts = new Int32Array(binCount);

  for (let i = 0; i < trials; i++) {
    let idx = span > 0 ? Math.floor((profits[i] - minProfit) / binWidth) : 0;
    if (idx >= binCount) idx = binCount - 1;
    if (idx < 0) idx = 0;
    counts[idx]++;
  }

  const histogram: MonteCarloHistogramBucket[] = [];
  for (let b = 0; b < binCount; b++) {
    histogram.push({
      bucketINR: Math.round(minProfit + (b + 0.5) * binWidth),
      count: counts[b],
    });
  }

  return {
    trials,
    profitProbabilityPct: round2((profitableCount / trials) * 100),
    p10MonthlyProfitINR: Math.round(p10),
    medianMonthlyProfitINR: Math.round(p50),
    p90MonthlyProfitINR: Math.round(p90),
    histogram,
  };
}

function computeReadiness(
  input: SanitizedInput,
  econ: UnitEconomicsSnapshot,
  mc: MonteCarloResult,
  completedMilestones: number
): ReadinessBreakdown {
  // 1. Margin score (0..30): 0% or below -> 0, 25%+ true margin -> 30
  const marginScore = round2(clamp((econ.trueMarginPct / 25) * 30, 0, 30));

  // 2. Resilience score (0..25): Monte Carlo profit probability
  const resilienceScore = round2(clamp((mc.profitProbabilityPct / 100) * 25, 0, 25));

  // 3. Runway & Break-even score (0..20)
  const monthlyCashOutflow =
    input.monthlyFixedCostINR +
    input.marketingSpendMonthlyINR +
    input.expectedMonthlyUnits * (input.rawMaterialCostINR + input.packagingCostINR);
  const runwayMonths =
    monthlyCashOutflow > 0 ? input.startingCapitalINR / monthlyCashOutflow : 3;
  const runwayComponent = clamp(runwayMonths / 3, 0, 1) * 10;

  let breakEvenComponent = 0;
  if (econ.trueMarginPerUnitINR > 0 && econ.monthsToBreakEven > 0) {
    breakEvenComponent = clamp(1 - (econ.monthsToBreakEven - 1) / 11, 0, 1) * 10;
  } else if (econ.trueMarginPerUnitINR > 0 && econ.breakEvenUnits === 0) {
    breakEvenComponent = 10;
  }
  const runwayScore = round2(runwayComponent + breakEvenComponent);

  // 4. Validation score (0..25): completed milestones out of 8
  const validationScore = round2(clamp(completedMilestones / 8, 0, 1) * 25);

  const totalScore = Math.round(
    clamp(marginScore + resilienceScore + runwayScore + validationScore, 0, 100)
  );

  let grade: ReadinessBreakdown["grade"] = "Do Not Spend Yet";
  if (totalScore >= 70) {
    grade = "Ready to Spend";
  } else if (totalScore >= 45) {
    grade = "Fix Fragilities";
  }

  return {
    totalScore,
    marginScore,
    resilienceScore,
    runwayScore,
    validationScore,
    grade,
  };
}

function generateMentorFixes(
  input: SanitizedInput,
  baseEcon: UnitEconomicsSnapshot,
  baseMc: MonteCarloResult,
  priceCliff: PriceCliffWarning
): MentorFix[] {
  const candidates: Array<{
    id: string;
    title: string;
    action: string;
    patchedFields: Partial<VentureInput>;
  }> = [];

  if (priceCliff.triggered) {
    candidates.push({
      id: "fix-price-cliff",
      title: "Drop Price to ₹999 (Escape Amazon 8% Cliff)",
      action:
        "Lower listing price from ₹" +
        input.sellingPriceINR +
        " to ₹999 to qualify for Amazon.in's 0% referral fee slab.",
      patchedFields: { sellingPriceINR: 999 },
    });
  } else {
    const liftedPrice = Math.max(1, Math.round(input.sellingPriceINR * 1.1));
    candidates.push({
      id: "fix-value-pricing",
      title: "Bundle & Lift Price by 10%",
      action:
        "Add a low-cost value add-on (sticker/care guide) and raise selling price to ₹" +
        liftedPrice +
        " to widen unit margin.",
      patchedFields: { sellingPriceINR: liftedPrice },
    });
  }

  if (input.codSharePct > 0) {
    const newCod = Math.max(0, input.codSharePct - 35);
    candidates.push({
      id: "fix-cod-to-upi",
      title: "Shift 35% COD Orders to Prepaid UPI",
      action:
        "Offer ₹30–₹50 instant UPI discount at checkout and WhatsApp COD confirmation to cut COD share from " +
        input.codSharePct +
        "% to " +
        newCod +
        "%.",
      patchedFields: { codSharePct: newCod },
    });
  } else {
    const reducedWastage = round2(Math.max(0, input.wastagePct * 0.5));
    candidates.push({
      id: "fix-wastage-lean",
      title: "Halve Wastage via Made-to-Order Batches",
      action:
        "Switch to pre-order batching on campus to cut wastage/spoilage from " +
        input.wastagePct +
        "% to " +
        reducedWastage +
        "%.",
      patchedFields: { wastagePct: reducedWastage },
    });
  }

  const halvedMarketing = Math.round(input.marketingSpendMonthlyINR * 0.5);
  candidates.push({
    id: "fix-campus-cac",
    title: "Cut Paid Ads 50% via Campus WhatsApp & Referrals",
    action:
      "Replace paid ads with hostel WhatsApp broadcast lists, club ambassadors, and peer referrals to cut ad spend to ₹" +
      halvedMarketing +
      "/mo.",
    patchedFields: { marketingSpendMonthlyINR: halvedMarketing },
  });

  return candidates.map((c) => {
    const patchedInput = sanitizeInput({ ...input, ...c.patchedFields });
    const patchedEcon = computeUnitEconomics(patchedInput);
    const patchedMc = runMonteCarlo(patchedInput);
    return {
      id: c.id,
      title: c.title,
      action: c.action,
      patchedFields: c.patchedFields,
      projectedMarginGainINR: round2(
        patchedEcon.trueMarginPerUnitINR - baseEcon.trueMarginPerUnitINR
      ),
      projectedSurvivalGainPct: round2(
        patchedMc.profitProbabilityPct - baseMc.profitProbabilityPct
      ),
    };
  });
}

export function evaluateQuickEconomics(input: VentureInput): {
  naiveMarginPerUnitINR: number;
  trueMarginPerUnitINR: number;
  trueMarginPct: number;
  breakEvenUnits: number | null;
  monthsToBreakEven: number;
  totalHiddenCostPerUnitINR: number;
  monthlyNetProfitINR: number;
  effectiveRtoRate: number;
} {
  const clean = sanitizeInput(input);
  const econ = computeUnitEconomics(clean);
  return {
    naiveMarginPerUnitINR: econ.naiveMarginPerUnitINR,
    trueMarginPerUnitINR: econ.trueMarginPerUnitINR,
    trueMarginPct: econ.trueMarginPct,
    breakEvenUnits: econ.breakEvenUnits,
    monthsToBreakEven: econ.monthsToBreakEven,
    totalHiddenCostPerUnitINR: econ.totalHiddenCostPerUnitINR,
    monthlyNetProfitINR: econ.monthlyNetProfitINR,
    effectiveRtoRate: econ.effectiveRtoRate,
  };
}

export function runSimulation(
  input: VentureInput,
  completedMilestones = 0
): SimulationResult {
  const clean = sanitizeInput(input);
  const econ = computeUnitEconomics(clean);
  const priceCliff = detectPriceCliff(clean);
  const fragility = computeFragility(clean, econ.trueMarginPerUnitINR);
  const monteCarlo = runMonteCarlo(clean);
  const mentorFixes = generateMentorFixes(clean, econ, monteCarlo, priceCliff);
  const readiness = computeReadiness(clean, econ, monteCarlo, completedMilestones);

  return {
    naiveMarginPerUnitINR: econ.naiveMarginPerUnitINR,
    trueMarginPerUnitINR: econ.trueMarginPerUnitINR,
    trueMarginPct: econ.trueMarginPct,
    breakEvenUnits: econ.breakEvenUnits,
    monthsToBreakEven: econ.monthsToBreakEven,
    totalHiddenCostPerUnitINR: econ.totalHiddenCostPerUnitINR,
    breakdown: econ.breakdown,
    fragility,
    monteCarlo,
    priceCliff,
    mentorFixes,
    readiness,
  };
}
