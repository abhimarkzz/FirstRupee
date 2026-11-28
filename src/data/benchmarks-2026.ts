import type { BusinessModelType, ECellCohortRow, VentureInput } from "@/types/contracts";

export interface BenchmarkSourceLink {
  label: string;
  url: string;
}

export interface BenchmarkSource {
  id: string;
  label: string;
  source: string;
  verifiedDate: string;
  url: string;
  links: BenchmarkSourceLink[];
}

export const BENCHMARK_SOURCES: Record<string, BenchmarkSource> = {
  amazon: {
    id: "amazon",
    label: "Amazon.in Referral, Easy Ship Closing, Weight Handling & TCS/TDS",
    source: "Amazon.in / Shoopy / RegisCorp / TaxGarden (Nov 2026)",
    verifiedDate: "Nov 2026",
    url: "https://sell.amazon.in/fees-and-pricing",
    links: [
      { label: "Amazon.in Pricing", url: "https://sell.amazon.in/fees-and-pricing" },
      { label: "Shoopy Seller Fees", url: "https://www.shoopy.in/blog/amazon-seller-fees" },
      {
        label: "RegisCorp 2026 Guide",
        url: "https://www.regiscorp.co.in/blog/how-to-sell-on-amazon-india-flipkart-meesho-2026",
      },
      {
        label: "TaxGarden GST TCS/TDS",
        url: "https://taxgarden.in/blog/gst-on-ecommerce-operators-tcs-section-52-india-2026",
      },
    ],
  },
  flipkart: {
    id: "flipkart",
    label: "Flipkart All-Fashion 0% Commission (Jul 2026), Fixed, Collection & Shipping",
    source: "Flipkart Seller Hub / ComplyLocal (Nov 2026)",
    verifiedDate: "Nov 2026",
    url: "https://seller.flipkart.com",
    links: [
      { label: "Flipkart Seller Hub", url: "https://seller.flipkart.com" },
      { label: "ComplyLocal 2026 Fee Guide", url: "https://complylocal.com/blog/" },
    ],
  },
  meesho: {
    id: "meesho",
    label: "Meesho 0% Commission, ₹0 RTO Return Shipping & Reverse Return Fees",
    source: "Meesho Supplier Panel / ComplyLocal (Nov 2026)",
    verifiedDate: "Nov 2026",
    url: "https://supplier.meesho.com",
    links: [
      { label: "Meesho Supplier Panel", url: "https://supplier.meesho.com" },
      { label: "ComplyLocal Meesho Breakdown", url: "https://complylocal.com/blog/" },
    ],
  },
  ondc: {
    id: "ondc",
    label: "ONDC 0% Network Fee + Buyer App (5%) + Seller App (2%) + 18% GST",
    source: "Epiqu Digital Solutions ONDC Guide (Nov 2026)",
    verifiedDate: "Nov 2026",
    url: "https://epiqudigitalsolutions.com",
    links: [
      { label: "Epiqu ONDC Seller Costs", url: "https://epiqudigitalsolutions.com" },
    ],
  },
  quick_commerce: {
    id: "quick_commerce",
    label: "Blinkit / Zepto / Instamart Negotiated Trade Margins & In-App Ads",
    source: "GrowwwTech Quick Commerce Guide (Nov 2026)",
    verifiedDate: "Nov 2026",
    url: "https://growwwtech.com",
    links: [
      { label: "GrowwwTech Quick Commerce Economics", url: "https://growwwtech.com" },
    ],
  },
  whatsapp_business: {
    id: "whatsapp_business",
    label: "WhatsApp Business Free App vs API Template Pricing & Direct UPI",
    source: "Blueticks / Razorpay (Nov 2026)",
    verifiedDate: "Nov 2026",
    url: "https://blueticks.co",
    links: [
      { label: "Blueticks WhatsApp India Pricing", url: "https://blueticks.co" },
      {
        label: "Razorpay UPI Guide",
        url: "https://razorpay.com/learn/upi-transaction-charges/",
      },
    ],
  },
  creator_platform: {
    id: "creator_platform",
    label: "Topmate / Cosmofeed / SuperProfile 10% Commission + 2% Gateway + GST",
    source: "Topmate Official Pricing (Nov 2026)",
    verifiedDate: "Nov 2026",
    url: "https://topmate.io/pricing",
    links: [
      { label: "Topmate Pricing", url: "https://topmate.io/pricing" },
    ],
  },
  razorpay: {
    id: "razorpay",
    label: "Razorpay Domestic PG & Direct Bank UPI QR",
    source: "Razorpay Pricing & UPI Guide (2026)",
    verifiedDate: "2026",
    url: "https://razorpay.com/blog/razorpay-payment-gateway-pricing-explained/",
    links: [
      {
        label: "Razorpay PG Pricing",
        url: "https://razorpay.com/blog/razorpay-payment-gateway-pricing-explained/",
      },
      {
        label: "UPI Transaction Charges",
        url: "https://razorpay.com/learn/upi-transaction-charges/",
      },
    ],
  },
  shiprocket: {
    id: "shiprocket",
    label: "Shiprocket D2C 500g Freight, COD Courier Fee & GST",
    source: "Shiprocket Pricing / CheckThat / Commmerce (2026)",
    verifiedDate: "2026",
    url: "https://www.shiprocket.in/pricing/",
    links: [
      { label: "Shiprocket Pricing", url: "https://www.shiprocket.in/pricing/" },
      { label: "CheckThat Pricing Breakdown", url: "https://checkthat.ai/brands/shiprocket/pricing" },
      {
        label: "Shipping Charges Calculator",
        url: "https://commmerce.com/tools/shiprocket-shipping-charges-calculator.html",
      },
    ],
  },
  meta_ads: {
    id: "meta_ads",
    label: "Meta / Instagram Ads 18% GST in India",
    source: "GlobeWick / DigitalWebMania (Nov 2026)",
    verifiedDate: "Nov 2026",
    url: "https://www.globewick.com/blog/meta-ads-cost-in-india",
    links: [
      { label: "GlobeWick Meta Ads Cost", url: "https://www.globewick.com/blog/meta-ads-cost-in-india" },
      {
        label: "DigitalWebMania 2026 Ads GST",
        url: "https://digitalwebmania.com/blog/meta-ads-cost-india-2026/",
      },
    ],
  },
  food_aggregator: {
    id: "food_aggregator",
    label: "Zomato / Swiggy Commission, Payment Fee & Unrecoverable 18% GST",
    source: "FoodCost / PlatefulConsulting (Nov 2026)",
    verifiedDate: "Nov 2026",
    url: "https://foodcost.in/guides/swiggy-zomato-commission-gst/",
    links: [
      {
        label: "Swiggy & Zomato Commission + GST",
        url: "https://foodcost.in/guides/swiggy-zomato-commission-gst/",
      },
      {
        label: "Plateful GST & ITC Guide 2026",
        url: "https://platefulconsulting.com/gst-for-restaurants-in-india-2026-rates-itc-swiggy-zomato",
      },
    ],
  },
  rto: {
    id: "rto",
    label: "India D2C & Marketplace COD vs. Prepaid RTO Rates",
    source: "ClickPost (Nov 9, 2026) / Unicommerce FY26",
    verifiedDate: "Nov 9, 2026",
    url: "https://www.clickpost.ai/blog/ecommerce-rto-statistics-india",
    links: [
      {
        label: "ClickPost India RTO Stats (Nov 2026)",
        url: "https://www.clickpost.ai/blog/ecommerce-rto-statistics-india",
      },
    ],
  },
  guesss: {
    id: "guesss",
    label: "GUESSS India 2025 Student Entrepreneurship Survey",
    source: "GUESSS India 2025 (PIB Oct 21, 2026)",
    verifiedDate: "Oct 21, 2026",
    url: "https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2326409&reg=42&lang=1",
    links: [
      {
        label: "PIB Press Release PRID 2326409",
        url: "https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2326409&reg=42&lang=1",
      },
    ],
  },
};

