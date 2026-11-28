"use client";

import type { SimulationResult, VentureInput } from "@/types/contracts";
import { InputRail } from "./InputRail";
import { KpiStrip } from "./KpiStrip";
import { PriceCliffWarning } from "./PriceCliffWarning";
import { QuietCostWaterfall } from "./QuietCostWaterfall";
import { FragilityTornado } from "./FragilityTornado";
import { MonteCarloChart } from "./MonteCarloChart";
import { MentorFixStrip } from "./MentorFixStrip";
import { ExportReportButton } from "./ExportReportButton";
import { IdeaDescriptionBox } from "./IdeaDescriptionBox";
import type { VentureListItem } from "./route-helpers";
import { inr } from "./format";

interface Props {
  input: VentureInput;
  result: SimulationResult;
  ventures: VentureListItem[];
  presetId: string;
  onPreset: (id: string) => void;
  onChange: (patch: Partial<VentureInput>) => void;
  onCreateVenture: (input: VentureInput) => void;
  onRenameVenture: (id: string, name: string) => void;
  onDeleteVenture: (id: string) => void;
}

export function SimulatorWorkbench({
  input,
  result,
  ventures,
  presetId,
  onPreset,
  onChange,
  onCreateVenture,
  onRenameVenture,
  onDeleteVenture,
}: Props) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
      <InputRail
        input={input}
        ventures={ventures}
        presetId={presetId}
        onPreset={onPreset}
        onChange={onChange}
        onCreateVenture={onCreateVenture}
        onRenameVenture={onRenameVenture}
        onDeleteVenture={onDeleteVenture}
      />

      <div className="flex min-w-0 flex-col gap-5">
        <div className="print-only">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            FirstRupee Profit Ledger
          </p>
          <p className="text-sm text-muted">
            Type: {input.model} · Channel: {input.channel} · Price: {inr(input.sellingPriceINR)} · Readiness:{" "}
            {result.readiness.totalScore}/100 ({result.readiness.grade})
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold sm:text-3xl">{input.name}</h1>
          <ExportReportButton input={input} result={result} />
        </div>

        <IdeaDescriptionBox
          initialDescription={input.ideaDescription ?? ""}
          onApplyAnalyzedVenture={(newInput) => onCreateVenture(newInput)}
        />

        <KpiStrip r={result} input={input} />
        <PriceCliffWarning cliff={result.priceCliff} onTest={(p) => onChange({ sellingPriceINR: p })} />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <QuietCostWaterfall result={result} price={input.sellingPriceINR} />
          <FragilityTornado factors={result.fragility} />
        </div>
        <MonteCarloChart mc={result.monteCarlo} />
        <MentorFixStrip fixes={result.mentorFixes} onApply={onChange} />
      </div>
    </div>
  );
}
