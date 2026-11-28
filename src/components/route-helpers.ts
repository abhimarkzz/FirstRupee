import type {
  BusinessModelType,
  SalesChannel,
  SpendLogEntry,
  VentureInput,
} from "@/types/contracts";
import { INDIA_RTO_BENCHMARKS, QUICK_COMMERCE_BENCHMARKS } from "@/data/benchmarks-2026";
import { isApparelFashionModel, isDigitalOrServiceModel } from "@/engine/simulator";

export const CHANNEL_OPTIONS: { value: SalesChannel; label: string }[] = [
  { value: "amazon_in", label: "Amazon.in" },
  { value: "flipkart", label: "Flipkart" },
  { value: "meesho", label: "Meesho" },
  { value: "ondc", label: "ONDC" },
  { value: "quick_commerce", label: "Blinkit / Zepto / Instamart" },
  { value: "d2c_website", label: "Own Website (D2C)" },
  { value: "instagram_dm", label: "Instagram DMs" },
  { value: "whatsapp_business", label: "WhatsApp Business" },
  { value: "food_aggregator", label: "Zomato / Swiggy" },
  { value: "creator_platform", label: "Topmate / Cosmofeed / SuperProfile" },
  { value: "direct_upi", label: "Direct UPI / Bank QR" },
  { value: "campus_offline", label: "Campus Stall / Offline" },
  { value: "b2b_institutional", label: "B2B / College & Corporate Bulk" },
];

export const MODEL_OPTIONS: { value: BusinessModelType; label: string }[] = [
  { value: "d2c_apparel", label: "Clothing & Apparel" },
  { value: "food_kitchen", label: "Food & Cloud Kitchen" },
  { value: "homemade_artisan", label: "Homemade & Artisan Goods" },
  { value: "thrift_resale", label: "Thrift & Reselling" },
  { value: "micro_saas", label: "Software / App / AI Tool" },
  { value: "digital_products", label: "Notes, Courses & Digital Goods" },
  { value: "freelance_agency", label: "Freelance, Design & Agency" },
  { value: "campus_service", label: "Local / Campus Service" },
  { value: "event_merch", label: "College Events & Fest Merch" },
  { value: "fmcg_snacks", label: "Packaged Snacks & Beverages" },
  { value: "rental_sharing", label: "Rentals & Peer Sharing" },
  { value: "custom_other", label: "Other / Custom Business" },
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
  const isDigital = isDigitalOrServiceModel(fields.model);
  const isKitchen = fields.model === "food_kitchen" || fields.channel === "food_aggregator";
  const isFashion = isApparelFashionModel(fields.model);
  const isQcom = fields.channel === "quick_commerce";
  const isZeroCodChannel =
    isDigital ||
    fields.channel === "campus_offline" ||
    fields.channel === "direct_upi" ||
    fields.channel === "food_aggregator" ||
    fields.channel === "creator_platform" ||
    fields.channel === "b2b_institutional" ||
    isQcom;

  const isMarketplace =
    fields.channel === "amazon_in" ||
    fields.channel === "flipkart" ||
    fields.channel === "meesho" ||
    fields.channel === "ondc";

  return {
    name: fields.name.trim(),
    model: fields.model,
    channel: fields.channel,
    sellingPriceINR: fields.sellingPriceINR,
    rawMaterialCostINR: fields.rawMaterialCostINR,
    packagingCostINR: isDigital ? 0 : isKitchen ? 10 : 25,
    monthlyFixedCostINR: isDigital ? 2000 : isKitchen ? 6000 : 4000,
    marketingSpendMonthlyINR: isDigital ? 3000 : 6000,
    expectedMonthlyUnits: isDigital ? 120 : isKitchen || isQcom ? 200 : 80,
    codSharePct: isZeroCodChannel ? 0 : 45,
    returnRtoPct: isZeroCodChannel
      ? isQcom
        ? 1
        : 0
      : isFashion
        ? INDIA_RTO_BENCHMARKS.codRtoApparelPct
        : isMarketplace
          ? INDIA_RTO_BENCHMARKS.marketplaceCodRtoPct
          : 22,
    wastagePct: isDigital ? 0 : isKitchen ? 8 : 4,
    founderHoursMonthly: 60,
    founderHourlyRateINR: 150,
    gstRegistered: false,
    startingCapitalINR: fields.startingCapitalINR,
    customTradeMarginPct: isQcom
      ? QUICK_COMMERCE_BENCHMARKS.defaultTradeMarginPct
      : undefined,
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