export const RAZORPAY_BENCHMARKS = {
  pgBaseFeeRate: 0.02,
  gstOnFeeRate: 0.18,
  pgEffectiveFeeRate: 0.0236, // 2% + 18% GST = 2.36%
  directUpiQrMdrRate: 0,
  source: "Razorpay Pricing & UPI Guide 2026",
  url: "https://razorpay.com/blog/razorpay-payment-gateway-pricing-explained/",
} as const;

export const AMAZON_IN_BENCHMARKS = {
  priceCliffThresholdINR: 1000,
  referralRateAtOrBelowThreshold: 0,
  apparelReferralRateAboveThreshold: 0.23,
  generalReferralRateAboveThreshold: 0.15,
  closingFeeSlabs: [
    { maxPriceINR: 300, feeINR: 2 },
    { maxPriceINR: 500, feeINR: 23 },
    { maxPriceINR: 1000, feeINR: 48 },
    { maxPriceINR: Infinity, feeINR: 79 },
  ],
  weightHandlingRegionalINR: 45,
  weightHandlingLocalFloorINR: 37,
  gstOnFeesRate: 0.18,
  tcsRate: 0.005,
  tdsRate: 0.001,
  tdsAnnualTurnoverThresholdINR: 500_000,
  source: "Amazon.in / Shoopy / TaxGarden (Nov 2026)",
  url: "https://sell.amazon.in/fees-and-pricing",
} as const;

