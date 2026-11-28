import type { SimulationResult, VentureInput } from "@/types/contracts";
import { count, inr, pct } from "./format";

export function KpiStrip({ r, input }: { r: SimulationResult; input: VentureInput }) {
  const marginTone = r.trueMarginPerUnitINR >= 0 ? "text-safe" : "text-red";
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

  return (
    <dl className="kpi-grid" aria-label="Key figures">
      <div className="kpi">
        <dt title="Exact 2026 India Rate-Card Math">Expected vs. Real Profit / order</dt>
        <dd>
          <span className="num text-muted line-through decoration-1">{inr(r.naiveMarginPerUnitINR)}</span>
          <span className={`num ml-3 text-2xl font-bold ${marginTone}`}>{inr(r.trueMarginPerUnitINR)}</span>
          <span className={`num ml-2 text-sm ${marginTone}`}>{pct(r.trueMarginPct, 1)}</span>
          {r.cashLockupPerUnitINR > 0 && (
            <span className="mt-1 block text-xs text-muted">
              +{inr(r.cashLockupPerUnitINR)}/order held as refundable Amazon TCS/TDS credit
            </span>
          )}
        </dd>
      </div>
      <div className="kpi">
        <dt title="Exact 2026 India Rate-Card Math">Hidden Costs / order</dt>
        <dd>
          <span className="num text-2xl font-bold text-amber">{inr(r.totalHiddenCostPerUnitINR)}</span>
          <span className="num ml-2 text-sm text-muted">
            {pct(input.sellingPriceINR ? (r.totalHiddenCostPerUnitINR / input.sellingPriceINR) * 100 : 0)} of price
          </span>
        </dd>
      </div>
      <div className="kpi">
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
              <span className="num ml-2 text-sm text-muted">of {count(input.expectedMonthlyUnits)} planned</span>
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
      <div className="kpi">
        <dt title="Probabilistic Range across 2,000 simulated months">Chance of Profit</dt>
        <dd>
          <span className={`num text-2xl font-bold ${probTone}`}>{Math.round(p)}%</span>
          <span className="num ml-2 text-sm text-muted">{count(r.monteCarlo.trials)} simulated months</span>
        </dd>
      </div>
    </dl>
  );
}
