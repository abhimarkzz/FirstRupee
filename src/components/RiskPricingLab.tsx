"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, Boxes, HandCoins, ShieldAlert, TrendingDown } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SimulationResult, VentureInput } from "@/types/contracts";
import {
  comparePreOrderVsBulk,
  runCrisisStressTests,
  runFirst100OrdersRuin,
  solveMinimumViablePrice,
} from "@/engine/risk-pricing";
import { evaluateQuickEconomics, isDigitalOrServiceModel } from "@/engine/simulator";
import { CHART_TOOLTIP_STYLE, count, inr, pct } from "./format";
import { SemiGauge } from "./viz";

interface Props {
  input: VentureInput;
  result: SimulationResult;
  completedMilestones: number;
  onApplyPatch: (patch: Partial<VentureInput>) => void;
}

export function RiskPricingLab({
  input,
  result,
  completedMilestones,
  onApplyPatch,
}: Props) {
  const [targetMarginPct, setTargetMarginPct] = useState(15);
  const [inspectedShock, setInspectedShock] = useState<string | null>(null);

  const crises = useMemo(
    () => runCrisisStressTests(input, completedMilestones),
    [input, completedMilestones]
  );
  const ruin = useMemo(() => runFirst100OrdersRuin(input), [input]);
  const reversePrice = useMemo(
    () => solveMinimumViablePrice(input, targetMarginPct),
    [input, targetMarginPct]
  );
  const comparison = useMemo(
    () => comparePreOrderVsBulk(input, completedMilestones),
    [input, completedMilestones]
  );

  const fillPct = Math.min(100, Math.max(0, ((targetMarginPct - 5) / 35) * 100));
  const baselineMonthlyProfit = useMemo(
    () => Math.round(evaluateQuickEconomics(input).monthlyNetProfitINR),
    [input]
  );

  const ruinTone =
    ruin.ruinProbabilityPct <= 10
      ? "text-safe"
      : ruin.ruinProbabilityPct <= 35
        ? "text-amber"
        : "text-red";

  const preOrderPatch: Partial<VentureInput> = {
    channel: isDigitalOrServiceModel(input.model) ? input.channel : "direct_upi",
    codSharePct: 0,
    marketingSpendMonthlyINR: Math.min(input.marketingSpendMonthlyINR, 5000),
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#f8fafc] sm:text-3xl">Risk &amp; Pricing</h1>

      {/* Section A: Stress-Tests */}
      <section aria-labelledby="crisis-h" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="crisis-h" className="text-lg font-semibold tracking-[-0.025em] text-[#f8fafc]">
              What if business hits a rough patch?
            </h2>
            <p className="m-0 text-xs text-muted">
              Exact rate-card profit if orders drop or costs jump.
            </p>
          </div>
          <span className="text-sm text-muted">
            Real profit <span className="num font-semibold">{inr(result.trueMarginPerUnitINR)}</span>/order · Normal monthly profit{" "}
            <span className="num font-semibold">{inr(baselineMonthlyProfit)}/mo</span>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {crises.map((c) => {
            const scoreTone =
              c.survivalScore >= 65
                ? "text-safe"
                : c.survivalScore >= 35
                  ? "text-amber"
                  : "text-red";
            const gaugeHex =
              c.survivalScore >= 65 ? "#34D399" : c.survivalScore >= 35 ? "#FBBF24" : "#FB7185";
            const profitTone = c.monthlyProfitINR >= 0 ? "text-safe" : "text-red";
            const isOpen = inspectedShock === c.id;

            return (
              <article key={c.id} className="sheet flex min-w-0 flex-col justify-between">
                <div>
                  <div className="flex items-center gap-4 border-b border-rule p-5">
                    <div className="relative shrink-0" aria-hidden="true">
                      <SemiGauge value={c.survivalScore} width={96} stroke={10} color={gaugeHex} />
                      <span
                        className={`num absolute inset-x-0 bottom-0 text-center text-xl font-semibold ${scoreTone}`}
                      >
                        {c.survivalScore}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold leading-tight text-[#f8fafc]">{c.title}</h3>
                      <p className="m-0 mt-0.5 text-xs text-muted">
                        Survival score <span className="num">{c.survivalScore}</span>/100
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3 p-5">
                    <p className="m-0 text-sm text-secondary">{c.shockSummary}</p>
                    <dl className="m-0 grid grid-cols-2 items-end gap-2 border-y border-rule py-3 text-sm">
                      <div>
                        <dt className="text-xs text-muted">Profit / month</dt>
                        <dd className={`num m-0 text-lg font-semibold ${profitTone}`}>
                          {inr(c.monthlyProfitINR)}
                        </dd>
                      </div>
                      <div>
                        <dt className="mb-1 text-xs text-muted">Cash lasts</dt>
                        <dd className="m-0">
                          <span className="meta-pill">
                            {c.cashRunwayMonths === null
                              ? "Stays profitable"
                              : `${c.cashRunwayMonths.toFixed(1)} mo`}
                          </span>
                        </dd>
                      </div>
                    </dl>
                    <p className="m-0 text-xs leading-relaxed text-secondary">{c.warning}</p>
                    {isOpen && (
                      <div className="glass-card-elevated p-3 text-xs text-muted">
                        Change vs. normal month:{" "}
                        <span className="num font-semibold text-ink">
                          {inr(c.monthlyProfitINR - baselineMonthlyProfit)}/mo
                        </span>
                        . Starting cash:{" "}
                        <span className="num font-semibold text-ink">
                          {inr(input.startingCapitalINR)}
                        </span>
                        .
                      </div>
                    )}
                  </div>
                </div>
                <div className="border-t border-rule px-4 py-3">
                  <button
                    type="button"
                    className="btn btn-quiet w-full text-sm"
                    aria-pressed={isOpen}
                    onClick={() => setInspectedShock(isOpen ? null : c.id)}
                  >
                    <TrendingDown size={16} aria-hidden="true" />
                    {isOpen ? "Hide Details" : "See Details"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section B: Can Your Cash Survive 100 Orders? */}
      <section className="sheet min-w-0" aria-labelledby="ruin-h">
        <div className="sheet-head">
          <div>
            <h2 id="ruin-h">Can your cash survive 100 orders?</h2>
            <p className="m-0 text-xs text-muted">
              Probabilistic Range: simulates 1,000 runs from your starting cash.
            </p>
          </div>
          <span className="sheet-note">
            <span className="num">{count(ruin.trials)}</span> runs ·{" "}
            <span className="num">{inr(input.startingCapitalINR)}</span> starting cash
          </span>
        </div>

        <dl className="kpi-grid border-0 border-b border-rule rounded-none" aria-label="Cash survival figures">
          <div className="kpi">
            <dt>Chance cash hits ₹0</dt>
            <dd className={`num text-2xl font-bold ${ruinTone}`}>
              {pct(ruin.ruinProbabilityPct, 1)}
            </dd>
          </div>
          <div className="kpi">
            <dt>Survive all 100 orders</dt>
            <dd className="num text-2xl font-bold text-ink">
              {pct(ruin.survivalThrough100Pct, 1)}
            </dd>
          </div>
          <div className="kpi">
            <dt>Typical lowest cash point</dt>
            <dd className={`num text-2xl font-bold ${ruin.medianLowestCashINR <= 0 ? "text-red" : "text-ink"}`}>
              {inr(ruin.medianLowestCashINR)}
            </dd>
          </div>
          <div className="kpi">
            <dt>Riskiest order stage</dt>
            <dd className="num text-lg font-bold text-ink">{ruin.dangerOrderWindow}</dd>
          </div>
        </dl>

        <figure className="m-0 px-2 pt-3 pb-2">
          <figcaption className="sr-only">
            P10, P50, and P90 cash trajectory across Orders 0 to 100. Ruin probability is{" "}
            {pct(ruin.ruinProbabilityPct, 1)}.
          </figcaption>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 260 }}>
              <AreaChart data={ruin.trajectory} margin={{ top: 14, right: 20, bottom: 4, left: 6 }}>
                <defs>
                  <linearGradient id="ruinLineP50" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#6366F1" />
                  </linearGradient>
                  <linearGradient id="ruinP50" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity={0.3} />
                    <stop offset="55%" stopColor="#6366F1" stopOpacity={0.14} />
                    <stop offset="100%" stopColor="#6366F1" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="ruinP90" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34D399" stopOpacity={0.24} />
                    <stop offset="100%" stopColor="#34D399" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="ruinP10" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FBBF24" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#FBBF24" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255, 255, 255, 0.08)" strokeDasharray="3 4" vertical={false} />
                <XAxis
                  dataKey="order"
                  tick={{ fontSize: 12, fill: "#9CA3AF", fontFamily: "var(--font-num)" }}
                  tickLine={false}
                  axisLine={{ stroke: "rgba(255, 255, 255, 0.1)" }}
                />
                <YAxis
                  width={56}
                  tickFormatter={(v: number) =>
                    Math.abs(v) >= 1000 ? `${inr(v / 1000)}k` : inr(v)
                  }
                  tick={{ fontSize: 12, fill: "#9CA3AF", fontFamily: "var(--font-num)" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  labelFormatter={(o) => `Order #${o}`}
                  formatter={(v, name) => [inr(Number(v)), String(name)]}
                  contentStyle={CHART_TOOLTIP_STYLE}
                />
                <ReferenceLine
                  y={0}
                  stroke="#FB7185"
                  strokeWidth={2}
                  label={{ value: "₹0 Ruin", position: "insideTopLeft", fill: "#FB7185", fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="p90INR"
                  name="P90 (upside)"
                  stroke="#34D399"
                  strokeWidth={1.75}
                  fill="url(#ruinP90)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="p50INR"
                  name="P50 (median)"
                  stroke="url(#ruinLineP50)"
                  strokeWidth={2.5}
                  fill="url(#ruinP50)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="p10INR"
                  name="P10 (downside)"
                  stroke="#FBBF24"
                  strokeWidth={2}
                  fill="url(#ruinP10)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 px-3 pt-1 pb-2 text-[0.8125rem] text-muted">
            <li><span className="legend-dot" style={{ background: "#34D399" }} />Best 10% cash path</li>
            <li><span className="legend-dot" style={{ background: "#38BDF8" }} />Typical cash path</li>
            <li><span className="legend-dot" style={{ background: "#FBBF24" }} />Worst 10% cash path</li>
            <li><span className="legend-dot" style={{ background: "#FB7185" }} />₹0 Cash Out</li>
          </ul>
        </figure>
      </section>

      {/* Section C: Lowest Safe Price */}
      <section className="sheet min-w-0" aria-labelledby="rev-h">
        <div className="sheet-head">
          <div>
            <h2 id="rev-h">Lowest safe price</h2>
            <p className="m-0 text-xs text-muted">
              Finds the lowest price that clears fees and hits your profit target.
            </p>
          </div>
          <span className="sheet-note">Exact 2026 rate-card math</span>
        </div>

        <div className="space-y-4 p-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="target-margin-slider" className="font-medium">
                  Target profit % after all fees
                </label>
                <output htmlFor="target-margin-slider" className="badge num">
                  {targetMarginPct}%
                </output>
              </div>
              <input
                id="target-margin-slider"
                type="range"
                className="range"
                min={5}
                max={40}
                step={1}
                value={targetMarginPct}
                style={{ ["--fill" as string]: `${fillPct}%` }}
                aria-valuetext={`${targetMarginPct}% target profit`}
                onChange={(e) => setTargetMarginPct(Number(e.target.value))}
              />
            </div>

            <button
              type="button"
              className="btn-brand"
              disabled={!reversePrice.achievable || reversePrice.minViablePriceINR === null}
              onClick={() => {
                if (reversePrice.minViablePriceINR !== null) {
                  onApplyPatch({ sellingPriceINR: reversePrice.minViablePriceINR });
                }
              }}
            >
              Use Recommended Price <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>

          <dl className="m-0 grid grid-cols-1 gap-3 border-t border-rule pt-4 sm:grid-cols-3">
            <div
              className="rounded-xl border border-white/10 p-3.5"
              style={{
                background: "linear-gradient(90deg, rgba(129, 140, 248, 0.10) 0%, #171923 60%)",
                borderLeft: "3px solid #818CF8",
              }}
            >
              <dt className="text-xs text-secondary">Lowest safe price</dt>
              <dd className="num m-0 mt-1 text-2xl font-semibold text-cobalt">
                {reversePrice.minViablePriceINR !== null
                  ? inr(reversePrice.minViablePriceINR)
                  : "Not possible (≤₹50,000)"}
              </dd>
            </div>
            <div className="glass-card-elevated p-3.5">
              <dt className="text-xs text-muted">Real profit at this price</dt>
              <dd className="num m-0 mt-1 text-xl font-semibold text-[#F5F7FA]">
                {pct(reversePrice.resultingMarginPct, 1)}
              </dd>
            </div>
            <div className="glass-card-elevated p-3.5">
              <dt className="text-xs text-muted">Sales to break even</dt>
              <dd className="num m-0 mt-1 text-xl font-semibold text-[#F5F7FA]">
                {reversePrice.breakEvenUnits !== null
                  ? `${count(reversePrice.breakEvenUnits)} orders`
                  : "Unreachable"}
              </dd>
            </div>
          </dl>

          {reversePrice.deadZoneNote && (
            <div className="callout" role="status">
              <AlertTriangle size={18} className="shrink-0 text-amber" aria-hidden="true" />
              <p className="m-0 text-sm text-ink">{reversePrice.deadZoneNote}</p>
            </div>
          )}
        </div>
      </section>

      {/* Section D: Buy Stock Upfront vs. Take Pre-Orders */}
      <section className="sheet min-w-0" aria-labelledby="cmp-h">
        <div className="sheet-head">
          <div>
            <h2 id="cmp-h">Buy stock upfront vs. take pre-orders</h2>
            <p className="m-0 text-xs text-muted">
              Compares buying bulk stock early vs collecting UPI pre-orders first.
            </p>
          </div>
          <span className="sheet-note">
            Cash saved: <span className="num font-semibold text-safe">{inr(comparison.cashSavedINR)}</span>
          </span>
        </div>

        {(() => {
          const maxCash = Math.max(1, comparison.bulkCashAtRiskINR, comparison.preOrderCashAtRiskINR);
          const maxLoss = Math.max(1, comparison.bulkMaxLossINR, comparison.preOrderMaxLossINR);
          const w = (value: number, max: number) =>
            `${Math.min(100, Math.max(0, (value / max) * 100))}%`;
          return (
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
              <p className="sr-only">
                Comparison between buying bulk stock upfront and taking 15 paid UPI pre-orders first.
              </p>

              {/* Buy bulk stock */}
              <article className="glass-card-elevated p-5">
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="icon-badge icon-badge-sm icon-badge-amber" aria-hidden="true">
                    <Boxes size={18} />
                  </span>
                  <h3 className="text-sm font-semibold leading-tight text-[#f8fafc]">
                    Buy bulk stock (<span className="num">{count(comparison.bulkUnits)}</span> units)
                  </h3>
                </div>
                <dl className="m-0 space-y-3">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-xs text-muted">Upfront cash at risk</dt>
                      <dd className="num m-0 font-semibold text-red">{inr(comparison.bulkCashAtRiskINR)}</dd>
                    </div>
                    <div className="compare-bar mt-1.5">
                      <span style={{ width: w(comparison.bulkCashAtRiskINR, maxCash), background: "#FB7185" }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-xs text-muted">Bad-month loss risk</dt>
                      <dd className="num m-0 font-semibold text-[#f8fafc]">{inr(comparison.bulkMaxLossINR)}</dd>
                    </div>
                    <div className="compare-bar mt-1.5">
                      <span style={{ width: w(comparison.bulkMaxLossINR, maxLoss), background: "#FBBF24" }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-xs text-muted">Readiness score</dt>
                      <dd className="num m-0 font-semibold text-[#f8fafc]">{comparison.bulkReadiness} / 100</dd>
                    </div>
                    <div className="compare-bar mt-1.5">
                      <span style={{ width: w(comparison.bulkReadiness, 100), background: "#94A3B8" }} />
                    </div>
                  </div>
                </dl>
              </article>

              {/* Take UPI pre-orders — Smoked Graphite recommended highlight */}
              <article
                className="rounded-2xl border border-white/12 p-5"
                style={{
                  background: "linear-gradient(90deg, rgba(52, 211, 153, 0.10) 0%, #171923 58%)",
                  borderLeft: "3px solid #34D399",
                }}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="icon-badge icon-badge-sm icon-badge-safe" aria-hidden="true">
                      <HandCoins size={18} />
                    </span>
                    <h3 className="text-sm font-semibold leading-tight text-[#F5F7FA]">
                      Take UPI pre-orders (<span className="num">{count(comparison.preOrderUnits)}</span> orders)
                    </h3>
                  </div>
                  <span className="trend-pill trend-up">Recommended</span>
                </div>
                <dl className="m-0 space-y-3">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-xs text-muted">Upfront cash at risk</dt>
                      <dd className="num m-0 font-semibold text-safe">{inr(comparison.preOrderCashAtRiskINR)}</dd>
                    </div>
                    <div className="compare-bar mt-1.5">
                      <span style={{ width: w(comparison.preOrderCashAtRiskINR, maxCash), background: "#34D399" }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-xs text-muted">Bad-month loss risk</dt>
                      <dd className="num m-0 font-semibold text-[#F5F7FA]">{inr(comparison.preOrderMaxLossINR)}</dd>
                    </div>
                    <div className="compare-bar mt-1.5">
                      <span style={{ width: w(comparison.preOrderMaxLossINR, maxLoss), background: "#818CF8" }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-xs text-muted">Readiness score</dt>
                      <dd className="num m-0 font-semibold text-safe">
                        {comparison.preOrderReadiness} / 100{" "}
                        {comparison.readinessGain > 0 && `(+${comparison.readinessGain})`}
                      </dd>
                    </div>
                    <div className="compare-bar mt-1.5">
                      <span style={{ width: w(comparison.preOrderReadiness, 100), background: "#34D399" }} />
                    </div>
                  </div>
                </dl>
              </article>
            </div>
          );
        })()}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule p-4">
          <p className="m-0 text-sm text-muted">
            UPI pre-orders skip COD returns and cap ads at{" "}
            <span className="num">₹5,000</span>, saving{" "}
            <span className="num font-semibold text-safe">{inr(comparison.cashSavedINR)}</span> upfront.
          </p>
          <button
            type="button"
            className="btn-brand"
            onClick={() => onApplyPatch(preOrderPatch)}
          >
            <ShieldAlert size={16} aria-hidden="true" /> Switch to Pre-Order Plan
          </button>
        </div>
      </section>
    </div>
  );
}
