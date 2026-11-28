const nf = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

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
