import type {
  BusinessModelType,
  CostBreakdownItem,
  FragilityFactor,
  MentorFix,
  MonteCarloHistogramBucket,
  MonteCarloResult,
  PriceCliffWarning,
  ReadinessBreakdown,
  SimulationResult,
  VentureInput,
} from "@/types/contracts";
import {
  AMAZON_IN_BENCHMARKS,
  CREATOR_PLATFORM_BENCHMARKS,
  FLIPKART_BENCHMARKS,
  FOOD_AGGREGATOR_BENCHMARKS,
  INDIA_RTO_BENCHMARKS,
  MEESHO_BENCHMARKS,
  META_ADS_BENCHMARKS,
  ONDC_BENCHMARKS,
  QUICK_COMMERCE_BENCHMARKS,
  RAZORPAY_BENCHMARKS,
  SHIPROCKET_BENCHMARKS,
  WHATSAPP_BUSINESS_BENCHMARKS,
  computeFoodAggregatorPayout,
  getAmazonClosingFeeINR,
  getFlipkartCommissionRate,
  getFlipkartFixedFeeINR,
} from "../data/benchmarks-2026";
import { normalizeLegacyBusinessModel } from "./validation";

function finiteNonNeg(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

function formatInrSimple(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const abs = Math.abs(rounded);
  const formatted = Number.isInteger(abs)
    ? abs.toLocaleString("en-IN")
    : abs.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return rounded < 0 ? `−₹${formatted}` : `₹${formatted}`;
}

export interface SanitizedVentureInput extends VentureInput {
  codSharePct: number;
  returnRtoPct: number;
  wastagePct: number;
  customTradeMarginPct: number;
}

export function isDigitalOrServiceModel(model: BusinessModelType): boolean {
  return (
    model === "micro_saas" ||
    model === "digital_products" ||
    model === "freelance_agency" ||
    model === "campus_service" ||
    model === "rental_sharing"
  );
}

export function isApparelFashionModel(model: BusinessModelType): boolean {
  return (
    model === "d2c_apparel" ||
    model === "thrift_resale" ||
    model === "event_merch"
  );
}

export function sanitizeVentureInput(input: VentureInput): SanitizedVentureInput {
  return {
    ...input,
    model: normalizeLegacyBusinessModel(input.model),
    sellingPriceINR: finiteNonNeg(input.sellingPriceINR),
    rawMaterialCostINR: finiteNonNeg(input.rawMaterialCostINR),
    packagingCostINR: finiteNonNeg(input.packagingCostINR),
    monthlyFixedCostINR: finiteNonNeg(input.monthlyFixedCostINR),
    marketingSpendMonthlyINR: finiteNonNeg(input.marketingSpendMonthlyINR),
    expectedMonthlyUnits: finiteNonNeg(input.expectedMonthlyUnits),
    codSharePct: clamp(input.codSharePct, 0, 100),
    returnRtoPct: clamp(input.returnRtoPct, 0, 85),
    wastagePct: clamp(input.wastagePct, 0, 95),
    founderHoursMonthly: finiteNonNeg(input.founderHoursMonthly),
    founderHourlyRateINR: finiteNonNeg(input.founderHourlyRateINR),
    startingCapitalINR: finiteNonNeg(input.startingCapitalINR),
    customTradeMarginPct: clamp(
      input.customTradeMarginPct ?? QUICK_COMMERCE_BENCHMARKS.defaultTradeMarginPct,
      0,
      75
    ),
  };
}

function usesParcelCourier(input: SanitizedVentureInput): boolean {
  if (isDigitalOrServiceModel(input.model)) return false;
  if (
    input.channel === "campus_offline" ||
    input.channel === "b2b_institutional" ||
    input.channel === "food_aggregator" ||
    input.channel === "creator_platform" ||
    input.channel === "quick_commerce"
  ) {
    return false;
  }
  if (input.model === "food_kitchen" && input.channel !== "ondc") {
    return false;
  }
  return true;
}

export function getAmazonReferralRate(
  priceINR: number,
  model: BusinessModelType
): number {
  if (priceINR <= AMAZON_IN_BENCHMARKS.priceCliffThresholdINR) {
    return AMAZON_IN_BENCHMARKS.referralRateAtOrBelowThreshold;
  }
  return isApparelFashionModel(model)
    ? AMAZON_IN_BENCHMARKS.apparelReferralRateAboveThreshold
    : AMAZON_IN_BENCHMARKS.generalReferralRateAboveThreshold;
}

export function computeAmazonFeesPerUnit(
  priceINR: number,
  model: BusinessModelType,
  annualGrossSalesINR: number
): {
  referralRate: number;
  referralFee: number;
  closingFee: number;
  weightHandling: number;
  gstOnFees: number;
  totalFeeWithGst: number;
  tcsINR: number;
  tdsINR: number;
  cashLockup: number;
} {
  if (priceINR <= 0) {
    return {
      referralRate: 0,
      referralFee: 0,
      closingFee: 0,
      weightHandling: 0,
      gstOnFees: 0,
      totalFeeWithGst: 0,
      tcsINR: 0,
      tdsINR: 0,
      cashLockup: 0,
    };
  }
  const referralRate = getAmazonReferralRate(priceINR, model);
  const referralFee = priceINR * referralRate;
  const closingFee = getAmazonClosingFeeINR(priceINR);
  const weightHandling = AMAZON_IN_BENCHMARKS.weightHandlingRegionalINR;
  const baseFees = referralFee + closingFee + weightHandling;
  const gstOnFees = baseFees * AMAZON_IN_BENCHMARKS.gstOnFeesRate;
  const totalFeeWithGst = baseFees + gstOnFees;

  const tcsINR = priceINR * AMAZON_IN_BENCHMARKS.tcsRate;
  const tdsINR =
    annualGrossSalesINR > AMAZON_IN_BENCHMARKS.tdsAnnualTurnoverThresholdINR
      ? priceINR * AMAZON_IN_BENCHMARKS.tdsRate
      : 0;

  return {
    referralRate,
    referralFee,
    closingFee,
    weightHandling,
    gstOnFees,
    totalFeeWithGst,
    tcsINR,
    tdsINR,
    cashLockup: tcsINR + tdsINR,
  };
}

export function computeFlipkartFeesPerUnit(
  priceINR: number,
  model: BusinessModelType,
  codSharePct: number,
  annualGrossSalesINR: number
): {
  commissionRate: number;
  commissionINR: number;
  fixedFeeINR: number;
  collectionFeeINR: number;
  shippingINR: number;
  gstOnFees: number;
  totalFeeWithGst: number;
  cashLockup: number;
} {
  if (priceINR <= 0) {
    return {
      commissionRate: 0,
      commissionINR: 0,
      fixedFeeINR: 0,
      collectionFeeINR: 0,
      shippingINR: 0,
      gstOnFees: 0,
      totalFeeWithGst: 0,
      cashLockup: 0,
    };
  }
  const commissionRate = getFlipkartCommissionRate(priceINR, model);
  const commissionINR = priceINR * commissionRate;
  const fixedFeeINR = getFlipkartFixedFeeINR(priceINR);
  const codShare = clamp(codSharePct, 0, 100) / 100;
  const collectionFeeINR =
    codShare * FLIPKART_BENCHMARKS.codCollectionFeeINR +
    (1 - codShare) * FLIPKART_BENCHMARKS.prepaidCollectionFeeINR;
  const shippingINR = FLIPKART_BENCHMARKS.zonalShippingINR;
  const baseFees = commissionINR + fixedFeeINR + collectionFeeINR + shippingINR;
  const gstOnFees = baseFees * FLIPKART_BENCHMARKS.gstOnFeesRate;
  const totalFeeWithGst = baseFees + gstOnFees;

  const tcsINR = priceINR * FLIPKART_BENCHMARKS.tcsRate;
  const tdsINR =
    annualGrossSalesINR > FLIPKART_BENCHMARKS.tdsAnnualTurnoverThresholdINR
      ? priceINR * FLIPKART_BENCHMARKS.tdsRate
      : 0;

  return {
    commissionRate,
    commissionINR,
    fixedFeeINR,
    collectionFeeINR,
    shippingINR,
    gstOnFees,
    totalFeeWithGst,
    cashLockup: tcsINR + tdsINR,
  };
}

export function computeEffectiveRtoRate(
  input: SanitizedVentureInput,
  codRtoOverride?: number
): number {
  if (
    isDigitalOrServiceModel(input.model) ||
    input.channel === "campus_offline" ||
    input.channel === "food_aggregator" ||
    input.channel === "creator_platform" ||
    input.channel === "b2b_institutional"
  ) {
    return 0;
  }

  if (input.channel === "quick_commerce") {
    const rawPct =
      codRtoOverride !== undefined ? codRtoOverride * 100 : input.returnRtoPct;
    return clamp(Math.min(rawPct, QUICK_COMMERCE_BENCHMARKS.maxRtoPct) / 100, 0, 0.02);
  }

  const codShare = input.codSharePct / 100;
  const prepaidShare = 1 - codShare;
  const codRto = codRtoOverride !== undefined ? codRtoOverride : input.returnRtoPct / 100;
  const isMarketplace =
    input.channel === "amazon_in" ||
    input.channel === "flipkart" ||
    input.channel === "meesho" ||
    input.channel === "ondc";
  const prepaidBenchmarkPct = isMarketplace
    ? INDIA_RTO_BENCHMARKS.marketplacePrepaidRtoPct
    : INDIA_RTO_BENCHMARKS.d2cPrepaidRtoPct;
  const prepaidRto = Math.min(codRto, prepaidBenchmarkPct / 100);
  return clamp(codShare * codRto + prepaidShare * prepaidRto, 0, 0.85);
}

export interface ChannelOrderCostProfile {
  outboundShipping: number;
  outboundNote: string;
  pgFee: number;
  pgNote: string;
  marketplaceFee: number;
  marketplaceNote: string;
  marketplaceLabel: string;
  shippingCodGst: number;
  shippingCodGstNote: string;
  cashLockup: number;
  adGstMultiplier: number;
  rtoLogisticsBase: number;
  rtoNoteSuffix: string;
}

export function computeChannelOrderCostProfile(
  input: SanitizedVentureInput
): ChannelOrderCostProfile {
  const price = input.sellingPriceINR;
  const packaging = input.packagingCostINR;
  const codShare = input.codSharePct / 100;
  const prepaidShare = 1 - codShare;
  const parcelShipped = usesParcelCourier(input);
  const annualGross = price * input.expectedMonthlyUnits * 12;

  let outboundShipping = 0;
  let outboundNote = "No parcel shipping needed";
  let pgFee = 0;
  let pgNote = `${RAZORPAY_BENCHMARKS.source} (₹0 fee on direct UPI QR)`;
  let marketplaceFee = 0;
  let marketplaceLabel = "Platform fee + GST";
  let marketplaceNote = "No platform fee on this sales channel";
  let shippingCodGst = 0;
  let shippingCodGstNote = "No courier GST or COD fee on this channel";
  let cashLockup = 0;
  let rtoNoteSuffix = "two-way shipping + box + 10% damaged stock";

  const forwardWithGst =
    SHIPROCKET_BENCHMARKS.baseFreight500gINR * (1 + SHIPROCKET_BENCHMARKS.gstRate);
  let rtoLogisticsBase = parcelShipped
    ? forwardWithGst * 2 +
      SHIPROCKET_BENCHMARKS.rtoPackagingINR +
      SHIPROCKET_BENCHMARKS.rtoHandlingINR
    : SHIPROCKET_BENCHMARKS.rtoPackagingINR + SHIPROCKET_BENCHMARKS.rtoHandlingINR;

  if (input.channel === "amazon_in") {
    outboundNote = "Bundled inside Amazon.in Easy Ship weight fee";
    pgNote = "Included inside Amazon.in closing fee";
    if (price > 0) {
      const amz = computeAmazonFeesPerUnit(price, input.model, annualGross);
      marketplaceFee = amz.totalFeeWithGst;
      cashLockup = amz.cashLockup;
      marketplaceLabel = "Amazon.in fees + 18% GST";
      marketplaceNote = `${AMAZON_IN_BENCHMARKS.source} (${Math.round(amz.referralRate * 100)}% referral + ₹${amz.closingFee} closing + ₹${amz.weightHandling} weight + 18% GST)`;
    }
  } else if (input.channel === "flipkart") {
    outboundNote = "Bundled inside Flipkart zonal shipping fee (₹55)";
    pgNote = "Included inside Flipkart collection fee (₹15 prepaid / ₹25 COD)";
    if (price > 0) {
      const fk = computeFlipkartFeesPerUnit(
        price,
        input.model,
        input.codSharePct,
        annualGross
      );
      marketplaceFee = fk.totalFeeWithGst;
      cashLockup = fk.cashLockup;
      marketplaceLabel = "Flipkart fees + 18% GST";
      const fkFreightWithGst =
        FLIPKART_BENCHMARKS.zonalShippingINR * (1 + FLIPKART_BENCHMARKS.gstOnFeesRate);
      rtoLogisticsBase =
        fkFreightWithGst * 2 +
        SHIPROCKET_BENCHMARKS.rtoPackagingINR +
        SHIPROCKET_BENCHMARKS.rtoHandlingINR;
      marketplaceNote = `${FLIPKART_BENCHMARKS.source} (${Math.round(fk.commissionRate * 100)}% comm. + ₹${fk.fixedFeeINR} fixed + ₹${Math.round(fk.collectionFeeINR)} collection + ₹55 ship + 18% GST)`;
    }
  } else if (input.channel === "meesho") {
    outboundShipping = parcelShipped ? MEESHO_BENCHMARKS.forwardShippingINR : 0;
    outboundNote = parcelShipped
      ? `${MEESHO_BENCHMARKS.source} (₹60 forward shipping slab)`
      : "No courier needed for non-parcel offer";
    pgFee = 0;
    pgNote = "₹0 collection / gateway fee on Meesho";
    if (parcelShipped) {
      shippingCodGst = outboundShipping * MEESHO_BENCHMARKS.gstOnShippingRate;
      shippingCodGstNote = `${MEESHO_BENCHMARKS.source} (18% GST on ₹60 forward shipping; ₹0 COD fee)`;
      const returnRate = isApparelFashionModel(input.model)
        ? MEESHO_BENCHMARKS.apparelCustomerReturnRate
        : MEESHO_BENCHMARKS.generalCustomerReturnRate;
      marketplaceFee =
        returnRate *
        MEESHO_BENCHMARKS.customerReturnReverseShippingINR *
        (1 + MEESHO_BENCHMARKS.gstOnShippingRate);
      marketplaceLabel = "Meesho customer return reserve";
      marketplaceNote = `0% comm.; ${Math.round(returnRate * 100)}% delivered customer returns × ₹100 reverse + 18% GST`;
    } else {
      marketplaceLabel = "Meesho 0% commission";
      marketplaceNote = "0% commission and ₹0 collection fee";
    }
    rtoLogisticsBase = SHIPROCKET_BENCHMARKS.rtoPackagingINR;
    rtoNoteSuffix = "₹0 RTO courier return fee on Meesho (only box + 10% damaged stock)";
  } else if (input.channel === "ondc") {
    const isPhys = !isDigitalOrServiceModel(input.model);
    outboundShipping = isPhys ? ONDC_BENCHMARKS.physicalCourierINR : 0;
    outboundNote = isPhys
      ? `${ONDC_BENCHMARKS.source} (₹50 open-network courier)`
      : "No physical courier for digital/service delivery";
    if (isPhys) {
      shippingCodGst = outboundShipping * ONDC_BENCHMARKS.gstRate;
      shippingCodGstNote = "18% GST on ₹50 ONDC courier delivery";
    }
    pgFee = 0;
    pgNote = "Payment handling inside Buyer/Seller app fee";
    marketplaceFee =
      price * ONDC_BENCHMARKS.combinedAppRate * (1 + ONDC_BENCHMARKS.gstRate);
    marketplaceLabel = "ONDC apps (5% buyer + 2% seller) + 18% GST";
    marketplaceNote = `${ONDC_BENCHMARKS.source} (0% ONDC network fee + 7% Buyer/Seller app + 18% GST)`;
  } else if (input.channel === "quick_commerce") {
    outboundNote = "Fulfilled from Blinkit / Zepto / Instamart dark store";
    pgNote = "Settled monthly via quick-commerce trade payout";
    const tradePct = input.customTradeMarginPct;
    const tradeFee = price * (tradePct / 100);
    const adsAllowance = price * QUICK_COMMERCE_BENCHMARKS.inAppAdsAllowanceRate;
    marketplaceFee = tradeFee + adsAllowance;
    marketplaceLabel = `Quick Commerce (${Math.round(tradePct)}% + 12% ads)`;
    marketplaceNote = `${QUICK_COMMERCE_BENCHMARKS.rangeNote}; + 12% in-app ads allowance`;
    rtoNoteSuffix = "<2% dark-store damage/return allowance";
  } else if (input.channel === "food_aggregator") {
    outboundNote = "Delivered by Zomato / Swiggy rider";
    pgNote = "Included inside Zomato / Swiggy fee below";
    if (price > 0) {
      const agg = computeFoodAggregatorPayout(price, packaging);
      marketplaceFee = agg.totalFeeWithGstINR;
      marketplaceLabel = "Zomato / Swiggy fee + 18% GST";
      marketplaceNote = `${FOOD_AGGREGATOR_BENCHMARKS.source} (25% + 2% + 18% GST on ${formatInrSimple(agg.grossOrderINR)} -> ${formatInrSimple(agg.netPayoutINR)} / ${agg.netPayoutPct.toFixed(1)}% bank payout)`;
    }
  } else if (input.channel === "creator_platform") {
    outboundNote = "Instant digital or booking delivery (₹0 courier)";
    pgFee =
      price *
      CREATOR_PLATFORM_BENCHMARKS.inrGatewayRate *
      (1 + CREATOR_PLATFORM_BENCHMARKS.gstOnFeesRate);
    pgNote = `${CREATOR_PLATFORM_BENCHMARKS.source} (2% INR gateway + 18% GST = 2.36%)`;
    marketplaceFee =
      price *
      CREATOR_PLATFORM_BENCHMARKS.platformFeeRate *
      (1 + CREATOR_PLATFORM_BENCHMARKS.gstOnFeesRate);
    marketplaceLabel = "Creator platform (10% + 18% GST)";
    marketplaceNote = `${CREATOR_PLATFORM_BENCHMARKS.source} (10% Topmate/Cosmofeed/SuperProfile + 18% GST)`;
  } else if (input.channel === "b2b_institutional") {
    outboundNote = "Bulk college/corporate drop or buyer-paid freight";
    pgNote = "0% fee on Direct UPI / NEFT bank transfer";
    marketplaceLabel = "B2B institutional settlement";
    marketplaceNote = "0% platform commission and 0% COD return risk";
  } else {
    // Own website, Instagram DM, WhatsApp Business, Direct UPI, Campus offline
    if (parcelShipped) {
      outboundShipping = SHIPROCKET_BENCHMARKS.baseFreight500gINR;
      outboundNote = `${SHIPROCKET_BENCHMARKS.source} (₹45 base 500g freight)`;
      const forwardGst = outboundShipping * SHIPROCKET_BENCHMARKS.gstRate;
      const usesShiprocketCod =
        input.channel === "d2c_website" ||
        input.channel === "instagram_dm" ||
        input.channel === "whatsapp_business";
      const codCourierFeeWithGst = usesShiprocketCod
        ? codShare *
          Math.max(SHIPROCKET_BENCHMARKS.codMinFeeINR, price * SHIPROCKET_BENCHMARKS.codPctRate) *
          (1 + SHIPROCKET_BENCHMARKS.gstRate)
        : 0;
      shippingCodGst = forwardGst + codCourierFeeWithGst;
      shippingCodGstNote = usesShiprocketCod
        ? `${SHIPROCKET_BENCHMARKS.source} (18% freight GST + ₹36 or 2% COD fee with GST)`
        : `${SHIPROCKET_BENCHMARKS.source} (18% GST on ₹45 delivery freight)`;
    }

    if (input.channel === "d2c_website") {
      pgFee = price * prepaidShare * RAZORPAY_BENCHMARKS.pgEffectiveFeeRate;
      pgNote = `${RAZORPAY_BENCHMARKS.source} (2% + 18% GST = 2.36% on ${(prepaidShare * 100).toFixed(0)}% prepaid)`;
    } else if (input.channel === "whatsapp_business") {
      pgFee = price * prepaidShare * WHATSAPP_BUSINESS_BENCHMARKS.pgEffectiveFeeRate;
      pgNote = `${WHATSAPP_BUSINESS_BENCHMARKS.source} (₹0 app fee; 0% Direct UPI QR or 2.36% PG link)`;
    } else if (input.channel === "instagram_dm") {
      pgFee = 0;
      pgNote = `${RAZORPAY_BENCHMARKS.source} (₹0 fee via direct UPI QR on DMs)`;
    }
  }

  return {
    outboundShipping,
    outboundNote,
    pgFee,
    pgNote,
    marketplaceFee,
    marketplaceNote,
    marketplaceLabel,
    shippingCodGst,
    shippingCodGstNote,
    cashLockup,
    adGstMultiplier: input.gstRegistered ? 1 : 1 + META_ADS_BENCHMARKS.gstRate,
    rtoLogisticsBase,
    rtoNoteSuffix,
  };
}

interface UnitEconomicsSnapshot {
  naiveMarginPerUnitINR: number;
  trueMarginPerUnitINR: number;
  trueMarginPct: number;
  cashLockupPerUnitINR: number;
  totalHiddenCostPerUnitINR: number;
  breakEvenUnits: number | null;
  monthsToBreakEven: number;
  deliveredUnits: number;
  effectiveRtoRate: number;
  monthlyNetProfitINR: number;
  breakdown: CostBreakdownItem[];
}

function computeUnitEconomics(input: SanitizedVentureInput): UnitEconomicsSnapshot {
  const price = input.sellingPriceINR;
  const pct = (cost: number): number =>
    price > 0 ? round2((cost / price) * 100) : 0;

  const effectiveRtoRate = computeEffectiveRtoRate(input);
  const orderedUnits = input.expectedMonthlyUnits;
  const deliveredUnits = orderedUnits * (1 - effectiveRtoRate);
  const allocationDenominator = deliveredUnits > 0 ? deliveredUnits : 1;

  const rawMaterial = input.rawMaterialCostINR;
  const packaging = input.packagingCostINR;
  const profile = computeChannelOrderCostProfile(input);

  const outboundShipping = profile.outboundShipping;

  const rtoLoadedPerEvent =
    effectiveRtoRate > 0
      ? profile.rtoLogisticsBase + SHIPROCKET_BENCHMARKS.damagedCogsRate * rawMaterial
      : 0;

  const rtoLossPerDeliveredUnit =
    effectiveRtoRate > 0
      ? (effectiveRtoRate / (1 - effectiveRtoRate)) * rtoLoadedPerEvent
      : 0;

  const wastageCost = (input.wastagePct / 100) * (rawMaterial + packaging);

  const cacPerUnit =
    orderedUnits > 0 ? input.marketingSpendMonthlyINR / allocationDenominator : 0;
  const monthlyAdGst =
    !input.gstRegistered && input.marketingSpendMonthlyINR > 0
      ? input.marketingSpendMonthlyINR * META_ADS_BENCHMARKS.gstRate
      : 0;
  const adGstPerUnit = orderedUnits > 0 ? monthlyAdGst / allocationDenominator : 0;

  const fixedPerUnit =
    orderedUnits > 0 ? input.monthlyFixedCostINR / allocationDenominator : 0;
  const founderMonthlyCost =
    input.founderHoursMonthly * input.founderHourlyRateINR;
  const founderCostPerUnit =
    orderedUnits > 0 ? founderMonthlyCost / allocationDenominator : 0;

  const breakdown: CostBreakdownItem[] = [
    {
      key: "raw_material",
      label: "Product cost",
      category: "obvious",
      perUnitINR: round2(rawMaterial),
      pctOfPrice: pct(rawMaterial),
      sourceNote: "Cost to make or buy 1 unit",
    },
    {
      key: "packaging",
      label: "Packaging",
      category: "obvious",
      perUnitINR: round2(packaging),
      pctOfPrice: pct(packaging),
      sourceNote: "Box, bag, tape, and label per unit",
    },
    {
      key: "outbound_shipping",
      label: "Delivery shipping",
      category: "obvious",
      perUnitINR: round2(outboundShipping),
      pctOfPrice: pct(outboundShipping),
      sourceNote: profile.outboundNote,
    },
    {
      key: "pg_fee",
      label: "Online payment fee",
      category: "quiet",
      perUnitINR: round2(profile.pgFee),
      pctOfPrice: pct(profile.pgFee),
      sourceNote: profile.pgNote,
    },
    {
      key: "shipping_cod_gst",
      label: "Delivery GST & COD courier fee",
      category: "quiet",
      perUnitINR: round2(profile.shippingCodGst),
      pctOfPrice: pct(profile.shippingCodGst),
      sourceNote: profile.shippingCodGstNote,
    },
    {
      key: "marketplace_fee",
      label: profile.marketplaceLabel,
      category: "quiet",
      perUnitINR: round2(profile.marketplaceFee),
      pctOfPrice: pct(profile.marketplaceFee),
      sourceNote: profile.marketplaceNote,
    },
    {
      key: "rto_loss",
      label: "Returned-order losses",
      category: "quiet",
      perUnitINR: round2(rtoLossPerDeliveredUnit),
      pctOfPrice: pct(rtoLossPerDeliveredUnit),
      sourceNote: `${INDIA_RTO_BENCHMARKS.source} (${(effectiveRtoRate * 100).toFixed(1)}% return rate; ${profile.rtoNoteSuffix})`,
    },
    {
      key: "wastage",
      label: "Damaged or spoiled stock",
      category: "quiet",
      perUnitINR: round2(wastageCost),
      pctOfPrice: pct(wastageCost),
      sourceNote: `${input.wastagePct.toFixed(1)}% of product + packaging cost`,
    },
    {
      key: "cac",
      label: "Ad spend per order",
      category: "quiet",
      perUnitINR: round2(cacPerUnit),
      pctOfPrice: pct(cacPerUnit),
      sourceNote: "Monthly ad spend divided by delivered orders",
    },
    {
      key: "ad_gst",
      label: "GST on ads (18%, no tax credit)",
      category: "quiet",
      perUnitINR: round2(adGstPerUnit),
      pctOfPrice: pct(adGstPerUnit),
      sourceNote: input.gstRegistered
        ? `${META_ADS_BENCHMARKS.source} (₹0 extra cost when GST-registered)`
        : `${META_ADS_BENCHMARKS.source} (+18% GST billed on Meta/Instagram ads without GSTIN)`,
    },
    {
      key: "fixed_overhead",
      label: "Monthly fixed costs",
      category: "quiet",
      perUnitINR: round2(fixedPerUnit),
      pctOfPrice: pct(fixedPerUnit),
      sourceNote: "Rent, tools, and fixed costs divided by delivered orders",
    },
    {
      key: "founder_opportunity",
      label: "Value of your time",
      category: "quiet",
      perUnitINR: round2(founderCostPerUnit),
      pctOfPrice: pct(founderCostPerUnit),
      sourceNote: "Your monthly hours × hourly rate divided by delivered orders",
    },
  ];

  const obviousCost = rawMaterial + packaging + outboundShipping;
  const hiddenCost =
    profile.pgFee +
    profile.shippingCodGst +
    profile.marketplaceFee +
    rtoLossPerDeliveredUnit +
    wastageCost +
    cacPerUnit +
    adGstPerUnit +
    fixedPerUnit +
    founderCostPerUnit;

  const naiveMargin = price - obviousCost;
  const trueMargin = price - obviousCost - hiddenCost;
  const trueMarginPct = price > 0 ? (trueMargin / price) * 100 : 0;

  const variableCostPerUnit =
    obviousCost +
    profile.pgFee +
    profile.shippingCodGst +
    profile.marketplaceFee +
    rtoLossPerDeliveredUnit +
    wastageCost;
  const unitContribution = price - variableCostPerUnit;
  const orderedContributionPerUnit =
    (1 - effectiveRtoRate) * unitContribution;
  const monthlyCommitments =
    input.monthlyFixedCostINR +
    input.marketingSpendMonthlyINR +
    monthlyAdGst +
    founderMonthlyCost;

  let breakEvenUnits: number | null = null;
  let monthsToBreakEven = 0;
  if (orderedContributionPerUnit > 0) {
    if (monthlyCommitments <= 0) {
      breakEvenUnits = 0;
    } else {
      breakEvenUnits = Math.ceil(
        monthlyCommitments / orderedContributionPerUnit
      );
      if (orderedUnits > 0) {
        monthsToBreakEven = round2(breakEvenUnits / orderedUnits);
      }
    }
  }

  const monthlyNetProfitINR =
    deliveredUnits > 0
      ? deliveredUnits * unitContribution - monthlyCommitments
      : -monthlyCommitments;

  return {
    naiveMarginPerUnitINR: round2(naiveMargin),
    trueMarginPerUnitINR: round2(trueMargin),
    trueMarginPct: round2(trueMarginPct),
    cashLockupPerUnitINR: round2(profile.cashLockup),
    totalHiddenCostPerUnitINR: round2(hiddenCost),
    breakEvenUnits,
    monthsToBreakEven,
    deliveredUnits,
    effectiveRtoRate,
    monthlyNetProfitINR: round2(monthlyNetProfitINR),
    breakdown,
  };
}

function detectPriceCliff(input: SanitizedVentureInput): PriceCliffWarning {
  if (input.channel === "flipkart") {
    if (isApparelFashionModel(input.model) || input.sellingPriceINR <= 1000) {
      return {
        triggered: false,
        title: "No Flipkart Fee Jump",
        explanation: isApparelFashionModel(input.model)
          ? "Flipkart Fashion keeps 0% commission even above ₹1,000 (July 8, 2026 rule)."
          : "Price is ₹1,000 or less, keeping Flipkart commission at 0%.",
        suggestedPriceINR: input.sellingPriceINR,
        netGainPerUnitINR: 0,
      };
    }

    const annualGross = input.sellingPriceINR * input.expectedMonthlyUnits * 12;
    const fkCur = computeFlipkartFeesPerUnit(
      input.sellingPriceINR,
      input.model,
      input.codSharePct,
      annualGross
    );
    const fk999 = computeFlipkartFeesPerUnit(
      999,
      input.model,
      input.codSharePct,
      999 * input.expectedMonthlyUnits * 12
    );
    const netCur = input.sellingPriceINR - fkCur.totalFeeWithGst;
    const net999 = 999 - fk999.totalFeeWithGst;
    const netGain = net999 - netCur;
    if (netGain <= 0) {
      return {
        triggered: false,
        title: "Above Flipkart ₹1,000 Fee Jump",
        explanation: `At ${formatInrSimple(input.sellingPriceINR)}, the higher price outweighs Flipkart's 12% category commission vs ₹999.`,
        suggestedPriceINR: input.sellingPriceINR,
        netGainPerUnitINR: 0,
      };
    }
    return {
      triggered: true,
      title: "Flipkart ₹1,000 Fee Jump Detected",
      explanation: `Pricing at ${formatInrSimple(input.sellingPriceINR)} triggers a 12% commission + ₹45 fixed fee. Dropping to ₹999 keeps 0% commission and earns ${formatInrSimple(netGain)} MORE per order.`,
      suggestedPriceINR: 999,
      netGainPerUnitINR: round2(netGain),
    };
  }

  if (input.channel !== "amazon_in" || input.sellingPriceINR <= 1000) {
    return {
      triggered: false,
      title: "No Marketplace Fee Jump",
      explanation:
        input.channel === "amazon_in"
          ? "Price is ₹1,000 or less, keeping your Amazon.in referral fee at 0%."
          : "₹1,000 referral fee jump does not apply to this channel.",
      suggestedPriceINR: input.sellingPriceINR,
      netGainPerUnitINR: 0,
    };
  }

  const annualGrossCurrent = input.sellingPriceINR * input.expectedMonthlyUnits * 12;
  const currentAmz = computeAmazonFeesPerUnit(
    input.sellingPriceINR,
    input.model,
    annualGrossCurrent
  );
  const netAtCurrent = input.sellingPriceINR - currentAmz.totalFeeWithGst;

  const cliffPrice = AMAZON_IN_BENCHMARKS.priceCliffThresholdINR - 1; // ₹999
  const annualGrossCliff = cliffPrice * input.expectedMonthlyUnits * 12;
  const cliffAmz = computeAmazonFeesPerUnit(cliffPrice, input.model, annualGrossCliff);
  const netAt999 = cliffPrice - cliffAmz.totalFeeWithGst;

  const netGain = netAt999 - netAtCurrent;
  const triggered = netGain > 0;
  const pctLabel = Math.round(currentAmz.referralRate * 100);

  if (!triggered) {
    return {
      triggered: false,
      title: "Above ₹1,000 Fee Jump",
      explanation: `At ${formatInrSimple(input.sellingPriceINR)}, the higher price outweighs Amazon's ${pctLabel}% referral fee vs ₹999.`,
      suggestedPriceINR: input.sellingPriceINR,
      netGainPerUnitINR: 0,
    };
  }

  return {
    triggered: true,
    title: "Amazon.in ₹1,000 Fee Jump Detected",
    explanation: `Pricing at ${formatInrSimple(input.sellingPriceINR)} triggers a ${pctLabel}% Amazon fee and ₹${currentAmz.closingFee} closing fee. Dropping to ₹999 unlocks 0% referral fee and leaves ${formatInrSimple(netGain)} MORE per order.`,
    suggestedPriceINR: cliffPrice,
    netGainPerUnitINR: round2(netGain),
  };
}

function computeFragility(
  input: SanitizedVentureInput,
  baseTrueMargin: number
): FragilityFactor[] {
  const scenarios: Array<{
    variable: keyof SanitizedVentureInput;
    label: string;
    adverseDelta: number;
    favorableDelta: number;
  }> = [
    {
      variable: "returnRtoPct",
      label: "Returned Orders (±25%)",
      adverseDelta: 0.25,
      favorableDelta: -0.25,
    },
    {
      variable: "marketingSpendMonthlyINR",
      label: "Monthly Ads (±25%)",
      adverseDelta: 0.25,
      favorableDelta: -0.25,
    },
    {
      variable: "sellingPriceINR",
      label: "Selling Price (±25%)",
      adverseDelta: -0.25,
      favorableDelta: 0.25,
    },
    {
      variable: "rawMaterialCostINR",
      label: "Product Cost (±25%)",
      adverseDelta: 0.25,
      favorableDelta: -0.25,
    },
    {
      variable: "wastagePct",
      label: "Spoiled or Damaged Stock (±25%)",
      adverseDelta: 0.25,
      favorableDelta: -0.25,
    },
    {
      variable: "monthlyFixedCostINR",
      label: "Fixed Monthly Costs (±25%)",
      adverseDelta: 0.25,
      favorableDelta: -0.25,
    },
  ];

  const factors: FragilityFactor[] = scenarios.map((s) => {
    const baseVal = input[s.variable] as number;
    const adverseInput = sanitizeVentureInput({
      ...input,
      [s.variable]: baseVal * (1 + s.adverseDelta),
    });
    const favorableInput = sanitizeVentureInput({
      ...input,
      [s.variable]: baseVal * (1 + s.favorableDelta),
    });

    const downside = computeUnitEconomics(adverseInput).trueMarginPerUnitINR;
    const upside = computeUnitEconomics(favorableInput).trueMarginPerUnitINR;
    const swingINR = round2(Math.abs(upside - downside));

    let severity: FragilityFactor["severity"] = "moderate";
    if (
      swingINR >= Math.max(50, input.sellingPriceINR * 0.15) ||
      (downside < 0 && baseTrueMargin >= 0)
    ) {
      severity = "critical";
    } else if (swingINR >= Math.max(20, input.sellingPriceINR * 0.06)) {
      severity = "high";
    }

    return {
      variable: s.variable,
      label: s.label,
      baseProfitPerUnitINR: baseTrueMargin,
      downsideProfitPerUnitINR: downside,
      upsideProfitPerUnitINR: upside,
      swingINR,
      severity,
    };
  });

  factors.sort((a, b) => b.swingINR - a.swingINR);
  return factors;
}

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashInputSeed(input: SanitizedVentureInput): number {
  let h = 2166136261;
  const nums = [
    input.sellingPriceINR,
    input.rawMaterialCostINR,
    input.packagingCostINR,
    input.monthlyFixedCostINR,
    input.marketingSpendMonthlyINR,
    input.expectedMonthlyUnits,
    input.codSharePct,
    input.returnRtoPct,
    input.wastagePct,
    input.customTradeMarginPct,
  ];
  for (let i = 0; i < nums.length; i++) {
    h ^= Math.round(nums[i] * 100);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function runMonteCarlo(input: SanitizedVentureInput): MonteCarloResult {
  const trials = 2000;
  const rng = createSeededRng(hashInputSeed(input));
  const profits = new Float64Array(trials);

  const price = input.sellingPriceINR;
  const baseUnits = input.expectedMonthlyUnits;
  const baseCogs = input.rawMaterialCostINR;
  const packaging = input.packagingCostINR;
  const baseMarketing = input.marketingSpendMonthlyINR;
  const fixedCost = input.monthlyFixedCostINR;
  const founderCost = input.founderHoursMonthly * input.founderHourlyRateINR;
  const wastageRate = input.wastagePct / 100;

  const profile = computeChannelOrderCostProfile(input);

  let profitableCount = 0;
  let minProfit = Infinity;
  let maxProfit = -Infinity;

  for (let i = 0; i < trials; i++) {
    const u1 = Math.max(1e-7, rng());
    const u2 = rng();
    const r1 = Math.sqrt(-2 * Math.log(u1));
    const t1 = 2 * Math.PI * u2;
    const zDemand = r1 * Math.cos(t1);
    const zRto = r1 * Math.sin(t1);

    const u3 = Math.max(1e-7, rng());
    const u4 = rng();
    const r2 = Math.sqrt(-2 * Math.log(u3));
    const t2 = 2 * Math.PI * u4;
    const zCac = r2 * Math.cos(t2);
    const zCogs = r2 * Math.sin(t2);

    const simUnits = Math.max(0, baseUnits * (1 + 0.22 * zDemand));
    const simCogs = Math.max(0, baseCogs * (1 + 0.12 * zCogs));
    const simMarketing =
      Math.max(0, baseMarketing * (1 + 0.2 * zCac)) * profile.adGstMultiplier;

    const simCodRto = clamp((input.returnRtoPct / 100) * (1 + 0.25 * zRto), 0, 0.85);
    const effRto = computeEffectiveRtoRate(input, simCodRto);

    const delivered = simUnits * (1 - effRto);
    const rtoEvents = simUnits * effRto;
    const rtoLoadedPerEvent =
      effRto > 0
        ? profile.rtoLogisticsBase + SHIPROCKET_BENCHMARKS.damagedCogsRate * simCogs
        : 0;

    const wastagePerUnit = wastageRate * (simCogs + packaging);
    const variablePerDelivered =
      simCogs +
      packaging +
      profile.outboundShipping +
      profile.pgFee +
      profile.shippingCodGst +
      profile.marketplaceFee +
      wastagePerUnit;

    const monthlyProfit =
      delivered * (price - variablePerDelivered) -
      rtoEvents * rtoLoadedPerEvent -
      simMarketing -
      fixedCost -
      founderCost;

    profits[i] = monthlyProfit;
    if (monthlyProfit > 0) profitableCount++;
    if (monthlyProfit < minProfit) minProfit = monthlyProfit;
    if (monthlyProfit > maxProfit) maxProfit = monthlyProfit;
  }

  profits.sort();
  const p10 = profits[Math.floor(trials * 0.1)];
  const p50 = profits[Math.floor(trials * 0.5)];
  const p90 = profits[Math.floor(trials * 0.9)];

  const binCount = 12;
  const span = maxProfit - minProfit;
  const binWidth = span > 0 ? span / binCount : 100;
  const counts = new Int32Array(binCount);

  for (let i = 0; i < trials; i++) {
    let idx = span > 0 ? Math.floor((profits[i] - minProfit) / binWidth) : 0;
    if (idx >= binCount) idx = binCount - 1;
    if (idx < 0) idx = 0;
    counts[idx]++;
  }

  const histogram: MonteCarloHistogramBucket[] = [];
  for (let b = 0; b < binCount; b++) {
    histogram.push({
      bucketINR: Math.round(minProfit + (b + 0.5) * binWidth),
      count: counts[b],
    });
  }

  return {
    trials,
    profitProbabilityPct: round2((profitableCount / trials) * 100),
    p10MonthlyProfitINR: Math.round(p10),
    medianMonthlyProfitINR: Math.round(p50),
    p90MonthlyProfitINR: Math.round(p90),
    histogram,
  };
}

function computeReadiness(
  input: SanitizedVentureInput,
  econ: UnitEconomicsSnapshot,
  mc: MonteCarloResult,
  completedMilestones: number
): ReadinessBreakdown {
  const marginScore = round2(clamp((econ.trueMarginPct / 25) * 30, 0, 30));
  const resilienceScore = round2(clamp((mc.profitProbabilityPct / 100) * 25, 0, 25));

  const adSpendWithGst =
    input.marketingSpendMonthlyINR *
    (input.gstRegistered ? 1 : 1 + META_ADS_BENCHMARKS.gstRate);
  const monthlyCashOutflow =
    input.monthlyFixedCostINR +
    adSpendWithGst +
    input.expectedMonthlyUnits * (input.rawMaterialCostINR + input.packagingCostINR);
  const runwayMonths =
    monthlyCashOutflow > 0 ? input.startingCapitalINR / monthlyCashOutflow : 3;
  const runwayComponent = clamp(runwayMonths / 3, 0, 1) * 10;

  let breakEvenComponent = 0;
  if (econ.trueMarginPerUnitINR > 0 && econ.monthsToBreakEven > 0) {
    breakEvenComponent = clamp(1 - (econ.monthsToBreakEven - 1) / 11, 0, 1) * 10;
  } else if (econ.trueMarginPerUnitINR > 0 && econ.breakEvenUnits === 0) {
    breakEvenComponent = 10;
  }
  const runwayScore = round2(runwayComponent + breakEvenComponent);

  const validationScore = round2(clamp(completedMilestones / 8, 0, 1) * 25);

  const totalScore = Math.round(
    clamp(marginScore + resilienceScore + runwayScore + validationScore, 0, 100)
  );

  let grade: ReadinessBreakdown["grade"] = "Do Not Spend Yet";
  if (totalScore >= 70) {
    grade = "Ready to Spend";
  } else if (totalScore >= 45) {
    grade = "Fix Fragilities";
  }

  return {
    totalScore,
    marginScore,
    resilienceScore,
    runwayScore,
    validationScore,
    grade,
  };
}

function generateMentorFixes(
  input: SanitizedVentureInput,
  baseEcon: UnitEconomicsSnapshot,
  baseMc: MonteCarloResult,
  priceCliff: PriceCliffWarning
): MentorFix[] {
  const candidates: Array<{
    id: string;
    title: string;
    action: string;
    patchedFields: Partial<VentureInput>;
  }> = [];

  if (priceCliff.triggered) {
    const channelLabel = input.channel === "flipkart" ? "Flipkart" : "Amazon.in";
    const pctLabel =
      input.channel === "flipkart"
        ? 12
        : Math.round(getAmazonReferralRate(input.sellingPriceINR, input.model) * 100);
    candidates.push({
      id: "fix-price-cliff",
      title: `Drop Price to ₹999 (Save ₹${Math.round(priceCliff.netGainPerUnitINR)}/order)`,
      action:
        "Lower price from ₹" +
        Math.round(input.sellingPriceINR) +
        " to ₹999 so " +
        channelLabel +
        " charges 0% fee instead of " +
        pctLabel +
        "%.",
      patchedFields: { sellingPriceINR: 999 },
    });
  } else {
    const liftedPrice = Math.max(1, Math.round(input.sellingPriceINR * 1.1));
    candidates.push({
      id: "fix-value-pricing",
      title: "Raise Price by 10% with a Small Bonus",
      action:
        "Add a low-cost bonus (sticker or care note) and price at ₹" +
        liftedPrice +
        " to keep more profit per sale.",
      patchedFields: { sellingPriceINR: liftedPrice },
    });
  }

  if (input.codSharePct > 0) {
    const newCod = Math.max(0, input.codSharePct - 35);
    candidates.push({
      id: "fix-cod-to-upi",
      title: "Move 35% of COD Orders to Prepaid UPI",
      action:
        "Offer ₹30–₹50 off for paying online via UPI to cut Cash on Delivery from " +
        input.codSharePct +
        "% to " +
        newCod +
        "%.",
      patchedFields: { codSharePct: newCod },
    });
  } else {
    const reducedWastage = round2(Math.max(0, input.wastagePct * 0.5));
    candidates.push({
      id: "fix-wastage-lean",
      title: "Cut Stock Waste in Half with Small Batches",
      action:
        "Make items to order in small batches to cut spoiled/damaged stock from " +
        input.wastagePct +
        "% to " +
        reducedWastage +
        "%.",
      patchedFields: { wastagePct: reducedWastage },
    });
  }

  const halvedMarketing = Math.round(input.marketingSpendMonthlyINR * 0.5);
  candidates.push({
    id: "fix-campus-cac",
    title: "Cut Paid Ads 50% Using Campus Referrals",
    action:
      "Use hostel WhatsApp groups and student referrals instead of paid ads to lower ad spend to ₹" +
      halvedMarketing +
      "/mo.",
    patchedFields: { marketingSpendMonthlyINR: halvedMarketing },
  });

  return candidates.map((c) => {
    const patchedInput = sanitizeVentureInput({ ...input, ...c.patchedFields });
    const patchedEcon = computeUnitEconomics(patchedInput);
    const patchedMc = runMonteCarlo(patchedInput);
    return {
      id: c.id,
      title: c.title,
      action: c.action,
      patchedFields: c.patchedFields,
      projectedMarginGainINR: round2(
        patchedEcon.trueMarginPerUnitINR - baseEcon.trueMarginPerUnitINR
      ),
      projectedSurvivalGainPct: round2(
        patchedMc.profitProbabilityPct - baseMc.profitProbabilityPct
      ),
    };
  });
}

export function evaluateQuickEconomics(input: VentureInput): {
  naiveMarginPerUnitINR: number;
  trueMarginPerUnitINR: number;
  trueMarginPct: number;
  cashLockupPerUnitINR: number;
  breakEvenUnits: number | null;
  monthsToBreakEven: number;
  totalHiddenCostPerUnitINR: number;
  monthlyNetProfitINR: number;
  effectiveRtoRate: number;
} {
  const clean = sanitizeVentureInput(input);
  const econ = computeUnitEconomics(clean);
  return {
    naiveMarginPerUnitINR: econ.naiveMarginPerUnitINR,
    trueMarginPerUnitINR: econ.trueMarginPerUnitINR,
    trueMarginPct: econ.trueMarginPct,
    cashLockupPerUnitINR: econ.cashLockupPerUnitINR,
    breakEvenUnits: econ.breakEvenUnits,
    monthsToBreakEven: econ.monthsToBreakEven,
    totalHiddenCostPerUnitINR: econ.totalHiddenCostPerUnitINR,
    monthlyNetProfitINR: econ.monthlyNetProfitINR,
    effectiveRtoRate: econ.effectiveRtoRate,
  };
}

export function runSimulation(
  input: VentureInput,
  completedMilestones = 0
): SimulationResult {
  const clean = sanitizeVentureInput(input);
  const econ = computeUnitEconomics(clean);
  const priceCliff = detectPriceCliff(clean);
  const fragility = computeFragility(clean, econ.trueMarginPerUnitINR);
  const monteCarlo = runMonteCarlo(clean);
  const mentorFixes = generateMentorFixes(clean, econ, monteCarlo, priceCliff);
  const readiness = computeReadiness(clean, econ, monteCarlo, completedMilestones);

  return {
    naiveMarginPerUnitINR: econ.naiveMarginPerUnitINR,
    trueMarginPerUnitINR: econ.trueMarginPerUnitINR,
    trueMarginPct: econ.trueMarginPct,
    cashLockupPerUnitINR: econ.cashLockupPerUnitINR,
    breakEvenUnits: econ.breakEvenUnits,
    monthsToBreakEven: econ.monthsToBreakEven,
    totalHiddenCostPerUnitINR: econ.totalHiddenCostPerUnitINR,
    breakdown: econ.breakdown,
    fragility,
    monteCarlo,
    priceCliff,
    mentorFixes,
    readiness,
  };
}
