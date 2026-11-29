import type { CSSProperties } from "react";

const nf = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export const CHART_TOOLTIP_STYLE: CSSProperties = {
  backgroundColor: "#161925",
  border: "1px solid rgba(255, 255, 255, 0.16)",
  borderRadius: 12,
  boxShadow: "0 18px 40px -16px rgba(0, 0, 0, 0.72)",
  padding: "9px 13px",
  fontSize: 13,
  fontFamily: "var(--font-num), ui-monospace, monospace",
  color: "#F5F7FA",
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
