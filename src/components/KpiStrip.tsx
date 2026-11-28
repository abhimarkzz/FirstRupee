import type { SimulationResult, VentureInput } from "@/types/contracts";
import { count, inr, pct } from "./format";

export function KpiStrip({ r, input }: { r: SimulationResult; input: VentureInput }) {
  const marginTone = r.trueMarginPerUnitINR >= 0 ? "text-safe" : "text-red";
  const overhead = input.monthlyFixedCostINR + input.marketingSpendMonthlyINR + input.founderHoursMonthly * input.founderHourlyRateINR;
  const never = r.breakEvenUnits === 0 && overhead > 0;
  const reachable = !never && input.expectedMonthlyUnits >= r.breakEvenUnits;
  const p = r.monteCarlo.profitProbabilityPct;
  const probTone = p >= 70 ? "text-safe" : p >= 40 ? "text-amber" : "text-red";

  return (
    <dl className="kpi-grid" aria-label="Key figures">
      <div className="kpi">
        <dt>Naive vs true margin / unit</dt>
        <dd>
          <span className="num text-muted line-through decoration-1">{inr(r.naiveMarginPerUnitINR)}</span>
          <span className={`num ml-3 text-2xl font-bold ${marginTone}`}>{inr(r.trueMarginPerUnitINR)}</span>
          <span className={`num ml-2 text-sm ${marginTone}`}>{pct(r.trueMarginPct, 1)}</span>
        </dd>
      </div>
      <div className="kpi">
        <dt>Quiet costs / unit</dt>
        <dd>
          <span className="num text-2xl font-bold text-amber">{inr(r.totalHiddenCostPerUnitINR)}</span>
          <span className="num ml-2 text-sm text-muted">
            {pct(input.sellingPriceINR ? (r.totalHiddenCostPerUnitINR / input.sellingPriceINR) * 100 : 0)} of price
          </span>
        </dd>
      </div>
      <div className="kpi">
        <dt>Break-even units / month</dt>
        <dd>
          {never ? (
            <span className="text-xl font-bold text-red">Not reachable</span>
          ) : (
            <>
              <span className={`num text-2xl font-bold ${reachable ? "text-safe" : "text-amber"}`}>{count(r.breakEvenUnits)}</span>
              <span className="num ml-2 text-sm text-muted">of {count(input.expectedMonthlyUnits)} planned</span>
            </>
          )}
        </dd>
      </div>
      <div className="kpi">
        <dt>Profit probability</dt>
        <dd>
          <span className={`num text-2xl font-bold ${probTone}`}>{Math.round(p)}%</span>
          <span className="num ml-2 text-sm text-muted">{count(r.monteCarlo.trials)} trials</span>
        </dd>
      </div>
    </dl>
  );
}