export function getAmazonClosingFeeINR(priceINR: number): number {
  if (priceINR <= 0) return 0;
  if (priceINR <= 300) return 2;
  if (priceINR <= 500) return 23;
  if (priceINR <= 1000) return 48;
  return 79;
}

export const FLIPKART_BENCHMARKS = {
  priceCliffThresholdINR: 1000,
  fashionZeroCommissionModels: ["d2c_apparel", "thrift_resale", "event_merch"] as const,
  defaultCategoryCommissionRate: 0.12,
  fixedFeeSlabs: [
    { maxPriceINR: 500, feeINR: 25 },
    { maxPriceINR: 1000, feeINR: 30 },
    { maxPriceINR: Infinity, feeINR: 45 },
  ],
  prepaidCollectionFeeINR: 15,
  codCollectionFeeINR: 25,
  zonalShippingINR: 55,
  gstOnFeesRate: 0.18,
  tcsRate: 0.005,
  tdsRate: 0.001,
  tdsAnnualTurnoverThresholdINR: 500_000,
  source: "Flipkart Seller Hub / ComplyLocal (Nov 2026)",
  url: "https://seller.flipkart.com",
} as const;

export function getFlipkartFixedFeeINR(priceINR: number): number {
  if (priceINR <= 0) return 0;
  if (priceINR <= 500) return 25;
  if (priceINR <= 1000) return 30;
  return 45;
}

export function getFlipkartCommissionRate(
  priceINR: number,
  model: BusinessModelType
): number {
  if (priceINR <= FLIPKART_BENCHMARKS.priceCliffThresholdINR) return 0;
  if (
    model === "d2c_apparel" ||
    model === "thrift_resale" ||
    model === "event_merch"
  ) {
    return 0; // July 8, 2026 all-fashion zero-commission rule
  }
  return FLIPKART_BENCHMARKS.defaultCategoryCommissionRate;
}

export const MEESHO_BENCHMARKS = {
  commissionRate: 0,
  collectionFeeINR: 0,
  rtoReturnShippingFeeINR: 0,
  forwardShippingINR: 60,
  customerReturnReverseShippingINR: 100,
  apparelCustomerReturnRate: 0.1,
  generalCustomerReturnRate: 0.06,
  gstOnShippingRate: 0.18,
  source: "Meesho Supplier Panel / ComplyLocal (Nov 2026)",
  url: "https://supplier.meesho.com",
} as const;

export const ONDC_BENCHMARKS = {
  networkFeeRate: 0,
  buyerAppRate: 0.05,
  sellerAppRate: 0.02, // midpoint of 1%-3%
  combinedAppRate: 0.07,
  physicalCourierINR: 50,
  gstRate: 0.18,
  source: "Epiqu Digital Solutions ONDC Guide (Nov 2026)",
  url: "https://epiqudigitalsolutions.com",
} as const;

export const QUICK_COMMERCE_BENCHMARKS = {
  defaultTradeMarginPct: 35,
  minReportedMarginPct: 20,
  maxReportedMarginPct: 45,
  inAppAdsAllowanceRate: 0.12,
  maxRtoPct: 1.5,
  rangeNote: "Negotiated per brand — reported 20%–45% range",
  source: "GrowwwTech Quick Commerce Guide (Nov 2026)",
  url: "https://growwwtech.com",
} as const;

export const WHATSAPP_BUSINESS_BENCHMARKS = {
  appFeeINR: 0,
  directUpiFeeRate: 0,
  pgEffectiveFeeRate: 0.0236,
  source: "Blueticks / Razorpay (Nov 2026)",
  url: "https://blueticks.co",
} as const;

