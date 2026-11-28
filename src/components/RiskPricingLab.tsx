"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, ShieldAlert, TrendingDown } from "lucide-react";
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
import { CHART_TOOLTIP_STYLE, count, inr, pct } from "./format";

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
  const baselineMonthlyProfit = useMemo(() => {
    const delivered =
      input.expectedMonthlyUnits *
      (1 -
        (input.model === "campus_saas" || input.channel === "campus_offline"
          ? 0
          : (input.codSharePct / 100) * (input.returnRtoPct / 100) +
            (1 - input.codSharePct / 100) * Math.min(input.returnRtoPct / 100, 0.035)));
    return Math.round(delivered * result.trueMarginPerUnitINR);
  }, [input, result.trueMarginPerUnitINR]);

  const ruinTone =
    ruin.ruinProbabilityPct <= 10
      ? "text-safe"
      : ruin.ruinProbabilityPct <= 35
        ? "text-amber"
        : "text-red";

  const preOrderPatch: Partial<VentureInput> = {
    channel: input.model === "campus_saas" ? input.channel : "direct_upi",
    codSharePct: 0,
    marketingSpendMonthlyINR: Math.min(input.marketingSpendMonthlyINR, 5000),
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold sm:text-3xl">Risk &amp; Pricing Lab</h1>
        <span className="text-sm text-muted">
          Deterministic stress-tests for {input.name}
        </span>
      </div>

      {/* Section A: Campus Crisis Stress-Test */}
      <section aria-labelledby="crisis-h" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="crisis-h" className="text-lg font-bold">
            Campus crisis stress-test
          </h2>
          <span className="text-sm text-muted">
            Baseline profit <span className="num font-semibold">{inr(baselineMonthlyProfit)}/mo</span>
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
            const profitTone = c.monthlyProfitINR >= 0 ? "text-safe" : "text-red";
            const isOpen = inspectedShock === c.id;

            return (
              <article key={c.id} className="sheet flex min-w-0 flex-col justify-between">
                <div>
                  <div className="sheet-head">
                    <h3 className="text-base font-bold">{c.title}</h3>
                    <span className={`num text-sm font-bold ${scoreTone}`}>
                      {c.survivalScore}/100
                    </span>
                  </div>
                  <div className="space-y-3 p-4">
                    <p className="m-0 text-sm text-muted">{c.shockSummary}</p>
                    <dl className="m-0 grid grid-cols-2 gap-2 border-y border-rule py-2 text-sm">
                      <div>
                        <dt className="text-xs text-muted">Monthly profit</dt>
                        <dd className={`num m-0 font-bold ${profitTone}`}>
                          {inr(c.monthlyProfitINR)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">Cash runway</dt>
                        <dd className="num m-0 font-semibold">
                          {c.cashRunwayMonths === null
                            ? "Profitable"
                            : `${c.cashRunwayMonths.toFixed(1)} mo`}
                        </dd>
                      </div>
                    </dl>
                    <p className="m-0 text-xs text-ink">{c.warning}</p>
                    {isOpen && (
                      <div className="rounded-md border border-rule bg-canvas p-2.5 text-xs text-muted">
                        Profit delta vs. baseline:{" "}
                        <span className="num font-semibold text-ink">
                          {inr(c.monthlyProfitINR - baselineMonthlyProfit)}/mo
                        </span>
                        . Starting capital:{" "}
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
                    {isOpen ? "Hide Shock Details" : "Inspect Shock"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section B: First-100-Orders Cash Ruin */}
      <section className="sheet min-w-0" aria-labelledby="ruin-h">
        <div className="sheet-head">
          <h2 id="ruin-h">First-100-orders cash ruin simulator</h2>
          <span className="sheet-note">
            <span className="num">{count(ruin.trials)}</span> order-by-order trials from{" "}
            <span className="num">{inr(input.startingCapitalINR)}</span> capital
          </span>
        </div>

        <dl className="kpi-grid border-0 border-b border-rule rounded-none" aria-label="Cash ruin figures">
          <div className="kpi">
            <dt>Ruin risk (cash &le; ₹0)</dt>
            <dd className={`num text-2xl font-bold ${ruinTone}`}>
              {pct(ruin.ruinProbabilityPct, 1)}
            </dd>
          </div>
          <div className="kpi">
            <dt>Survive to Order 100</dt>
            <dd className="num text-2xl font-bold text-ink">
              {pct(ruin.survivalThrough100Pct, 1)}
            </dd>
          </div>
          <div className="kpi">
            <dt>Median lowest cash dip</dt>
            <dd className={`num text-2xl font-bold ${ruin.medianLowestCashINR <= 0 ? "text-red" : "text-ink"}`}>
              {inr(ruin.medianLowestCashINR)}
            </dd>
          </div>
          <div className="kpi">
            <dt>Danger window</dt>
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
              <AreaChart data={ruin.trajectory} margin={{ top: 12, right: 16, bottom: 0, left: 6 }}>
                <CartesianGrid stroke="#E2E6EE" vertical={false} />
                <XAxis
                  dataKey="order"
                  tick={{ fontSize: 12, fill: "#475569", fontFamily: "var(--font-num)" }}
                  tickLine={false}
                  axisLine={{ stroke: "#E2E6EE" }}
                />
                <YAxis
                  width={56}
                  tickFormatter={(v: number) =>
                    Math.abs(v) >= 1000 ? `${inr(v / 1000)}k` : inr(v)
                  }
                  tick={{ fontSize: 12, fill: "#475569", fontFamily: "var(--font-num)" }}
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
                  stroke="#BE123C"
                  strokeWidth={2}
                  label={{ value: "₹0 Ruin", position: "insideTopLeft", fill: "#BE123C", fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="p90INR"
                  name="P90 (upside)"
                  stroke="#047857"
                  strokeWidth={1.5}
                  fill="#047857"
                  fillOpacity={0.08}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="p50INR"
                  name="P50 (median)"
                  stroke="#1D4ED8"
                  strokeWidth={2.5}
                  fill="#1D4ED8"
                  fillOpacity={0.12}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="p10INR"
                  name="P10 (downside)"
                  stroke="#B45309"
                  strokeWidth={2}
                  fill="#B45309"
                  fillOpacity={0.08}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 px-3 pt-1 pb-2 text-[0.8125rem] text-muted">
            <li><span className="legend-dot" style={{ background: "#047857" }} />P90 upside cash</li>
            <li><span className="legend-dot" style={{ background: "#1D4ED8" }} />P50 median cash</li>
            <li><span className="legend-dot" style={{ background: "#B45309" }} />P10 downside cash</li>
            <li><span className="legend-dot" style={{ background: "#BE123C" }} />₹0 Ruin line</li>
          </ul>
        </figure>
      </section>

      {/* Section C: Cliff-Aware Reverse-Pricing Optimizer */}
      <section className="sheet min-w-0" aria-labelledby="rev-h">
        <div className="sheet-head">
          <h2 id="rev-h">Cliff-aware reverse-pricing optimizer</h2>
          <span className="sheet-note">Solves minimum viable selling price</span>
        </div>

        <div className="space-y-4 p-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="target-margin-slider" className="font-medium">
                  Target net margin %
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
                aria-valuetext={`${targetMarginPct}% target margin`}
                onChange={(e) => setTargetMarginPct(Number(e.target.value))}
              />
            </div>

            <button
              type="button"
              className="btn"
              disabled={!reversePrice.achievable || reversePrice.minViablePriceINR === null}
              onClick={() => {
                if (reversePrice.minViablePriceINR !== null) {
                  onApplyPatch({ sellingPriceINR: reversePrice.minViablePriceINR });
                }
              }}
            >
              Apply Recommended Price <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>

          <dl className="m-0 grid grid-cols-1 gap-3 border-t border-rule pt-3 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted">Minimum viable price</dt>
              <dd className="num m-0 mt-0.5 text-2xl font-bold text-cobalt">
                {reversePrice.minViablePriceINR !== null
                  ? inr(reversePrice.minViablePriceINR)
                  : "Unachievable (≤₹50,000)"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Resulting true margin</dt>
              <dd className="num m-0 mt-0.5 text-xl font-bold">
                {pct(reversePrice.resultingMarginPct, 1)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Break-even at solved price</dt>
              <dd className="num m-0 mt-0.5 text-xl font-bold">
                {reversePrice.breakEvenUnits !== null
                  ? `${count(reversePrice.breakEvenUnits)} units`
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

      {/* Section D: Bulk Stock vs. UPI Pre-Order Comparator */}
      <section className="sheet min-w-0" aria-labelledby="cmp-h">
        <div className="sheet-head">
          <h2 id="cmp-h">Bulk stock vs. UPI pre-order comparator</h2>
          <span className="sheet-note">
            Cash saved: <span className="num font-semibold text-safe">{inr(comparison.cashSavedINR)}</span>
          </span>
        </div>

        <div className="table-wrap">
          <table className="ledger">
            <caption className="sr-only">
              Comparison between upfront bulk stock and a 15-unit zero-inventory UPI pre-order batch
            </caption>
            <thead>
              <tr>
                <th scope="col">Metric</th>
                <th scope="col" className="text-right">
                  Bulk stock (<span className="num">{count(comparison.bulkUnits)}</span> units)
                </th>
                <th scope="col" className="text-right">
                  UPI pre-order (<span className="num">{count(comparison.preOrderUnits)}</span> units)
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row" className="font-medium">Cash at risk upfront</th>
                <td className="num text-right text-red">{inr(comparison.bulkCashAtRiskINR)}</td>
                <td className="num text-right font-semibold text-safe">
                  {inr(comparison.preOrderCashAtRiskINR)}
                </td>
              </tr>
              <tr>
                <th scope="row" className="font-medium">Worst-case downside loss (P10)</th>
                <td className="num text-right">{inr(comparison.bulkMaxLossINR)}</td>
                <td className="num text-right font-semibold">{inr(comparison.preOrderMaxLossINR)}</td>
              </tr>
              <tr>
                <th scope="row" className="font-medium">Readiness score</th>
                <td className="num text-right">{comparison.bulkReadiness} / 100</td>
                <td className="num text-right font-semibold text-safe">
                  {comparison.preOrderReadiness} / 100{" "}
                  {comparison.readinessGain > 0 && `(+${comparison.readinessGain})`}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule p-4">
          <p className="m-0 text-sm text-muted">
            Zero-inventory UPI pre-order eliminates COD RTO and caps upfront ad spend at{" "}
            <span className="num">₹5,000</span>, saving{" "}
            <span className="num font-semibold text-safe">{inr(comparison.cashSavedINR)}</span> upfront.
          </p>
          <button
            type="button"
            className="btn"
            onClick={() => onApplyPatch(preOrderPatch)}
          >
            <ShieldAlert size={16} aria-hidden="true" /> Switch to Pre-Order Plan
          </button>
        </div>
      </section>
    </div>
  );
}
