import { describe, expect, it } from "vitest";
import type { VentureInput } from "@/types/contracts";
import { VENTURE_PRESETS } from "../src/data/benchmarks-2026";
import { evaluateQuickEconomics } from "../src/engine/simulator";
import {
  comparePreOrderVsBulk,
  runCrisisStressTests,
  runFirst100OrdersRuin,
  solveMinimumViablePrice,
} from "../src/engine/risk-pricing";

describe("FirstRupee Risk & Pricing Engine", () => {
  const campusApparel = VENTURE_PRESETS.find(
    (p) => p.id === "campus_apparel_d2c"
  )!.input;
  const microSaas = VENTURE_PRESETS.find(
    (p) => p.id === "college_notes_saas"
  )!.input;

  it("1. Crisis stress-tests strictly reduce monthly profit vs baseline", () => {
    const baseProfit = evaluateQuickEconomics(campusApparel).monthlyNetProfitINR;
    const crises = runCrisisStressTests(campusApparel);

    expect(crises).toHaveLength(3);
    for (const c of crises) {
      expect(c.monthlyProfitINR).toBeLessThan(baseProfit);
      expect(c.survivalScore).toBeGreaterThanOrEqual(0);
      expect(c.survivalScore).toBeLessThanOrEqual(100);
      expect(c.cashRunwayMonths).not.toBeNull();
    }

    // Profitable SaaS with 25% COGS inflation stays profitable -> null runway
    const saasCrises = runCrisisStressTests(microSaas);
    const saasInflation = saasCrises.find((c) => c.id === "material_inflation");
    expect(saasInflation).toBeDefined();
    expect(saasInflation!.monthlyProfitINR).toBeGreaterThan(0);
    expect(saasInflation!.cashRunwayMonths).toBeNull();
  });

  it("2. First-100-orders ruin probability increases monotonically as startingCapitalINR decreases", () => {
    const capitals = [500, 3000, 10000, 25000, 80000];
    const ruins = capitals.map((cap) =>
      runFirst100OrdersRuin({ ...campusApparel, startingCapitalINR: cap })
    );

    for (let i = 1; i < ruins.length; i++) {
      expect(ruins[i - 1].ruinProbabilityPct).toBeGreaterThanOrEqual(
        ruins[i].ruinProbabilityPct
      );
    }
    expect(ruins[0].ruinProbabilityPct).toBeGreaterThan(ruins[4].ruinProbabilityPct);
    expect(ruins[0].trials).toBe(1000);
    expect(ruins[0].trajectory).toHaveLength(11);
    expect(ruins[0].trajectory[0].order).toBe(0);
    expect(ruins[0].trajectory[10].order).toBe(100);
  });

  it("3. Reverse-pricing optimizer hits target margin within ±1.5% and detects Amazon ₹1,000 dead zone", () => {
    const res15 = solveMinimumViablePrice(campusApparel, 15);
    expect(res15.achievable).toBe(true);
    expect(res15.minViablePriceINR).not.toBeNull();
    expect(Math.abs(res15.resultingMarginPct - 15)).toBeLessThanOrEqual(1.5);
    expect(res15.deadZoneNote).toContain("dead zone");

    // When ₹999 already exceeds target margin (higher-volume apparel), solver picks <= ₹999
    const highVolApparel: VentureInput = {
      ...campusApparel,
      expectedMonthlyUnits: 200,
    };
    const res10 = solveMinimumViablePrice(highVolApparel, 10);
    expect(res10.achievable).toBe(true);
    expect(res10.minViablePriceINR).toBeLessThanOrEqual(1000);
    expect(res10.deadZoneNote).toContain("₹999");
  });

  it("4. Bulk vs Pre-Order comparator saves upfront cash and handles zero-capital/zero-unit edges with <40ms runtime", () => {
    const cmp = comparePreOrderVsBulk(campusApparel);
    expect(cmp.preOrderCashAtRiskINR).toBeLessThan(cmp.bulkCashAtRiskINR);
    expect(cmp.cashSavedINR).toBeGreaterThan(0);
    expect(cmp.preOrderReadiness).toBeGreaterThan(cmp.bulkReadiness);

    const zeroEdge: VentureInput = {
      name: "Zero Edge",
      model: "custom_other",
      channel: "direct_upi",
      sellingPriceINR: 0,
      rawMaterialCostINR: 0,
      packagingCostINR: 0,
      monthlyFixedCostINR: 0,
      marketingSpendMonthlyINR: 0,
      expectedMonthlyUnits: 0,
      codSharePct: 0,
      returnRtoPct: 0,
      wastagePct: 0,
      founderHoursMonthly: 0,
      founderHourlyRateINR: 0,
      gstRegistered: false,
      startingCapitalINR: 0,
    };

    const start = performance.now();
    const c1 = runCrisisStressTests(zeroEdge);
    const c2 = runFirst100OrdersRuin(zeroEdge);
    const c3 = solveMinimumViablePrice(zeroEdge, 15);
    const c4 = comparePreOrderVsBulk(zeroEdge);
    const elapsedMs = performance.now() - start;

    expect(elapsedMs).toBeLessThan(40);

    const assertAllFinite = (val: unknown): void => {
      if (val === null) return;
      if (typeof val === "number") {
        expect(Number.isNaN(val)).toBe(false);
        expect(Number.isFinite(val)).toBe(true);
      } else if (Array.isArray(val)) {
        val.forEach(assertAllFinite);
      } else if (val && typeof val === "object") {
        Object.values(val).forEach(assertAllFinite);
      }
    };

    assertAllFinite({ c1, c2, c3, c4 });

    // Food aggregator preset also runs cleanly through all Risk & Pricing models
    const kitchen = VENTURE_PRESETS.find((p) => p.id === "hostel_cloud_kitchen")!.input;
    const kf1 = runCrisisStressTests(kitchen);
    const kf2 = runFirst100OrdersRuin(kitchen);
    const kf3 = solveMinimumViablePrice(kitchen, 15);
    const kf4 = comparePreOrderVsBulk(kitchen);
    assertAllFinite({ kf1, kf2, kf3, kf4 });
  });
});