export const CREATOR_PLATFORM_BENCHMARKS = {
  platformFeeRate: 0.1, // 10% Topmate/Cosmofeed/SuperProfile
  inrGatewayRate: 0.02, // 2% domestic INR gateway
  gstOnFeesRate: 0.18,
  source: "Topmate Official Pricing (Nov 2026)",
  url: "https://topmate.io/pricing",
} as const;

export const B2B_INSTITUTIONAL_BENCHMARKS = {
  platformFeeRate: 0,
  paymentFeeRate: 0,
  rtoPct: 0,
  source: "Direct UPI / NEFT B2B Settlement (0%)",
} as const;

export const SHIPROCKET_BENCHMARKS = {
  baseFreight500gINR: 45,
  codMinFeeINR: 36,
  codPctRate: 0.02,
  gstRate: 0.18,
  rtoHandlingINR: 15,
  rtoPackagingINR: 20,
  damagedCogsRate: 0.1,
  source: "Shiprocket Pricing 2026",
  url: "https://www.shiprocket.in/pricing/",
} as const;

export const META_ADS_BENCHMARKS = {
  gstRate: 0.18,
  source: "GlobeWick / DigitalWebMania (Nov 2026)",
  url: "https://www.globewick.com/blog/meta-ads-cost-in-india",
} as const;

export const FOOD_AGGREGATOR_BENCHMARKS = {
  commissionRate: 0.25,
  paymentFeeRate: 0.02,
  gstOnFeesRate: 0.18,
  foodGstSec9_5Rate: 0.05,
  source: "FoodCost / PlatefulConsulting (Nov 2026)",
  url: "https://foodcost.in/guides/swiggy-zomato-commission-gst/",
} as const;

export function computeFoodAggregatorPayout(
  sellingPriceINR: number,
  packagingINR: number
): {
  grossOrderINR: number;
  commissionINR: number;
  paymentFeeINR: number;
  gstOnFeesINR: number;
  totalFeeWithGstINR: number;
  netPayoutINR: number;
  netPayoutPct: number;
} {
  const safePrice = Math.max(0, sellingPriceINR);
  const safePack = Math.max(0, packagingINR);
  const gross = safePrice + safePack;
  const commissionINR = gross * FOOD_AGGREGATOR_BENCHMARKS.commissionRate;
  const paymentFeeINR = gross * FOOD_AGGREGATOR_BENCHMARKS.paymentFeeRate;
  const baseFees = commissionINR + paymentFeeINR;
  const gstOnFeesINR = baseFees * FOOD_AGGREGATOR_BENCHMARKS.gstOnFeesRate;
  const totalFeeWithGstINR = baseFees + gstOnFeesINR;
  const netPayoutINR = Math.max(0, gross - totalFeeWithGstINR);
  const netPayoutPct = gross > 0 ? (netPayoutINR / gross) * 100 : 0;
  return {
    grossOrderINR: Math.round(gross * 100) / 100,
    commissionINR: Math.round(commissionINR * 100) / 100,
    paymentFeeINR: Math.round(paymentFeeINR * 100) / 100,
    gstOnFeesINR: Math.round(gstOnFeesINR * 100) / 100,
    totalFeeWithGstINR: Math.round(totalFeeWithGstINR * 100) / 100,
    netPayoutINR: Math.round(netPayoutINR * 100) / 100,
    netPayoutPct: Math.round(netPayoutPct * 100) / 100,
  };
}

export const INDIA_RTO_BENCHMARKS = {
  d2cCodRtoPct: 37.51,
  d2cPrepaidRtoPct: 5.28,
  codRtoApparelPct: 28,
  marketplaceCodRtoPct: 22.3,
  marketplacePrepaidRtoPct: 2.72,
  codRtoDefaultPct: 37.51,
  prepaidRtoPct: 5.28,
  forwardShippingINR: 45,
  reverseShippingINR: 45,
  rtoPackagingINR: 20,
  rtoHandlingINR: 15,
  damagedCogsRate: 0.1,
  source: "ClickPost (Nov 9, 2026) / Unicommerce FY26",
  url: "https://www.clickpost.ai/blog/ecommerce-rto-statistics-india",
} as const;

export const GUESSS_INDIA_2025_STATS = {
  sampleSize: 25783,
  startedVenturePct: 22,
  firstSaleIndiaPct: 10,
  firstSaleGlobalPct: 23,
  noFounderNetworkPct: 50,
  source: "GUESSS India 2025, n=25,783 (PIB Oct 21, 2026)",
  url: "https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2326409&reg=42&lang=1",
} as const;

