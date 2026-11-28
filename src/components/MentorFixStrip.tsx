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
        <h2 id="mentor-h">Mentor fixes</h2>
        <span className="sheet-note">Projected by the simulation engine</span>
      </div>
      {fixes.length === 0 ? (
        <p className="p-4 text-muted">No single change improves margin from here. Revisit price or cost structure.</p>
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
                  <dt className="text-[0.8125rem] text-muted">Margin / unit</dt>
                  <dd className="num m-0 font-semibold text-safe">{signedInr(f.projectedMarginGainINR)}</dd>
                </div>
                <div>
                  <dt className="text-[0.8125rem] text-muted">Survival</dt>
                  <dd className={`num m-0 font-semibold ${f.projectedSurvivalGainPct >= 0 ? "text-safe" : "text-red"}`}>
                    {f.projectedSurvivalGainPct > 0 ? "+" : f.projectedSurvivalGainPct < 0 ? "−" : ""}
                    {Math.abs(f.projectedSurvivalGainPct).toFixed(1)} pts
                  </dd>
                </div>
              </dl>
              <button type="button" className="btn btn-quiet" aria-label={`Apply Mentor Fix: ${f.title}`} onClick={() => onApply(f.patchedFields)}>
                Apply Mentor Fix
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
