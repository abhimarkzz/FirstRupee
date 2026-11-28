import type { CSSProperties } from "react";

const nf = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export const CHART_TOOLTIP_STYLE: CSSProperties = {
  backgroundColor: "#FFFFFF",
  border: "1px solid var(--rule-line)",
  borderRadius: 6,
  boxShadow: "none",
  fontSize: 13,
  fontFamily: "var(--font-num), ui-monospace, monospace",
  color: "var(--ink-primary)",
};

export function inr(n: number): string {
  const r = Math.round(n);
  return `${r < 0 ? "−" : ""}₹${nf.format(Math.abs(r))}`;
}

export function signedInr(n: number): string {
  const r = Math.round(n);
  return r > 0 ? `+${inr(r)}` : inr(r);
}

export function pct(n: number, digits = 0): string {
  return `${n.toFixed(digits).replace("-", "−")}%`;
}

export function count(n: number): string {
  return nf.format(Math.round(n));
}