export interface VenturePreset {
  id: string;
  label: string;
  tagline: string;
  input: VentureInput;
}

export const VENTURE_PRESETS: VenturePreset[] = [
  {
    id: "campus_apparel_d2c",
    label: "Campus Apparel D2C",
    tagline: "₹1,050 oversized tees on Amazon.in with 70% COD (hits 23% fee jump + RTO)",
    input: {
      name: "Campus Threads Oversized Tees",
      model: "d2c_apparel",
      channel: "amazon_in",
      sellingPriceINR: 1050,
      rawMaterialCostINR: 380,
      packagingCostINR: 30,
      monthlyFixedCostINR: 6000,
      marketingSpendMonthlyINR: 18000,
      expectedMonthlyUnits: 120,
      codSharePct: 70,
      returnRtoPct: 28,
      wastagePct: 4,
      founderHoursMonthly: 80,
      founderHourlyRateINR: 150,
      gstRegistered: false,
      startingCapitalINR: 25000,
    },
  },
  {
    id: "hostel_cloud_kitchen",
    label: "Hostel Cloud Kitchen",
    tagline: "₹200 bowls + ₹10 box on Zomato/Swiggy (25% fee + 2% PG + 18% GST)",
    input: {
      name: "Midnight Bowls Hostel Kitchen",
      model: "food_kitchen",
      channel: "food_aggregator",
      sellingPriceINR: 200,
      rawMaterialCostINR: 68,
      packagingCostINR: 10,
      monthlyFixedCostINR: 8500,
      marketingSpendMonthlyINR: 2500,
      expectedMonthlyUnits: 320,
      codSharePct: 0,
      returnRtoPct: 0,
      wastagePct: 8,
      founderHoursMonthly: 90,
      founderHourlyRateINR: 120,
      gstRegistered: false,
      startingCapitalINR: 15000,
    },
  },
  {
    id: "college_notes_saas",
    label: "College Notes Micro-SaaS",
    tagline: "₹299/sem AI PYQ & notes tool on your website (Razorpay 2.36%, ₹0 shipping)",
    input: {
      name: "SemPrep AI Notes Vault",
      model: "micro_saas",
      channel: "d2c_website",
      sellingPriceINR: 299,
      rawMaterialCostINR: 18,
      packagingCostINR: 0,
      monthlyFixedCostINR: 2200,
      marketingSpendMonthlyINR: 4000,
      expectedMonthlyUnits: 180,
      codSharePct: 0,
      returnRtoPct: 0,
      wastagePct: 0,
      founderHoursMonthly: 60,
      founderHourlyRateINR: 200,
      gstRegistered: false,
      startingCapitalINR: 10000,
    },
  },
  {
    id: "instagram_thrift_store",
    label: "Instagram Thrift Store",
    tagline: "₹699 curated vintage drops via Instagram DMs (Shiprocket COD + Meta ads)",
    input: {
      name: "Campus Archive Thrift",
      model: "thrift_resale",
      channel: "instagram_dm",
      sellingPriceINR: 699,
      rawMaterialCostINR: 220,
      packagingCostINR: 25,
      monthlyFixedCostINR: 2000,
      marketingSpendMonthlyINR: 6500,
      expectedMonthlyUnits: 75,
      codSharePct: 45,
      returnRtoPct: 28,
      wastagePct: 6,
      founderHoursMonthly: 70,
      founderHourlyRateINR: 150,
      gstRegistered: false,
      startingCapitalINR: 18000,
    },
  },
  {
    id: "flipkart_fashion_drop",
    label: "Flipkart Fashion Drops",
    tagline: "₹1,200 festive kurtas on Flipkart (0% fashion commission, ₹45 fixed + ₹55 ship)",
    input: {
      name: "Vastra Campus Kurti Drop",
      model: "d2c_apparel",
      channel: "flipkart",
      sellingPriceINR: 1200,
      rawMaterialCostINR: 420,
      packagingCostINR: 30,
      monthlyFixedCostINR: 4000,
      marketingSpendMonthlyINR: 8000,
      expectedMonthlyUnits: 90,
      codSharePct: 50,
      returnRtoPct: 22.3,
      wastagePct: 3,
      founderHoursMonthly: 65,
      founderHourlyRateINR: 150,
      gstRegistered: false,
      startingCapitalINR: 30000,
    },
  },
  {
    id: "qcom_hostel_snacks",
    label: "Quick Commerce Snacks",
    tagline: "₹199 roasted makhana packs on Blinkit/Zepto (35% trade margin + 12% ads)",
    input: {
      name: "HostelCrunch Baked Makhana",
      model: "fmcg_snacks",
      channel: "quick_commerce",
      sellingPriceINR: 199,
      rawMaterialCostINR: 58,
      packagingCostINR: 12,
      monthlyFixedCostINR: 5000,
      marketingSpendMonthlyINR: 4000,
      expectedMonthlyUnits: 350,
      codSharePct: 0,
      returnRtoPct: 1,
      wastagePct: 3,
      founderHoursMonthly: 70,
      founderHourlyRateINR: 150,
      gstRegistered: false,
      startingCapitalINR: 35000,
      customTradeMarginPct: 35,
    },
  },
];

