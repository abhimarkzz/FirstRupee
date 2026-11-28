"use client";

import type { SalesChannel, VentureInput } from "@/types/contracts";
import { VENTURE_PRESETS } from "@/data/benchmarks-2026";
import { CHANNEL_OPTIONS } from "./route-helpers";
import { count, inr } from "./format";

interface SliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  badge: string;
  onChange: (n: number) => void;
}

function Slider({ id, label, value, min, max, step, badge, onChange }: SliderProps) {
  const fill = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <output htmlFor={id} className="badge num">
          {badge}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        style={{ ["--fill" as string]: `${fill}%` }}
        aria-valuetext={badge}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

interface Props {
  input: VentureInput;
  presetId: string;
  onPreset: (id: string) => void;
  onChange: (patch: Partial<VentureInput>) => void;
}

export function InputRail({ input, presetId, onPreset, onChange }: Props) {
  return (
    <aside aria-label="Venture inputs" className="sheet h-fit lg:sticky lg:top-4">
      <div className="sheet-head">
        <h2>Venture inputs</h2>
        <span className="sheet-note">Live, per month</span>
      </div>

      <div className="space-y-6 p-4">
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 font-medium">Preset</legend>
          <div role="radiogroup" aria-label="Preset venture" className="grid grid-cols-2 gap-2 lg:grid-cols-1">
            {VENTURE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={presetId === p.id}
                className="preset-btn"
                onClick={() => onPreset(p.id)}
              >
                <span className="block leading-tight">{p.label}</span>
                <span className="mt-0.5 hidden text-[0.8125rem] font-normal text-muted lg:block">{p.tagline}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="m-0 space-y-2 border-0 p-0">
          <legend className="mb-1 font-display text-base font-semibold">Unit economics</legend>
          <Slider id="in-price" label="Selling price" value={input.sellingPriceINR} min={1} max={3000} step={1} badge={inr(input.sellingPriceINR)} onChange={(n) => onChange({ sellingPriceINR: n })} />
          <Slider id="in-cogs" label="Material cost (COGS)" value={input.rawMaterialCostINR} min={0} max={1500} step={1} badge={inr(input.rawMaterialCostINR)} onChange={(n) => onChange({ rawMaterialCostINR: n })} />
          <div>
            <label htmlFor="in-channel" className="mb-1 block font-medium">
              Sales channel
            </label>
            <select id="in-channel" className="select" value={input.channel} onChange={(e) => onChange({ channel: e.target.value as SalesChannel })}>
              {CHANNEL_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </fieldset>

        <fieldset className="m-0 space-y-2 border-0 p-0">
          <legend className="mb-1 font-display text-base font-semibold">Delivery risk</legend>
          <Slider id="in-cod" label="COD share" value={input.codSharePct} min={0} max={100} step={1} badge={`${count(input.codSharePct)}%`} onChange={(n) => onChange({ codSharePct: n })} />
          <Slider id="in-rto" label="Return / RTO rate" value={input.returnRtoPct} min={0} max={60} step={1} badge={`${count(input.returnRtoPct)}%`} onChange={(n) => onChange({ returnRtoPct: n })} />
        </fieldset>

        <fieldset className="m-0 space-y-2 border-0 p-0">
          <legend className="mb-1 font-display text-base font-semibold">Effort and cash</legend>
          <Slider id="in-mkt" label="Marketing / month" value={input.marketingSpendMonthlyINR} min={0} max={60000} step={500} badge={inr(input.marketingSpendMonthlyINR)} onChange={(n) => onChange({ marketingSpendMonthlyINR: n })} />
          <Slider id="in-hours" label="Founder hours / month" value={input.founderHoursMonthly} min={0} max={240} step={5} badge={`${count(input.founderHoursMonthly)} h`} onChange={(n) => onChange({ founderHoursMonthly: n })} />
          <Slider id="in-cap" label="Starting capital" value={input.startingCapitalINR} min={0} max={300000} step={5000} badge={inr(input.startingCapitalINR)} onChange={(n) => onChange({ startingCapitalINR: n })} />
        </fieldset>
      </div>
    </aside>
  );
}
