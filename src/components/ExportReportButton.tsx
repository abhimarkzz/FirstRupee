"use client";

import { Download, Printer } from "lucide-react";
import type { SimulationResult, VentureInput } from "@/types/contracts";

function csvCell(value: string | number | boolean | null): string {
  const raw = value === null ? "Unreachable" : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildSimulationReportCsv(input: VentureInput, result: SimulationResult): string {
  const lines: string[] = [];
  const pushRow = (cells: Array<string | number | boolean | null>) => {
    lines.push(cells.map(csvCell).join(","));
  };

  pushRow(["FirstRupee Profit Report"]);
  pushRow(["Idea Name", input.name]);
  pushRow(["Business Type", input.model]);
  pushRow(["Sales Channel", input.channel]);
  pushRow(["Selling Price (INR)", input.sellingPriceINR]);
  pushRow(["Planned Orders / Month", input.expectedMonthlyUnits]);
  pushRow(["Starting Cash (INR)", input.startingCapitalINR]);
  pushRow(["Expected Profit / Order (INR)", result.naiveMarginPerUnitINR]);
  pushRow(["Real Profit / Order (INR)", result.trueMarginPerUnitINR]);
  pushRow(["Real Profit (%)", result.trueMarginPct]);
  pushRow(["Hidden Costs / Order (INR)", result.totalHiddenCostPerUnitINR]);
  pushRow(["Amazon Refundable Tax Credit Held / Order (INR)", result.cashLockupPerUnitINR]);
  pushRow(["Sales to Break Even / Month", result.breakEvenUnits]);
  pushRow(["Probabilistic Chance of Profit (%)", result.monteCarlo.profitProbabilityPct]);
  pushRow(["Normal Month Profit (INR)", result.monteCarlo.medianMonthlyProfitINR]);
  pushRow(["Readiness Score", `${result.readiness.totalScore}/100 (${result.readiness.grade})`]);
  pushRow(["Amazon Fee Jump Triggered", result.priceCliff.triggered ? `Yes (Try INR ${result.priceCliff.suggestedPriceINR})` : "No"]);
  lines.push("");

  pushRow(["Cost Breakdown per Order (2026 Rate Cards)"]);
  pushRow(["Category", "Item", "Per Order (INR)", "% of Price", "Rate-Card Note"]);
  for (const item of result.breakdown) {
    pushRow([item.category, item.label, item.perUnitINR, item.pctOfPrice, item.sourceNote]);
  }
  lines.push("");

  pushRow(["Profit Sensitivity (±25% shift)"]);
  pushRow(["Factor", "Worst-Case Profit/Order (INR)", "Best-Case Profit/Order (INR)", "Total Swing (INR)", "Risk"]);
  for (const f of result.fragility) {
    pushRow([f.label, f.downsideProfitPerUnitINR, f.upsideProfitPerUnitINR, f.swingINR, f.severity]);
  }

  return lines.join("\r\n");
}

export function ExportReportButton({ input, result }: { input: VentureInput; result: SimulationResult }) {
  function handleCsvDownload() {
    const csv = buildSimulationReportCsv(input, result);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const slug =
      input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "venture";

    const a = document.createElement("a");
    a.href = url;
    a.download = `firstrupee-${slug}-report.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className="no-print flex flex-1 flex-wrap items-center gap-2 sm:flex-none">
      <button
        type="button"
        className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.10] bg-[#161925]/90 px-4 text-sm font-medium whitespace-nowrap text-[#D1D5DB] transition-colors hover:border-white/[0.20] hover:bg-[#1E2232] hover:text-white sm:flex-none"
        onClick={handleCsvDownload}
      >
        <Download size={16} aria-hidden="true" /> Export CSV
      </button>
      <button
        type="button"
        className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.10] bg-[#161925]/90 px-4 text-sm font-medium whitespace-nowrap text-[#D1D5DB] transition-colors hover:border-white/[0.20] hover:bg-[#1E2232] hover:text-white sm:flex-none"
        onClick={handlePrint}
      >
        <Printer size={16} aria-hidden="true" /> Print PDF
      </button>
    </div>
  );
}