export const SYNTHETIC_COHORT_DISCLAIMER =
  "Sample College Teams (demo data until real teams join), calibrated against GUESSS India 2025 baseline rates.";

export const SYNTHETIC_ECELL_COHORT: ECellCohortRow[] = [
  {
    id: "syn-01",
    ventureName: "Campus Threads (Demo)",
    domain: "Clothing & Apparel",
    stage: "simulated",
    readinessScore: 15,
    trueMarginPct: -24.1,
    firstSaleINR: 0,
  },
  {
    id: "syn-02",
    ventureName: "Midnight Bowls (Demo)",
    domain: "Food & Cloud Kitchen",
    stage: "first_sale",
    readinessScore: 68,
    trueMarginPct: 12.8,
    firstSaleINR: 200,
  },
  {
    id: "syn-03",
    ventureName: "SemPrep AI Vault (Demo)",
    domain: "Software / App / AI Tool",
    stage: "first_sale",
    readinessScore: 82,
    trueMarginPct: 56.8,
    firstSaleINR: 299,
  },
  {
    id: "syn-04",
    ventureName: "Campus Archive Thrift (Demo)",
    domain: "Thrift & Reselling",
    stage: "margin_positive",
    readinessScore: 54,
    trueMarginPct: 6.2,
    firstSaleINR: 0,
  },
  {
    id: "syn-05",
    ventureName: "ChaiCycle Express (Demo)",
    domain: "Food & Cloud Kitchen",
    stage: "first_sale",
    readinessScore: 71,
    trueMarginPct: 19.8,
    firstSaleINR: 40,
  },
  {
    id: "syn-06",
    ventureName: "HostelPrint 24x7 (Demo)",
    domain: "Local / Campus Service",
    stage: "margin_positive",
    readinessScore: 66,
    trueMarginPct: 14.2,
    firstSaleINR: 0,
  },
  {
    id: "syn-07",
    ventureName: "KalaKriti Tote Lab (Demo)",
    domain: "Homemade & Artisan Goods",
    stage: "simulated",
    readinessScore: 43,
    trueMarginPct: 3.1,
    firstSaleINR: 0,
  },
  {
    id: "syn-08",
    ventureName: "SkillSwap Hostel (Demo)",
    domain: "Notes, Courses & Digital Goods",
    stage: "idea",
    readinessScore: 28,
    trueMarginPct: -6.5,
    firstSaleINR: 0,
  },
  {
    id: "syn-09",
    ventureName: "DesiProtein Laddoo (Demo)",
    domain: "Packaged Snacks & Beverages",
    stage: "simulated",
    readinessScore: 49,
    trueMarginPct: 5.7,
    firstSaleINR: 0,
  },
  {
    id: "syn-10",
    ventureName: "RoomieSplit UPI (Demo)",
    domain: "Software / App / AI Tool",
    stage: "idea",
    readinessScore: 31,
    trueMarginPct: 0,
    firstSaleINR: 0,
  },
  {
    id: "syn-11",
    ventureName: "SneakerClean Campus (Demo)",
    domain: "Local / Campus Service",
    stage: "first_sale",
    readinessScore: 78,
    trueMarginPct: 24.6,
    firstSaleINR: 249,
  },
  {
    id: "syn-12",
    ventureName: "FestMerch Drop (Demo)",
    domain: "College Events & Fest Merch",
    stage: "margin_positive",
    readinessScore: 58,
    trueMarginPct: 9.4,
    firstSaleINR: 0,
  },
];
