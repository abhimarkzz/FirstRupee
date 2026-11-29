import { TriangleAlert } from "lucide-react";
import type { PriceCliffWarning as Cliff } from "@/types/contracts";
import { inr } from "./format";

export function PriceCliffWarning({ cliff, onTest }: { cliff: Cliff; onTest: (price: number) => void }) {
  if (!cliff.triggered) return null;
  return (
    <section className="callout" aria-label="Amazon fee jump warning">
      <span className="icon-badge icon-badge-amber shrink-0" aria-hidden="true">
        <TriangleAlert size={20} />
      </span>
      <div className="min-w-0 flex-1 basis-64">
        <h2 className="text-base font-semibold">{cliff.title}</h2>
        <p className="mt-1 text-sm text-muted">{cliff.explanation}</p>
      </div>
      <button type="button" className="btn-brand btn-sm" onClick={() => onTest(cliff.suggestedPriceINR)}>
        Try <span className="num">{inr(cliff.suggestedPriceINR)}</span>
      </button>
    </section>
  );
}
