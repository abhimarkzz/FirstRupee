import type { SalesChannel, SpendLogEntry, VentureInput } from "@/types/contracts";

export const CHANNEL_OPTIONS: { value: SalesChannel; label: string }[] = [
  { value: "direct_upi", label: "Direct UPI" },
  { value: "d2c_website", label: "Own website" },
  { value: "amazon_in", label: "Amazon.in" },
  { value: "instagram_dm", label: "Instagram DMs" },
  { value: "campus_offline", label: "Campus offline" },
];

export const SPEND_CATEGORIES = ["Ads", "Materials", "Packaging", "Tools", "Shipping", "Other"] as const;
export const REVENUE_CATEGORIES = ["Sales", "Pre-orders", "Other"] as const;
export const PLAN_DAYS = 30;

export function plannedMonthlySpend(i: VentureInput): number {
  return Math.max(1000, i.marketingSpendMonthlyINR + i.monthlyFixedCostINR);
}

export function plannedByDay(i: VentureInput, day: number): number {
  return (plannedMonthlySpend(i) * Math.min(PLAN_DAYS, Math.max(0, day))) / PLAN_DAYS;
}

export function currentDay(log: SpendLogEntry[]): number {
  return Math.min(PLAN_DAYS, Math.max(1, ...log.map((l) => l.day)));
}

export function seedLog(i: VentureInput): SpendLogEntry[] {
  const plan = plannedMonthlySpend(i);
  const r = (n: number) => Math.max(100, Math.round(n / 100) * 100);
  return [
    { id: "seed-1", day: 1, category: "Tools", amountINR: r(plan * 0.04), type: "spend", note: "" },
    { id: "seed-2", day: 3, category: "Materials", amountINR: r(plan * 0.08), type: "spend", note: "" },
    { id: "seed-3", day: 5, category: "Ads", amountINR: r(plan * 0.05), type: "spend", note: "" },
    { id: "seed-4", day: 6, category: "Sales", amountINR: r(i.sellingPriceINR), type: "revenue", note: "First sale" },
  ];
}
