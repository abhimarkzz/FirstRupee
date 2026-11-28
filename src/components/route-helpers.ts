import type { BusinessModelType, SalesChannel, SpendLogEntry, VentureInput } from "@/types/contracts";

export const CHANNEL_OPTIONS: { value: SalesChannel; label: string }[] = [
  { value: "direct_upi", label: "Direct UPI" },
  { value: "d2c_website", label: "Own Website" },
  { value: "amazon_in", label: "Amazon.in" },
  { value: "food_aggregator", label: "Zomato / Swiggy" },
  { value: "instagram_dm", label: "Instagram DMs" },
  { value: "campus_offline", label: "Campus Stall / Offline" },
];

export const MODEL_OPTIONS: { value: BusinessModelType; label: string }[] = [
  { value: "d2c_apparel", label: "Clothing Brand" },
  { value: "cloud_kitchen", label: "Food / Cloud Kitchen" },
  { value: "campus_saas", label: "Campus Software / Notes" },
  { value: "social_thrift", label: "Thrift Store" },
  { value: "custom", label: "Other Business" },
];

export interface VentureListItem {
  id: string;
  label: string;
  tagline: string;
  input: VentureInput;
  isCustom?: boolean;
}

export const SPEND_CATEGORIES = ["Ads", "Materials", "Packaging", "Tools", "Shipping", "Other"] as const;
export const REVENUE_CATEGORIES = ["Sales", "Pre-orders", "Other"] as const;
export const PLAN_DAYS = 30;

export function buildVentureFromQuickForm(fields: {
  name: string;
  model: BusinessModelType;
  channel: SalesChannel;
  sellingPriceINR: number;
  rawMaterialCostINR: number;
  startingCapitalINR: number;
}): VentureInput {
  const isSaas = fields.model === "campus_saas";
  const isKitchen = fields.model === "cloud_kitchen" || fields.channel === "food_aggregator";
  const isOffline =
    fields.channel === "campus_offline" ||
    fields.channel === "direct_upi" ||
    fields.channel === "food_aggregator";

  return {
    name: fields.name.trim(),
    model: fields.model,
    channel: fields.channel,
    sellingPriceINR: fields.sellingPriceINR,
    rawMaterialCostINR: fields.rawMaterialCostINR,
    packagingCostINR: isSaas ? 0 : isKitchen ? 10 : 25,
    monthlyFixedCostINR: isSaas ? 2000 : isKitchen ? 6000 : 4000,
    marketingSpendMonthlyINR: isSaas ? 3000 : 6000,
    expectedMonthlyUnits: isSaas ? 120 : isKitchen ? 200 : 80,
    codSharePct: isSaas || isOffline ? 0 : 45,
    returnRtoPct: isSaas || isOffline ? 0 : fields.model === "d2c_apparel" ? 28 : 24,
    wastagePct: isSaas ? 0 : isKitchen ? 8 : 4,
    founderHoursMonthly: 60,
    founderHourlyRateINR: 150,
    gstRegistered: false,
    startingCapitalINR: fields.startingCapitalINR,
  };
}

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
