import type {
  DriftStatus,
  MilestoneItem,
  SpendLogEntry,
  VentureInput,
} from "@/types/contracts";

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
  const isDigital = input.model === "campus_saas";
  const isDirectUpi = input.channel === "direct_upi";
  const isCampusOffline = input.channel === "campus_offline";
  const isFoodApp = input.channel === "food_aggregator";
  const usesCourierShipping =
    !isDigital &&
    !isDirectUpi &&
    !isCampusOffline &&
    !isFoodApp;

  const channelLabel =
    input.channel === "amazon_in"
      ? "Amazon.in / direct UPI pre-test"
      : input.channel === "d2c_website"
        ? "your website + UPI checkout"
        : input.channel === "instagram_dm"
          ? "Instagram DMs + UPI QR"
          : isFoodApp
            ? "Zomato / Swiggy menu (plus direct hostel UPI)"
            : isCampusOffline
              ? "Campus table / stall"
              : "Direct UPI QR + WhatsApp";

  const week3Fulfillment: MilestoneItem = isDigital
    ? {
        id: "ms-w3-1",
        week: 3,
        title: "Sign up 10 paid beta users & track hosting costs",
        proofRequired: "10 paid user receipts + actual monthly tool/hosting invoice",
        targetCostINR: Math.round(Math.max(0, input.rawMaterialCostINR * 10)),
        completed: false,
      }
    : isFoodApp
      ? {
          id: "ms-w3-1",
          week: 3,
          title: "Deliver first 5 meals & check real payout after app fees",
          proofRequired: "5 order payouts showing Zomato/Swiggy deductions + container cost",
          targetCostINR: Math.round(Math.max(0, (input.rawMaterialCostINR + input.packagingCostINR) * 5)),
          completed: false,
        }
      : isDirectUpi
        ? {
            id: "ms-w3-1",
            week: 3,
            title: "Deliver first 5 direct UPI orders & track local costs",
            proofRequired: "5 UPI payment IDs + actual box and delivery receipts",
            targetCostINR: Math.round(Math.max(0, (input.rawMaterialCostINR + input.packagingCostINR) * 5)),
            completed: false,
          }
        : isCampusOffline
          ? {
              id: "ms-w3-1",
              week: 3,
              title: "Run 1 campus pop-up table & make 5 spot sales",
              proofRequired: "5 spot payment receipts + actual stall and packaging cost log",
              targetCostINR: Math.round(Math.max(0, (input.rawMaterialCostINR + input.packagingCostINR) * 5)),
              completed: false,
            }
          : {
              id: "ms-w3-1",
              week: 3,
              title: "Deliver first 5 orders & track real shipping + box costs",
              proofRequired: "5 delivery confirmations + actual courier/packaging receipts",
              targetCostINR: Math.round(Math.max(0, (input.rawMaterialCostINR + input.packagingCostINR) * 5)),
              completed: false,
            };

  const week3Audit: MilestoneItem = isDigital
    ? {
        id: "ms-w3-2",
        week: 3,
        title: "Check trial-to-paid UPI signups & Day-7 repeat use",
        proofRequired: "Log showing >= 20% paid signups and weekly active users",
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
                : "Check prepaid payments & delivery issues",
              proofRequired: "Order log showing at least 60% prepaid UPI orders",
              targetCostINR: 0,
              completed: false,
            };

  return [
    {
      id: "ms-w1-1",
      week: 1,
      title: `Talk to 15 potential campus buyers for ${ventureName}`,
      proofRequired: "15 quick buyer notes + price they would actually pay",
      targetCostINR: 0,
      completed: false,
    },
    {
      id: "ms-w1-2",
      week: 1,
      title: isDigital
        ? "Build a 3-screen clickable mockup"
        : "Make or buy 3 sample units (no bulk order yet)",
      proofRequired: isDigital
        ? "Shareable mockup link tested with 5 classmates"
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
      title: "Ask happy buyers to refer 1 friend with a small perk",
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
