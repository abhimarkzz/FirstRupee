import type {
  CrisisScenarioResult,
  First100RuinResult,
  First100TrajectoryPoint,
  LaunchModelComparison,
  ReversePriceResult,
  VentureInput,
} from "@/types/contracts";
import {
  AMAZON_IN_BENCHMARKS,
  INDIA_RTO_BENCHMARKS,
  RAZORPAY_BENCHMARKS,
} from "../data/benchmarks-2026";
import { evaluateQuickEconomics, runSimulation } from "./simulator";

function finiteNonNeg(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function round2(n: number): number {
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}

function formatInrText(amount: number): string {
  const r = Math.round(amount);
  const abs = Math.abs(r).toLocaleString("en-IN");
  return r < 0 ? `−₹${abs}` : `₹${abs}`;
}

export function runCrisisStressTests(
  input: VentureInput,
  completedMilestones = 0
): CrisisScenarioResult[] {
  const safeCapital = finiteNonNeg(input.startingCapitalINR);

  const scenarios: Array<{
    id: CrisisScenarioResult["id"];
    title: string;
    shockSummary: string;
    shocked: VentureInput;
  }> = [
    {
      id: "vacation_shock",
      title: "Semester Vacation Shock",
      shockSummary: "Order volume drops −75% during campus break/exams",
      shocked: {
        ...input,
        expectedMonthlyUnits: finiteNonNeg(input.expectedMonthlyUnits) * 0.25,
      },
    },
    {
      id: "material_inflation",
      title: "Raw Material Inflation",
      shockSummary: "Supplier COGS spikes +25% on raw materials",
      shocked: {
        ...input,
        rawMaterialCostINR: finiteNonNeg(input.rawMaterialCostINR) * 1.25,
      },
    },
    {
      id: "marketing_surge",
      title: "Marketing Surge (2× CAC)",
      shockSummary: "Paid acquisition spend doubles (2× CAC) for the same volume",
      shocked: {
        ...input,
        marketingSpendMonthlyINR:
          finiteNonNeg(input.marketingSpendMonthlyINR) * 2,
      },
    },
  ];

  return scenarios.map((sc) => {
    const sim = runSimulation(sc.shocked, completedMilestones);
    const econ = evaluateQuickEconomics(sc.shocked);
    const monthlyProfitINR = round2(econ.monthlyNetProfitINR);
    const survivalScore = Math.round(
      clamp(sim.monteCarlo.profitProbabilityPct, 0, 100)
    );

    let cashRunwayMonths: number | null = null;
    if (monthlyProfitINR < 0) {
      const loss = Math.abs(monthlyProfitINR);
      cashRunwayMonths =
        safeCapital > 0 && loss > 0 ? round2(safeCapital / loss) : 0;
    }

    let warning = `Survives shock at ${formatInrText(monthlyProfitINR)}/mo net profit.`;
    if (monthlyProfitINR < 0) {
      const runwayNote =
        cashRunwayMonths !== null && cashRunwayMonths > 0
          ? `${cashRunwayMonths.toFixed(1)} mo runway before ₹0 cash.`
          : "Immediate cash shortfall at ₹0 capital.";
      warning = `Loses ${formatInrText(monthlyProfitINR)}/mo (${runwayNote})`;
    }

    return {
      id: sc.id,
      title: sc.title,
      shockSummary: sc.shockSummary,
      survivalScore,
      monthlyProfitINR,
      cashRunwayMonths,
      warning,
    };
  });
}

// Seeded Mulberry32 PRNG (independent of startingCapitalINR for strict monotonicity)
function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashEconomicsSeed(input: VentureInput): number {
  let h = 2166136261;
  const nums = [
    finiteNonNeg(input.sellingPriceINR),
    finiteNonNeg(input.rawMaterialCostINR),
    finiteNonNeg(input.packagingCostINR),
    finiteNonNeg(input.monthlyFixedCostINR),
    finiteNonNeg(input.marketingSpendMonthlyINR),
    finiteNonNeg(input.expectedMonthlyUnits),
    clamp(input.codSharePct, 0, 100),
    clamp(input.returnRtoPct, 0, 85),
    clamp(input.wastagePct, 0, 95),
  ];
  for (let i = 0; i < nums.length; i++) {
    h ^= Math.round(nums[i] * 100);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function runFirst100OrdersRuin(
  input: VentureInput
): First100RuinResult {
  const trials = 1000 as const;
  const startingCapital = finiteNonNeg(input.startingCapitalINR);
  const price = finiteNonNeg(input.sellingPriceINR);
  const rawMaterial = finiteNonNeg(input.rawMaterialCostINR);
  const packaging = finiteNonNeg(input.packagingCostINR);
  const wastagePct = clamp(input.wastagePct, 0, 95);
  const codShare = clamp(input.codSharePct, 0, 100) / 100;
  const prepaidShare = 1 - codShare;
  const codRto = clamp(input.returnRtoPct, 0, 85) / 100;

  const isDigitalOrOffline =
    input.model === "campus_saas" || input.channel === "campus_offline";
  const effectiveRto = isDigitalOrOffline
    ? 0
    : clamp(
        codShare * codRto +
          prepaidShare * Math.min(codRto, INDIA_RTO_BENCHMARKS.prepaidRtoPct / 100),
        0,
        0.85
      );

  const outboundShipping =
    input.channel === "amazon_in" ||
    isDigitalOrOffline ||
    input.model === "cloud_kitchen"
      ? 0
      : INDIA_RTO_BENCHMARKS.forwardShippingINR;

  let feePerDelivered = 0;
  if (input.channel === "d2c_website") {
    feePerDelivered =
      price * prepaidShare * RAZORPAY_BENCHMARKS.pgEffectiveFeeRate;
  } else if (input.channel === "amazon_in" && price > 0) {
    const refRate =
      price <= AMAZON_IN_BENCHMARKS.priceCliffThresholdINR
        ? AMAZON_IN_BENCHMARKS.referralRateAtOrBelowThreshold
        : AMAZON_IN_BENCHMARKS.referralRateAboveThreshold;
    const baseFee =
      price * refRate +
      AMAZON_IN_BENCHMARKS.closingFeeINR +
      AMAZON_IN_BENCHMARKS.weightHandlingFeeINR;
    const feeWithGst = baseFee * (1 + AMAZON_IN_BENCHMARKS.gstOnFeesRate);
    const lockup =
      price * (AMAZON_IN_BENCHMARKS.tcsRate + AMAZON_IN_BENCHMARKS.tdsRate);
    feePerDelivered = feeWithGst + lockup;
  }

  const wastagePerOrder = (wastagePct / 100) * (rawMaterial + packaging);
  const upfrontOutflow =
    rawMaterial + packaging + outboundShipping + wastagePerOrder;
  const netDeliveredPayout = price - feePerDelivered;

  const rtoLoadedLoss =
    effectiveRto > 0
      ? INDIA_RTO_BENCHMARKS.forwardShippingINR +
        INDIA_RTO_BENCHMARKS.reverseShippingINR +
        INDIA_RTO_BENCHMARKS.rtoPackagingINR +
        INDIA_RTO_BENCHMARKS.rtoHandlingINR +
        INDIA_RTO_BENCHMARKS.damagedCogsRate * rawMaterial
      : 0;

  const expectedUnits = finiteNonNeg(input.expectedMonthlyUnits);
  const burnDenominator = expectedUnits > 0 ? expectedUnits : 100;
  const burnPerOrder =
    (finiteNonNeg(input.marketingSpendMonthlyINR) +
      finiteNonNeg(input.monthlyFixedCostINR)) /
    burnDenominator;

  const rng = createSeededRng(hashEconomicsSeed(input));
  const checkpoints = 11; // Orders 0, 10, 20, ..., 100
  const checkpointCash: Float64Array[] = Array.from(
    { length: checkpoints },
    () => new Float64Array(trials)
  );
  const lowestCashes = new Float64Array(trials);
  const windowCounts = new Int32Array(10); // 10-order buckets: 1-10 .. 91-100
  let ruinedCount = 0;

  for (let t = 0; t < trials; t++) {
    let cash = startingCapital;
    let lowest = cash;
    let ruined = cash <= 0;
    let ruinBucket = ruined ? 0 : -1;

    checkpointCash[0][t] = cash;

    for (let order = 1; order <= 100; order++) {
      // Mid-order upfront working capital dip (COGS + packaging + outbound + burn)
      const midCash = cash - upfrontOutflow - burnPerOrder;
      if (midCash < lowest) lowest = midCash;
      if (!ruined && midCash <= 0) {
        ruined = true;
        ruinBucket = Math.min(9, Math.floor((order - 1) / 10));
      }

      const isRto = effectiveRto > 0 && rng() < effectiveRto;
      if (isRto) {
        // Recover undamaged inventory into next cycle; absorb RTO logistics + damaged COGS + burn
        cash = cash - burnPerOrder - rtoLoadedLoss;
      } else {
        cash = midCash + netDeliveredPayout;
      }

      if (cash < lowest) lowest = cash;
      if (!ruined && cash <= 0) {
        ruined = true;
        ruinBucket = Math.min(9, Math.floor((order - 1) / 10));
      }

      if (order % 10 === 0) {
        checkpointCash[order / 10][t] = cash;
      }
    }

    lowestCashes[t] = lowest;
    if (ruined) {
      ruinedCount++;
      if (ruinBucket >= 0) windowCounts[ruinBucket]++;
    }
  }

  lowestCashes.sort();
  const medianLowestCashINR = Math.round(lowestCashes[Math.floor(trials * 0.5)]);
  const ruinProbabilityPct = round2((ruinedCount / trials) * 100);
  const survivalThrough100Pct = round2(100 - ruinProbabilityPct);

  let dangerOrderWindow = "Low risk across Orders 1–100";
  if (ruinedCount > 0) {
    let peakIdx = 0;
    for (let b = 1; b < 10; b++) {
      if (windowCounts[b] > windowCounts[peakIdx]) peakIdx = b;
    }
    const startOrd = peakIdx * 10 + 1;
    const endOrd = (peakIdx + 1) * 10;
    dangerOrderWindow = `Orders ${startOrd}–${endOrd}`;
  }

  const trajectory: First100TrajectoryPoint[] = [];
  for (let c = 0; c < checkpoints; c++) {
    const arr = checkpointCash[c];
    arr.sort();
    trajectory.push({
      order: c * 10,
      p10INR: Math.round(arr[Math.floor(trials * 0.1)]),
      p50INR: Math.round(arr[Math.floor(trials * 0.5)]),
      p90INR: Math.round(arr[Math.floor(trials * 0.9)]),
    });
  }

  return {
    trials,
    ruinProbabilityPct,
    survivalThrough100Pct,
    medianLowestCashINR,
    dangerOrderWindow,
    trajectory,
  };
}

function binarySearchPriceRange(
  input: VentureInput,
  low: number,
  high: number,
  targetMarginPct: number
): number | null {
  let lo = low;
  let hi = high;
  let best: number | null = null;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const res = evaluateQuickEconomics({ ...input, sellingPriceINR: mid });
    if (res.trueMarginPct >= targetMarginPct) {
      best = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return best;
}

export function solveMinimumViablePrice(
  input: VentureInput,
  targetMarginPct: number
): ReversePriceResult {
  const safeTarget = clamp(targetMarginPct, 0, 75);
  const maxPrice = 50000;

  if (input.channel !== "amazon_in") {
    const minPrice = binarySearchPriceRange(input, 50, maxPrice, safeTarget);
    if (minPrice === null) {
      const cap = evaluateQuickEconomics({ ...input, sellingPriceINR: maxPrice });
      return {
        targetMarginPct: round2(safeTarget),
        minViablePriceINR: null,
        achievable: false,
        deadZoneNote: null,
        resultingMarginPct: round2(cap.trueMarginPct),
        breakEvenUnits: null,
      };
    }
    const solved = evaluateQuickEconomics({ ...input, sellingPriceINR: minPrice });
    return {
      targetMarginPct: round2(safeTarget),
      minViablePriceINR: minPrice,
      achievable: true,
      deadZoneNote: null,
      resultingMarginPct: round2(solved.trueMarginPct),
      breakEvenUnits: solved.breakEvenUnits,
    };
  }

  // Amazon.in has a non-monotonic fee discontinuity at ₹1,000 (0% referral <= ₹1,000, 8% > ₹1,000).
  const lowCandidate = binarySearchPriceRange(
    input,
    50,
    AMAZON_IN_BENCHMARKS.priceCliffThresholdINR,
    safeTarget
  );
  const highCandidate = binarySearchPriceRange(
    input,
    AMAZON_IN_BENCHMARKS.priceCliffThresholdINR + 1,
    maxPrice,
    safeTarget
  );

  const chosen = lowCandidate ?? highCandidate;

  // Scan the ₹999 vs ₹1,001–₹1,250 cliff dead zone
  const margin999 = evaluateQuickEconomics({
    ...input,
    sellingPriceINR: 999,
  }).trueMarginPct;
  let deadZoneCeiling = 1001;
  let hasDeadZone = false;
  for (let p = 1001; p <= 1250; p += 5) {
    const m = evaluateQuickEconomics({ ...input, sellingPriceINR: p }).trueMarginPct;
    if (m <= margin999) {
      hasDeadZone = true;
      deadZoneCeiling = p;
    } else {
      break;
    }
  }

  let deadZoneNote: string | null = null;
  if (hasDeadZone) {
    deadZoneNote =
      chosen !== null && chosen <= 1000
        ? `Amazon.in cliff dead zone detected: ₹1,001–₹${deadZoneCeiling} yields lower net margin than ₹999 (${round2(margin999)}%) due to the 8% referral fee jump.`
        : `Amazon.in cliff dead zone (₹1,001–₹${deadZoneCeiling}) yields lower margin than ₹999 (${round2(margin999)}%); pricing jumps above ₹${deadZoneCeiling} to clear your ${round2(safeTarget)}% target.`;
  }

  if (chosen === null) {
    const cap = evaluateQuickEconomics({ ...input, sellingPriceINR: maxPrice });
    return {
      targetMarginPct: round2(safeTarget),
      minViablePriceINR: null,
      achievable: false,
      deadZoneNote,
      resultingMarginPct: round2(cap.trueMarginPct),
      breakEvenUnits: null,
    };
  }

  const solved = evaluateQuickEconomics({ ...input, sellingPriceINR: chosen });
  return {
    targetMarginPct: round2(safeTarget),
    minViablePriceINR: chosen,
    achievable: true,
    deadZoneNote,
    resultingMarginPct: round2(solved.trueMarginPct),
    breakEvenUnits: solved.breakEvenUnits,
  };
}

export function comparePreOrderVsBulk(
  input: VentureInput,
  completedMilestones = 0
): LaunchModelComparison {
  const expectedUnits = finiteNonNeg(input.expectedMonthlyUnits);
  const rawMaterial = finiteNonNeg(input.rawMaterialCostINR);
  const packaging = finiteNonNeg(input.packagingCostINR);
  const marketing = finiteNonNeg(input.marketingSpendMonthlyINR);
  const fixed = finiteNonNeg(input.monthlyFixedCostINR);

  const bulkUnits = Math.min(100, Math.max(50, Math.round(expectedUnits)));
  const preOrderUnits = 15;

  const isDigital = input.model === "campus_saas";
  const bulkInventoryCash = isDigital ? 0 : bulkUnits * (rawMaterial + packaging);
  const bulkCashAtRiskINR = Math.round(bulkInventoryCash + marketing + fixed);

  const preOrderSampleUnits = isDigital ? 0 : 3;
  const preOrderMarketing = Math.min(marketing, 5000);
  const preOrderCashAtRiskINR = Math.round(
    preOrderSampleUnits * (rawMaterial + packaging) + preOrderMarketing
  );

  const bulkSim = runSimulation(input, completedMilestones);
  const preOrderInput: VentureInput = {
    ...input,
    channel: isDigital ? input.channel : "direct_upi",
    codSharePct: 0,
    returnRtoPct: isDigital ? 0 : Math.min(clamp(input.returnRtoPct, 0, 85), 3.5),
    marketingSpendMonthlyINR: preOrderMarketing,
    expectedMonthlyUnits: Math.max(preOrderUnits, expectedUnits),
  };
  const preOrderSim = runSimulation(preOrderInput, completedMilestones);

  const bulkMaxLossINR = Math.round(
    Math.max(
      bulkCashAtRiskINR,
      Math.abs(Math.min(0, bulkSim.monteCarlo.p10MonthlyProfitINR))
    )
  );
  const preOrderMaxLossINR = Math.round(
    Math.max(
      preOrderCashAtRiskINR,
      Math.abs(Math.min(0, preOrderSim.monteCarlo.p10MonthlyProfitINR))
    )
  );

  const cashSavedINR = Math.max(0, bulkCashAtRiskINR - preOrderCashAtRiskINR);
  const bulkReadiness = bulkSim.readiness.totalScore;
  const preOrderReadiness = preOrderSim.readiness.totalScore;

  return {
    bulkUnits,
    preOrderUnits,
    bulkCashAtRiskINR,
    preOrderCashAtRiskINR,
    bulkMaxLossINR,
    preOrderMaxLossINR,
    cashSavedINR,
    bulkReadiness,
    preOrderReadiness,
    readinessGain: preOrderReadiness - bulkReadiness,
  };
}
