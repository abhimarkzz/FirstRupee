import { IndianRupee, Receipt, Target, TrendingUp } from "lucide-react";
import type { SimulationResult, VentureInput } from "@/types/contracts";
import { count, inr, pct } from "./format";
import { RadialRing } from "./viz";

export function KpiStrip({ r, input }: { r: SimulationResult; input: VentureInput }) {
  const marginPositive = r.trueMarginPerUnitINR >= 0;
  const marginTone = marginPositive ? "text-safe" : "text-red";
  const cashOverhead = input.monthlyFixedCostINR + input.marketingSpendMonthlyINR;
  const fullOverhead =
    cashOverhead + input.founderHoursMonthly * input.founderHourlyRateINR;
  const unreachable = r.breakEvenUnits === null;
  const breakEven = r.breakEvenUnits ?? 0;
  const reachable = !unreachable && input.expectedMonthlyUnits > breakEven;
  const cashBreakEven =
    !unreachable && fullOverhead > 0
      ? Math.ceil((cashOverhead / fullOverhead) * breakEven)
      : breakEven;
  const p = r.monteCarlo.profitProbabilityPct;
  const probTone = p >= 70 ? "text-safe" : p >= 40 ? "text-amber" : "text-red";
  const probHex = p >= 70 ? "#34D399" : p >= 40 ? "#FBBF24" : "#FB7185";
  const hiddenPctOfPrice = input.sellingPriceINR
    ? (r.totalHiddenCostPerUnitINR / input.sellingPriceINR) * 100
    : 0;

  return (
    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key figures">
      {/* Expected vs. real profit */}
      <div className="stat-card">
        <div className="flex items-start justify-between gap-2">
          <span className="icon-badge icon-badge-sm icon-badge-cobalt" aria-hidden="true">
            <IndianRupee size={18} />
          </span>
          <span className={`trend-pill ${marginPositive ? "trend-up" : "trend-down"}`}>{pct(r.trueMarginPct, 1)}</span>
        </div>
        <dt title="Exact 2026 India Rate-Card Math">Expected vs. Real Profit / order</dt>
        <dd>
          <span className="num block text-sm text-muted line-through decoration-1">
            {inr(r.naiveMarginPerUnitINR)}
          </span>
          <span className={`num text-[1.75rem] font-bold leading-tight ${marginTone}`}>
            {inr(r.trueMarginPerUnitINR)}
          </span>
          {r.cashLockupPerUnitINR > 0 && (
            <span className="mt-1.5 block text-xs text-muted">
              +{inr(r.cashLockupPerUnitINR)}/order held as refundable Amazon TCS/TDS credit
            </span>
          )}
        </dd>
      </div>

      {/* Hidden costs */}
      <div className="stat-card">
        <div className="flex items-start justify-between gap-2">
          <span className="icon-badge icon-badge-sm icon-badge-amber" aria-hidden="true">
            <Receipt size={18} />
          </span>
          <span className="trend-pill trend-warn">{pct(hiddenPctOfPrice)} of price</span>
        </div>
        <dt title="Exact 2026 India Rate-Card Math">Hidden Costs / order</dt>
        <dd>
          <span className="num text-2xl font-bold text-amber">{inr(r.totalHiddenCostPerUnitINR)}</span>
        </dd>
      </div>

      {/* Break-even */}
      <div className="stat-card">
        <div className="flex items-start justify-between gap-2">
          <span className="icon-badge icon-badge-sm icon-badge-cobalt" aria-hidden="true">
            <Target size={18} />
          </span>
          {!unreachable && (
            <span className={`trend-pill ${reachable ? "trend-up" : "trend-warn"}`}>
              of {count(input.expectedMonthlyUnits)} planned
            </span>
          )}
        </div>
        <dt title="Orders needed to cover monthly cash bills vs counting your time">
          Sales to Break Even / month
        </dt>
        <dd>
          {unreachable ? (
            <>
              <span className="text-lg font-bold text-red">Can&apos;t break even at this price</span>
              <span className="mt-1 block text-xs text-muted">
                Every sale loses money before monthly bills (profit ≤ ₹0)
              </span>
            </>
          ) : (
            <>
              <span className={`num text-2xl font-bold ${reachable ? "text-safe" : "text-amber"}`}>
                {count(breakEven)}
              </span>
              <span
                className="mt-1 block text-xs text-muted"
                title="Sales to cover cash bills vs counting your work hours."
              >
                Cash bills only: <span className="num">{count(cashBreakEven)}</span> · With your time:{" "}
                <span className="num">{count(breakEven)}</span>
              </span>
            </>
          )}
        </dd>
      </div>

      {/* Chance of profit */}
      <div className="stat-card">
        <div className="flex items-start justify-between gap-2">
          <span className="icon-badge icon-badge-sm icon-badge-safe" aria-hidden="true">
            <TrendingUp size={18} />
          </span>
        </div>
        <dt title="Probabilistic Range across 2,000 simulated months">Chance of Profit</dt>
        <dd>
          <div className="flex items-center gap-3">
            <RadialRing value={p} size={56} stroke={7} color={probHex}>
              <span className={`num text-sm font-bold ${probTone}`}>{Math.round(p)}%</span>
            </RadialRing>
            <div>
              <span className={`num text-2xl font-bold ${probTone}`}>{Math.round(p)}%</span>
              <span className="mt-0.5 block text-xs text-muted">
                <span className="num">{count(r.monteCarlo.trials)}</span> simulated months
              </span>
            </div>
          </div>
        </dd>
      </div>
    </dl>
  );
}
