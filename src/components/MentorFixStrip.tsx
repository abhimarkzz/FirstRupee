import type { MentorFix, VentureInput } from "@/types/contracts";
import { signedInr } from "./format";

interface Props {
  fixes: MentorFix[];
  onApply: (patch: Partial<VentureInput>) => void;
}

export function MentorFixStrip({ fixes, onApply }: Props) {
  return (
    <section className="sheet" aria-labelledby="mentor-h">
      <div className="sheet-head">
        <h2 id="mentor-h">Quick ways to improve profit</h2>
        <span className="sheet-note">Calculated using your current numbers</span>
      </div>
      {fixes.length === 0 ? (
        <p className="p-4 text-muted">No single quick change improves profit from here. Try adjusting price or product cost.</p>
      ) : (
        <ol className="m-0 list-none p-0">
          {[...fixes].sort((a, b) => b.projectedMarginGainINR - a.projectedMarginGainINR).map((f) => (
            <li key={f.id} className="fix-row">
              <div className="min-w-0">
                <p className="font-semibold">{f.title}</p>
                <p className="text-sm text-muted">{f.action}</p>
              </div>
              <dl className="m-0 flex gap-6">
                <div>
                  <dt className="text-[0.8125rem] text-muted">Profit / order</dt>
                  <dd className="num m-0 font-semibold text-safe">{signedInr(f.projectedMarginGainINR)}</dd>
                </div>
                <div>
                  <dt className="text-[0.8125rem] text-muted">Chance of profit</dt>
                  <dd className={`num m-0 font-semibold ${f.projectedSurvivalGainPct >= 0 ? "text-safe" : "text-red"}`}>
                    {f.projectedSurvivalGainPct > 0 ? "+" : f.projectedSurvivalGainPct < 0 ? "−" : ""}
                    {Math.abs(f.projectedSurvivalGainPct).toFixed(1)} pts
                  </dd>
                </div>
              </dl>
              <button type="button" className="btn-brand btn-sm" aria-label={`Apply Fix: ${f.title}`} onClick={() => onApply(f.patchedFields)}>
                Apply Fix
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
