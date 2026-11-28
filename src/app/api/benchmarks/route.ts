import { NextResponse } from "next/server";
import {
  AMAZON_IN_BENCHMARKS,
  B2B_INSTITUTIONAL_BENCHMARKS,
  BENCHMARK_SOURCES,
  CREATOR_PLATFORM_BENCHMARKS,
  FLIPKART_BENCHMARKS,
  FOOD_AGGREGATOR_BENCHMARKS,
  GUESSS_INDIA_2025_STATS,
  INDIA_RTO_BENCHMARKS,
  MEESHO_BENCHMARKS,
  META_ADS_BENCHMARKS,
  ONDC_BENCHMARKS,
  QUICK_COMMERCE_BENCHMARKS,
  RAZORPAY_BENCHMARKS,
  SHIPROCKET_BENCHMARKS,
  SYNTHETIC_COHORT_DISCLAIMER,
  SYNTHETIC_ECELL_COHORT,
  VENTURE_PRESETS,
  WHATSAPP_BUSINESS_BENCHMARKS,
} from "../../../data/benchmarks-2026";

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
} as const;

export async function GET(): Promise<NextResponse> {
  return NextResponse.json(
    {
      benchmarks: {
        razorpay: RAZORPAY_BENCHMARKS,
        amazonIn: AMAZON_IN_BENCHMARKS,
        flipkart: FLIPKART_BENCHMARKS,
        meesho: MEESHO_BENCHMARKS,
        ondc: ONDC_BENCHMARKS,
        quickCommerce: QUICK_COMMERCE_BENCHMARKS,
        whatsappBusiness: WHATSAPP_BUSINESS_BENCHMARKS,
        creatorPlatform: CREATOR_PLATFORM_BENCHMARKS,
        b2bInstitutional: B2B_INSTITUTIONAL_BENCHMARKS,
        shiprocket: SHIPROCKET_BENCHMARKS,
        metaAds: META_ADS_BENCHMARKS,
        foodAggregator: FOOD_AGGREGATOR_BENCHMARKS,
        indiaRto: INDIA_RTO_BENCHMARKS,
      },
      guesssIndia2025: GUESSS_INDIA_2025_STATS,
      sources: BENCHMARK_SOURCES,
      presets: VENTURE_PRESETS,
      syntheticCohortDisclaimer: SYNTHETIC_COHORT_DISCLAIMER,
      syntheticCohort: SYNTHETIC_ECELL_COHORT,
    },
    { status: 200, headers: SECURITY_HEADERS }
  );
}
