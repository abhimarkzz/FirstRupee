"use client";

import type { SimulationResult, VentureInput } from "@/types/contracts";
import { InputRail } from "./InputRail";
import { KpiStrip } from "./KpiStrip";
import { PriceCliffWarning } from "./PriceCliffWarning";
import { QuietCostWaterfall } from "./QuietCostWaterfall";
import { FragilityTornado } from "./FragilityTornado";
import { MonteCarloChart } from "./MonteCarloChart";
import { MentorFixStrip } from "./MentorFixStrip";

interface Props {
  input: VentureInput;
  result: SimulationResult;
  presetId: string;
  onPreset: (id: string) => void;
  onChange: (patch: Partial<VentureInput>) => void;
}

export function SimulatorWorkbench({ input, result, presetId, onPreset, onChange }: Props) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
      <InputRail input={input} presetId={presetId} onPreset={onPreset} onChange={onChange} />

      <div className="flex min-w-0 flex-col gap-5">
        <h1 className="text-2xl font-bold sm:text-3xl">{input.name}</h1>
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
