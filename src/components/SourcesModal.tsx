"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, ShieldCheck, X } from "lucide-react";

interface SourceLink {
  label: string;
  url: string;
}

interface Source {
  id: string;
  label: string;
  source: string;
  verifiedDate?: string;
  url: string;
  links?: SourceLink[];
}

interface BenchmarksPayload {
  benchmarks: {
    razorpay: { pgEffectiveFeeRate: number };
    amazonIn: {
      priceCliffThresholdINR: number;
      apparelReferralRateAboveThreshold: number;
      generalReferralRateAboveThreshold: number;
      weightHandlingRegionalINR: number;
      gstOnFeesRate: number;
      tcsRate: number;
      tdsRate: number;
    };
    shiprocket: {
      baseFreight500gINR: number;
      codMinFeeINR: number;
      codPctRate: number;
      gstRate: number;
    };
    metaAds: { gstRate: number };
    foodAggregator: {
      commissionRate: number;
      paymentFeeRate: number;
      gstOnFeesRate: number;
    };
    indiaRto: {
      d2cCodRtoPct: number;
      d2cPrepaidRtoPct: number;
      codRtoApparelPct: number;
      marketplaceCodRtoPct: number;
      marketplacePrepaidRtoPct: number;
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
            [
              `Amazon.in fee above ${inrN(b.amazonIn.priceCliffThresholdINR)}`,
              `${Math.round(b.amazonIn.apparelReferralRateAboveThreshold * 100)}% apparel / ${Math.round(b.amazonIn.generalReferralRateAboveThreshold * 100)}% general + 18% GST`,
              "amazon",
            ],
            [
              "Amazon.in Easy Ship closing & weight",
              `₹2 / ₹23 / ₹48 / ₹79 closing + ₹${b.amazonIn.weightHandlingRegionalINR} weight`,
              "amazon",
            ],
            [
              "Amazon.in refundable tax credit",
              `${(b.amazonIn.tcsRate * 100).toFixed(1)}% TCS (+0.1% TDS above ₹5L/yr)`,
              "amazon",
            ],
            [
              "Razorpay Online Payment vs Direct UPI",
              `${(b.razorpay.pgEffectiveFeeRate * 100).toFixed(2)}% PG / 0% Direct UPI`,
              "razorpay",
            ],
            [
              "Shiprocket 500g Delivery & COD Fee",
              `₹${b.shiprocket.baseFreight500gINR} freight + ₹${b.shiprocket.codMinFeeINR} (or 2%) COD + 18% GST`,
              "shiprocket",
            ],
            [
              "Meta / Instagram Ads Tax",
              `+${Math.round(b.metaAds.gstRate * 100)}% GST (when not GST-registered)`,
              "meta_ads",
            ],
            [
              "Zomato / Swiggy App Fees",
              `${Math.round(b.foodAggregator.commissionRate * 100)}% + ${Math.round(b.foodAggregator.paymentFeeRate * 100)}% + 18% GST (~68.1% net payout)`,
              "food_aggregator",
            ],
            [
              "Returned Orders (D2C vs Marketplace)",
              `${b.indiaRto.d2cCodRtoPct}% D2C COD (${b.indiaRto.codRtoApparelPct}% apparel) vs ${b.indiaRto.d2cPrepaidRtoPct}% prepaid`,
              "rto",
            ],
            [
              "Student First-Sale Rate (India vs Global)",
              `${g.firstSaleIndiaPct}% India vs ${g.firstSaleGlobalPct}% global`,
              "guesss",
            ],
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
          <ShieldCheck size={18} aria-hidden="true" /> 2026 Indian Rate Cards &amp; Sources
        </h2>
        <button type="button" className="icon-btn" aria-label="Close sources" onClick={onClose}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="space-y-4 overflow-y-auto p-4 text-[0.9375rem]">
        {(state.kind === "idle" || state.kind === "loading") && (
          <p className="m-0 text-muted">Loading verified 2026 rate cards...</p>
        )}
        {state.kind === "error" && (
          <p className="m-0 text-red">Could not load rate cards. Close this window and open it again.</p>
        )}
        {state.kind === "ok" && (
          <>
            <p className="m-0 font-medium text-ink">
              Fees &amp; taxes follow published 2026 Indian rate cards; sales &amp; returns are simulated as ranges.
            </p>
            <div className="table-wrap">
              <table className="ledger">
                <caption className="sr-only">Verified 2026 Indian rate cards and sources</caption>
                <thead>
                  <tr>
                    <th scope="col">Rate Card</th>
                    <th scope="col" className="text-right">Value</th>
                    <th scope="col">Verified Sources</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([label, value, key]) => {
                    const src = state.data.sources[key];
                    const links = src?.links?.length
                      ? src.links
                      : src
                        ? [{ label: src.source, url: src.url }]
                        : [];
                    return (
                      <tr key={label}>
                        <th scope="row" className="font-medium whitespace-normal">{label}</th>
                        <td className="num text-right whitespace-normal">{value}</td>
                        <td className="whitespace-normal">
                          {src ? (
                            <div className="flex flex-col">
                              {src.verifiedDate && (
                                <span className="text-xs text-muted">Verified {src.verifiedDate}</span>
                              )}
                              {links.map((lk) => (
                                <a
                                  key={lk.url}
                                  href={lk.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[44px] items-center gap-1 text-xs text-cobalt underline"
                                >
                                  {lk.label} <ExternalLink size={12} aria-hidden="true" />
                                </a>
                              ))}
                            </div>
                          ) : (
                            "Source unavailable"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="m-0 text-sm text-muted">
              GUESSS India 2025 survey size: n=<span className="num">{state.data.guesssIndia2025.sampleSize.toLocaleString("en-IN")}</span> students.
            </p>
            <p className="m-0 text-sm text-muted">{state.data.syntheticCohortDisclaimer}</p>
          </>
        )}
      </div>
    </dialog>
  );
}
