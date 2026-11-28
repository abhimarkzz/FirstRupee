"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { SalesChannel, VentureInput } from "@/types/contracts";
import { CHANNEL_OPTIONS, type VentureListItem } from "./route-helpers";
import { count, inr } from "./format";
import { NewVentureModal } from "./NewVentureModal";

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
  ventures: VentureListItem[];
  presetId: string;
  onPreset: (id: string) => void;
  onChange: (patch: Partial<VentureInput>) => void;
  onCreateVenture: (input: VentureInput) => void;
  onRenameVenture: (id: string, name: string) => void;
  onDeleteVenture: (id: string) => void;
}

export function InputRail({
  input,
  ventures,
  presetId,
  onPreset,
  onChange,
  onCreateVenture,
  onRenameVenture,
  onDeleteVenture,
}: Props) {
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<VentureListItem | null>(null);

  return (
    <aside aria-label="Venture inputs" className="sheet h-fit lg:sticky lg:top-4">
      <div className="sheet-head">
        <h2>Venture inputs</h2>
        <span className="sheet-note">Live, per month</span>
      </div>

      <div className="space-y-6 p-4">
        <fieldset className="m-0 border-0 p-0">
          <div className="mb-2 flex items-center justify-between gap-2">
            <legend className="font-medium">Ventures</legend>
            <button
              type="button"
              className="btn btn-quiet px-3 text-sm"
              onClick={() => setCreating(true)}
            >
              <Plus size={16} aria-hidden="true" /> New Venture
            </button>
          </div>
          <div role="radiogroup" aria-label="Preset or custom venture" className="grid grid-cols-1 gap-2">
            {ventures.map((v) => (
              <div key={v.id} className="flex items-stretch gap-1">
                <button
                  type="button"
                  role="radio"
                  aria-checked={presetId === v.id}
                  className="preset-btn min-w-0 flex-1"
                  onClick={() => onPreset(v.id)}
                >
                  <span className="block truncate leading-tight">
                    {v.label}
                    {v.isCustom && (
                      <span className="ml-2 text-xs font-medium text-cobalt">Custom</span>
                    )}
                  </span>
                  <span className="mt-0.5 hidden text-[0.8125rem] font-normal text-muted lg:block">
                    {v.tagline}
                  </span>
                </button>
                {v.isCustom && (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Rename ${v.label}`}
                      onClick={() => setRenaming(v)}
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn text-red"
                      aria-label={`Delete ${v.label}`}
                      onClick={() => onDeleteVenture(v.id)}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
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

      {creating && (
        <NewVentureModal
          mode="create"
          onClose={() => setCreating(false)}
          onCreate={onCreateVenture}
        />
      )}
      {renaming && (
        <NewVentureModal
          mode="rename"
          initialName={renaming.label}
          onClose={() => setRenaming(null)}
          onRename={(newName) => onRenameVenture(renaming.id, newName)}
        />
      )}
    </aside>
  );
}
