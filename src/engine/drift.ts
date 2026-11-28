import type {
  DriftStatus,
  MilestoneItem,
  SpendLogEntry,
  VentureInput,
} from "@/types/contracts";
import { isDigitalOrServiceModel } from "./simulator";
import { sanitizeIdeaDescription } from "./validation";

function finiteNonNeg(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function round2(n: number): number {
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}

export function computeDrift(
  logs: SpendLogEntry[],
  plannedMonthlySpendINR: number,
  currentDay: number
): DriftStatus {
  let totalSpentINR = 0;
  let totalEarnedINR = 0;

  for (const entry of logs) {
    const amt = finiteNonNeg(entry.amountINR);
    if (entry.type === "spend") {
      totalSpentINR += amt;
    } else if (entry.type === "revenue") {
      totalEarnedINR += amt;
    }
  }

  totalSpentINR = round2(totalSpentINR);
  totalEarnedINR = round2(totalEarnedINR);

  const safePlannedMonthly = finiteNonNeg(plannedMonthlySpendINR);
  const clampedDay = Math.min(30, Math.max(1, Number.isFinite(currentDay) ? currentDay : 1));
  const proRatedBudget = round2((safePlannedMonthly * clampedDay) / 30);

  let driftPct = 0;
  if (proRatedBudget > 0) {
    driftPct = round2(((totalSpentINR - proRatedBudget) / proRatedBudget) * 100);
  } else if (totalSpentINR > 0) {
    driftPct = 100;
  }

  let status: DriftStatus["status"] = "safe";
  let alertMessage = `Spent ₹${totalSpentINR} so far — on track with your Day-${clampedDay} plan (₹${proRatedBudget}).`;
  let nextAction = "Keep logging every rupee you spend and focus on talking to real buyers.";

  const overRedlineThreshold =
    proRatedBudget > 0
      ? totalSpentINR > 1.3 * proRatedBudget
      : totalSpentINR > 0;

  if (overRedlineThreshold && totalEarnedINR <= 0) {
    status = "redline";
    alertMessage = `Overspending Alert: Spent ₹${totalSpentINR} with ₹0 in sales (above your Day-${clampedDay} limit of ₹${proRatedBudget}).`;
    nextAction =
      "Stop ads and extra spending right now. Collect 3 paid pre-orders via UPI QR before spending another rupee.";
  } else if (overRedlineThreshold || driftPct > 30) {
    status = "redline";
    alertMessage = `Overspending Alert: Spending is ${driftPct.toFixed(1)}% above your Day-${clampedDay} plan (₹${proRatedBudget}).`;
    nextAction =
      "Pause restocking and paid ads until weekly sales cover your weekly costs.";
  } else if (driftPct > 10 || (totalSpentINR > 0 && clampedDay >= 14 && totalEarnedINR <= 0)) {
    status = "watch";
    alertMessage =
      totalEarnedINR <= 0
        ? `Spending Watch: Day ${clampedDay} reached with ₹${totalSpentINR} spent and ₹0 in sales.`
        : `Spending Watch: Spending is ${driftPct.toFixed(1)}% above your Day-${clampedDay} plan (₹${proRatedBudget}).`;
    nextAction =
      "Sell directly to hostel and campus buyers this week before spending on boxes or ad boosts.";
  }

  return {
    status,
    totalSpentINR,
    totalEarnedINR,
    plannedSpendINR: proRatedBudget,
    driftPct,
    alertMessage,
    nextAction,
  };
}

export function generateFirstSaleRoadmap(input: VentureInput): MilestoneItem[] {
  const price = Math.max(0, Math.round(Number.isFinite(input.sellingPriceINR) ? input.sellingPriceINR : 0));
  const ventureName = input.name.trim() || "your venture";
  const ideaSnippet = input.ideaDescription
    ? sanitizeIdeaDescription(input.ideaDescription).slice(0, 70)
    : "";
  const customSteps = (input.customFirstSteps ?? []).map((s) => s.trim()).filter(Boolean);

  const isDigital = isDigitalOrServiceModel(input.model);
  const isDirectUpi = input.channel === "direct_upi";
  const isCampusOffline = input.channel === "campus_offline";
  const isFoodApp = input.channel === "food_aggregator";
  const isQcom = input.channel === "quick_commerce";
  const isCreator = input.channel === "creator_platform";
  const isB2b = input.channel === "b2b_institutional";
  const isMeesho = input.channel === "meesho";

  const usesCourierShipping =
    !isDigital &&
    !isDirectUpi &&
    !isCampusOffline &&
    !isFoodApp &&
    !isQcom &&
    !isCreator &&
    !isB2b;

  const channelLabelMap: Record<VentureInput["channel"], string> = {
    amazon_in: "Amazon.in / direct UPI pre-test",
    flipkart: "Flipkart listing (or direct UPI pre-test)",
    meesho: "Meesho supplier catalog (0% commission)",
    ondc: "ONDC buyer app listing + direct UPI",
    quick_commerce: "Blinkit / Zepto sample pitch pack",
    d2c_website: "your website + UPI checkout",
    instagram_dm: "Instagram DMs + UPI QR",
    whatsapp_business: "WhatsApp Business catalog + UPI",
    food_aggregator: "Zomato / Swiggy menu + hostel UPI",
    creator_platform: "Topmate / Cosmofeed / SuperProfile link",
    direct_upi: "Direct UPI QR + WhatsApp",
    campus_offline: "Campus table / stall",
    b2b_institutional: "College / corporate bulk proposal",
  };
  const channelLabel = channelLabelMap[input.channel] ?? "Direct UPI QR";

  const step1Custom = customSteps[0] ? ` (${customSteps[0]})` : "";
  const step2Custom = customSteps[1] ? ` (${customSteps[1]})` : "";
  const step3Custom = customSteps[2] ? ` (${customSteps[2]})` : "";
  const step4Custom = customSteps[3] ? ` (${customSteps[3]})` : "";

  const week3Fulfillment: MilestoneItem = isDigital
    ? {
        id: "ms-w3-1",
        week: 3,
        title: `Sign up 10 paid beta users & track delivery costs${step3Custom}`,
        proofRequired: "10 paid user receipts + actual monthly tool or time cost",
        targetCostINR: Math.round(Math.max(0, input.rawMaterialCostINR * 10)),
        completed: false,
      }
    : isFoodApp
      ? {
          id: "ms-w3-1",
          week: 3,
          title: `Deliver first 5 meals & check real payout after app fees${step3Custom}`,
          proofRequired: "5 order payouts showing Zomato/Swiggy deductions + box cost",
          targetCostINR: Math.round(Math.max(0, (input.rawMaterialCostINR + input.packagingCostINR) * 5)),
          completed: false,
        }
      : isCreator
        ? {
            id: "ms-w3-1",
            week: 3,
            title: `Deliver first 5 bookings/downloads & verify bank payout${step3Custom}`,
            proofRequired: "5 completed orders showing ~85.8% net payout after fees",
            targetCostINR: 0,
            completed: false,
          }
        : isQcom
          ? {
              id: "ms-w3-1",
              week: 3,
              title: `Test 20-pack shelf sell-through before dark-store onboarding${step3Custom}`,
              proofRequired: "20 local unit sales + signed buyer quote / margin sheet",
              targetCostINR: Math.round(Math.max(0, (input.rawMaterialCostINR + input.packagingCostINR) * 20)),
              completed: false,
            }
          : isB2b
            ? {
                id: "ms-w3-1",
                week: 3,
                title: `Deliver first bulk sample batch & get written PO/advance${step3Custom}`,
                proofRequired: "50% UPI/NEFT advance receipt + signed delivery challan",
                targetCostINR: Math.round(Math.max(0, (input.rawMaterialCostINR + input.packagingCostINR) * 10)),
                completed: false,
              }
            : isDirectUpi
              ? {
                  id: "ms-w3-1",
                  week: 3,
                  title: `Deliver first 5 direct UPI orders & track local costs${step3Custom}`,
                  proofRequired: "5 UPI payment IDs + actual box and delivery receipts",
                  targetCostINR: Math.round(Math.max(0, (input.rawMaterialCostINR + input.packagingCostINR) * 5)),
                  completed: false,
                }
              : isCampusOffline
                ? {
                    id: "ms-w3-1",
                    week: 3,
                    title: `Run 1 campus pop-up table & make 5 spot sales${step3Custom}`,
                    proofRequired: "5 spot payment receipts + actual stall and packaging cost log",
                    targetCostINR: Math.round(Math.max(0, (input.rawMaterialCostINR + input.packagingCostINR) * 5)),
                    completed: false,
                  }
                : {
                    id: "ms-w3-1",
                    week: 3,
                    title: `Deliver first 5 orders & track real shipping + box costs${step3Custom}`,
                    proofRequired: "5 delivery confirmations + actual courier/packaging receipts",
                    targetCostINR: Math.round(Math.max(0, (input.rawMaterialCostINR + input.packagingCostINR) * 5)),
                    completed: false,
                  };

  const week3Audit: MilestoneItem = isDigital
    ? {
        id: "ms-w3-2",
        week: 3,
        title: "Check trial-to-paid UPI signups & Day-7 repeat use",
        proofRequired: "Log showing >= 20% paid signups and weekly repeat customers",
        targetCostINR: 0,
        completed: false,
      }
    : isFoodApp
      ? {
          id: "ms-w3-2",
          week: 3,
          title: "Compare app payout (~68%) vs direct hostel UPI repeats",
          proofRequired: "Order log comparing app bank settlements vs direct WhatsApp repeats",
          targetCostINR: 0,
          completed: false,
        }
      : isMeesho
        ? {
            id: "ms-w3-2",
            week: 3,
            title: "Track delivered customer returns vs ₹0-fee RTO rate",
            proofRequired: "Supplier panel log checking 6–10% customer return reverse fees",
            targetCostINR: 0,
            completed: false,
          }
        : isDirectUpi
          ? {
              id: "ms-w3-2",
              week: 3,
              title: "Check repeat WhatsApp orders & instant UPI payments",
              proofRequired: "Order log showing 100% UPI QR payments and zero unpaid dues",
              targetCostINR: 0,
              completed: false,
            }
          : isCampusOffline
            ? {
                id: "ms-w3-2",
                week: 3,
                title: "Count stall visitors vs buyers & leftover stock",
                proofRequired: "Tally sheet of visitors vs buyers plus unsold/spoiled count",
                targetCostINR: 0,
                completed: false,
              }
            : {
                id: "ms-w3-2",
                week: 3,
                title: usesCourierShipping
                  ? "Compare COD vs Prepaid UPI share & returned packages"
                  : "Check repeat buyers & delivery speed",
                proofRequired: "Order log showing prepaid UPI share and realized settlement",
                targetCostINR: 0,
                completed: false,
              };

  return [
    {
      id: "ms-w1-1",
      week: 1,
      title: `Talk to 15 potential buyers for ${ventureName}${step1Custom}`,
      proofRequired: ideaSnippet
        ? `15 buyer notes validating "${ideaSnippet}" + price they would pay`
        : "15 quick buyer notes + price they would actually pay",
      targetCostINR: 0,
      completed: false,
    },
    {
      id: "ms-w1-2",
      week: 1,
      title: isDigital
        ? `Build a 3-screen clickable mockup / offer${step2Custom}`
        : `Make or buy 3 sample units (no bulk order yet)${step2Custom}`,
      proofRequired: isDigital
        ? "Shareable mockup link tested with 5 real prospects"
        : "Photos + supplier price quote for 3 sample units",
      targetCostINR: isDigital ? 0 : Math.min(1500, Math.round(Math.max(300, input.rawMaterialCostINR * 3))),
      completed: false,
    },
    {
      id: "ms-w2-1",
      week: 2,
      title: `Share ₹${price} offer card via ${channelLabel}`,
      proofRequired: "Live product card / WhatsApp catalog with clear ₹ price & UPI QR",
      targetCostINR: 0,
      completed: false,
    },
    {
      id: "ms-w2-2",
      week: 2,
      title: "Get 3 paid orders from non-friends (First Rupee)",
      proofRequired: "3 real UPI payment screenshots outside your friend group",
      targetCostINR: 0,
      completed: false,
    },
    week3Fulfillment,
    week3Audit,
    {
      id: "ms-w4-1",
      week: 4,
      title: `Run 1 buyer referral loop with existing customers${step4Custom}`,
      proofRequired: "At least 2 repeat or referred orders logged",
      targetCostINR: Math.min(500, Math.round(price * 0.1 * 5)),
      completed: false,
    },
    {
      id: "ms-w4-2",
      week: 4,
      title: "Review Month-1 spending & confirm real profit > ₹0",
      proofRequired: "Updated Spend log showing real profit per order > ₹0",
      targetCostINR: 0,
      completed: false,
    },
  ];
}
