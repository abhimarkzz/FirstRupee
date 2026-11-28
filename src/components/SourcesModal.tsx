"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, ShieldCheck, X } from "lucide-react";

interface Source {
  id: string;
  label: string;
  source: string;
  url: string;
  secondarySource?: string;
  secondaryUrl?: string;
}
interface BenchmarksPayload {
  benchmarks: {
    razorpay: { pgEffectiveFeeRate: number };
    amazonIn: {
      priceCliffThresholdINR: number;
      referralRateAboveThreshold: number;
      closingFeeINR: number;
      weightHandlingFeeINR: number;
      tcsRate: number;
      tdsRate: number;
    };
    indiaRto: {
      codRtoApparelPct: number;
      prepaidRtoPct: number;
      forwardShippingINR: number;
      reverseShippingINR: number;
    };
  };
  guesssIndia2025: { sampleSize: number; firstSaleIndiaPct: number; firstSaleGlobalPct: number };
  sources: Record<string, Source>;
  syntheticCohortDisclaimer: string;
}

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "ok"; data: BenchmarksPayload };

const inrN = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function SourcesModal({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<State>({ kind: "idle" });

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    let alive = true;
    fetch("/api/benchmarks")
      .then((r) => (r.ok ? (r.json() as Promise<BenchmarksPayload>) : Promise.reject(new Error("bad status"))))
      .then((data) => {
        if (alive) setState({ kind: "ok", data });
      })
      .catch(() => {
        if (alive) setState({ kind: "error" });
      });
    return () => {
      alive = false;
    };
  }, []);

  const rows: [string, string, string][] =
    state.kind === "ok"
      ? (() => {
          const b = state.data.benchmarks;
          const g = state.data.guesssIndia2025;
          return [
            ["Payment gateway fee incl. GST", `${(b.razorpay.pgEffectiveFeeRate * 100).toFixed(2)}%`, "razorpay"],
            [`Amazon.in referral above ${inrN(b.amazonIn.priceCliffThresholdINR)}`, `${(b.amazonIn.referralRateAboveThreshold * 100).toFixed(0)}%`, "amazon"],
            ["Amazon.in closing + weight handling", inrN(b.amazonIn.closingFeeINR + b.amazonIn.weightHandlingFeeINR), "amazon"],
            ["Amazon.in TCS + TDS lockup", `${((b.amazonIn.tcsRate + b.amazonIn.tdsRate) * 100).toFixed(1)}%`, "amazon"],
            ["COD RTO rate, apparel", `${b.indiaRto.codRtoApparelPct}%`, "rto"],
            ["Prepaid RTO rate", `${b.indiaRto.prepaidRtoPct}%`, "rto"],
            ["Forward + reverse shipping", inrN(b.indiaRto.forwardShippingINR + b.indiaRto.reverseShippingINR), "rto"],
            ["First-sale conversion, India", `${g.firstSaleIndiaPct}%`, "guesss"],
            ["First-sale conversion, global", `${g.firstSaleGlobalPct}%`, "guesss"],
          ];
        })()
      : [];

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="src-h"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="sheet-head">
        <h2 id="src-h" className="flex items-center gap-2">
          <ShieldCheck size={18} aria-hidden="true" /> Verify sources
        </h2>
        <button type="button" className="icon-btn" aria-label="Close sources" onClick={onClose}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="space-y-4 overflow-y-auto p-4 text-[0.9375rem]">
        {(state.kind === "idle" || state.kind === "loading") && <p className="m-0 text-muted">Loading benchmark sources</p>}
        {state.kind === "error" && (
          <p className="m-0 text-red">Could not load the benchmarks endpoint. Close this dialog and open it again to retry.</p>
        )}
        {state.kind === "ok" && (
          <>
            <p className="m-0 text-muted">
              Verified 2026 Indian benchmark figures used by the simulation engine, read live from the benchmarks endpoint.
            </p>
            <div className="table-wrap">
              <table className="ledger">
                <caption className="sr-only">Benchmark values and their sources</caption>
                <thead>
                  <tr>
                    <th scope="col">Figure</th>
                    <th scope="col" className="text-right">Value</th>
                    <th scope="col">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([label, value, key]) => {
                    const src = state.data.sources[key];
                    return (
                      <tr key={label}>
                        <th scope="row" className="font-medium whitespace-normal">{label}</th>
                        <td className="num text-right">{value}</td>
                        <td className="whitespace-normal">
                          {src ? (
                            <div className="flex flex-col">
                              <a
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[44px] items-center gap-1 text-cobalt underline"
                              >
                                {src.source} <ExternalLink size={14} aria-hidden="true" />
                              </a>
                              {src.secondaryUrl && (
                                <a
                                  href={src.secondaryUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[44px] items-center gap-1 text-xs text-cobalt underline"
                                >
                                  {src.secondarySource ?? "Secondary source"} <ExternalLink size={12} aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          ) : (
                            "Unknown"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="m-0 text-sm text-muted">
              GUESSS India 2025 sample size: n=<span className="num">{state.data.guesssIndia2025.sampleSize.toLocaleString("en-IN")}</span>.
            </p>
            <p className="m-0 text-sm text-muted">{state.data.syntheticCohortDisclaimer}</p>
          </>
        )}
      </div>
    </dialog>
  );
}
