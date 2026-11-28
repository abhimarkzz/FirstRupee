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
  let alertMessage = `Spend ₹${totalSpentINR} is within your Day-${clampedDay} pro-rated budget (₹${proRatedBudget}).`;
  let nextAction = "Keep logging every rupee spent and focus on your next customer conversation.";

  const overRedlineThreshold =
    proRatedBudget > 0
      ? totalSpentINR > 1.3 * proRatedBudget
      : totalSpentINR > 0;

  if (overRedlineThreshold && totalEarnedINR <= 0) {
    status = "redline";
    alertMessage = `REDLINE: Spent ₹${totalSpentINR} (>1.3x Day-${clampedDay} budget of ₹${proRatedBudget}) with ₹0 revenue.`;
    nextAction =
      "Freeze all discretionary & ad spend immediately. Collect 3 paid pre-orders via UPI QR before spending another rupee.";
  } else if (overRedlineThreshold || driftPct > 30) {
    status = "redline";
    alertMessage = `REDLINE: Spend is ${driftPct.toFixed(1)}% above your Day-${clampedDay} pro-rated plan (₹${proRatedBudget}).`;
    nextAction =
      "Pause inventory restocking and paid ads until weekly revenue covers current variable burn.";
  } else if (driftPct > 10 || (totalSpentINR > 0 && clampedDay >= 14 && totalEarnedINR <= 0)) {
    status = "watch";
    alertMessage =
      totalEarnedINR <= 0
        ? `WATCH: Day ${clampedDay} reached with ₹${totalSpentINR} spent and ₹0 revenue.`
        : `WATCH: Spend is ${driftPct.toFixed(1)}% above pro-rated plan (₹${proRatedBudget}).`;
    nextAction =
      "Shift outreach to direct hostel/campus buyers this week and avoid non-essential packaging or ad boosts.";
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
  const usesCourierShipping =
    !isDigital &&
    !isDirectUpi &&
    !isCampusOffline;

  const channelLabel =
    input.channel === "amazon_in"
      ? "Amazon.in / direct UPI pre-test"
      : input.channel === "d2c_website"
        ? "D2C landing page + UPI checkout"
        : input.channel === "instagram_dm"
          ? "Instagram DM + UPI QR"
          : isCampusOffline
            ? "Campus stall / hostel table"
            : "Direct UPI QR + WhatsApp";

  const week3Fulfillment: MilestoneItem = isDigital
    ? {
        id: "ms-w3-1",
        week: 3,
        title: "Onboard first 10 paid beta users & log API/infra cost",
        proofRequired: "10 active user logs + actual per-user infra invoice",
        targetCostINR: Math.round(Math.max(0, input.rawMaterialCostINR * 10)),
        completed: false,
      }
    : isDirectUpi
      ? {
          id: "ms-w3-1",
          week: 3,
          title: "Fulfill first 5 direct UPI orders & track local handoff cost",
          proofRequired: "5 UPI transaction IDs + actual packaging and handoff receipts",
          targetCostINR: Math.round(Math.max(0, (input.rawMaterialCostINR + input.packagingCostINR) * 5)),
          completed: false,
        }
      : isCampusOffline
        ? {
            id: "ms-w3-1",
            week: 3,
            title: "Run 1 campus pop-up table & fulfill first 5 spot sales",
            proofRequired: "5 spot payment receipts + actual stall and packaging cost log",
            targetCostINR: Math.round(Math.max(0, (input.rawMaterialCostINR + input.packagingCostINR) * 5)),
            completed: false,
          }
        : {
            id: "ms-w3-1",
            week: 3,
            title: "Fulfill first 5 orders & measure real packaging/shipping cost",
            proofRequired: "5 delivery confirmations + actual courier/packaging receipts",
            targetCostINR: Math.round(Math.max(0, (input.rawMaterialCostINR + input.packagingCostINR) * 5)),
            completed: false,
          };

  const week3Audit: MilestoneItem = isDigital
    ? {
        id: "ms-w3-2",
        week: 3,
        title: "Audit trial-to-paid UPI conversion & Day-7 retention",
        proofRequired: "Conversion log showing >= 20% trial-to-paid and weekly active usage",
        targetCostINR: 0,
        completed: false,
      }
    : isDirectUpi
      ? {
          id: "ms-w3-2",
          week: 3,
          title: "Audit repeat WhatsApp orders & instant UPI settlement",
          proofRequired: "Order log showing 100% UPI QR settlement and zero unpaid holds",
          targetCostINR: 0,
          completed: false,
        }
      : isCampusOffline
        ? {
            id: "ms-w3-2",
            week: 3,
            title: "Audit booth footfall-to-buyer conversion & leftover stock",
            proofRequired: "Tally sheet of visitors vs buyers plus unsold/spoilage count",
            targetCostINR: 0,
            completed: false,
          }
        : {
            id: "ms-w3-2",
            week: 3,
            title: usesCourierShipping
              ? "Audit COD vs Prepaid UPI conversion & RTO friction"
              : "Audit prepaid conversion & fulfillment friction",
            proofRequired: "Conversion log showing prepaid share >= 60% on initial batch",
            targetCostINR: 0,
            completed: false,
          };

  return [
    {
      id: "ms-w1-1",
      week: 1,
      title: `Interview 15 target campus buyers for ${ventureName}`,
      proofRequired: "15 timestamped buyer pain-point notes + willingness-to-pay quotes",
      targetCostINR: 0,
      completed: false,
    },
    {
      id: "ms-w1-2",
      week: 1,
      title: isDigital
        ? "Build clickable 3-screen Figma/Notion prototype"
        : "Source 3 sample units (zero bulk MOQ)",
      proofRequired: isDigital
        ? "Shareable prototype link tested with 5 classmates"
        : "Photos + supplier quote sheet for 3 sample units",
      targetCostINR: isDigital ? 0 : Math.min(1500, Math.round(Math.max(300, input.rawMaterialCostINR * 3))),
      completed: false,
    },
    {
      id: "ms-w2-1",
      week: 2,
      title: `Publish ₹${price} offer sheet via ${channelLabel}`,
      proofRequired: "Live product card / WhatsApp catalog with clear ₹ price & UPI QR",
      targetCostINR: 0,
      completed: false,
    },
    {
      id: "ms-w2-2",
      week: 2,
      title: "Secure 3 non-friend paid pre-orders (First Rupee)",
      proofRequired: "3 verified UPI payment screenshots from outside your friend circle",
      targetCostINR: 0,
      completed: false,
    },
    week3Fulfillment,
    week3Audit,
    {
      id: "ms-w4-1",
      week: 4,
      title: "Run 1 zero-budget campus referral loop",
      proofRequired: "At least 2 repeat or referred orders tracked via referral code",
      targetCostINR: Math.min(500, Math.round(price * 0.1 * 5)),
      completed: false,
    },
    {
      id: "ms-w4-2",
      week: 4,
      title: "Close Month-1 ledger & verify positive unit contribution",
      proofRequired: "Reconciled Spend log ledger proving realized unit margin > ₹0",
      targetCostINR: 0,
      completed: false,
    },
  ];
}
