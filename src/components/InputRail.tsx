"use client";

import { useState } from "react";
import { ChevronDown, Pencil, Plus, Trash2 } from "lucide-react";
import type { BusinessModelType, SalesChannel, VentureInput } from "@/types/contracts";
import { CHANNEL_OPTIONS, MODEL_OPTIONS, type VentureListItem } from "./route-helpers";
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
  const [showAllVentures, setShowAllVentures] = useState(false);
  const VISIBLE = 3;
  const visibleVentures = showAllVentures ? ventures : ventures.slice(0, VISIBLE);

  return (
    <aside aria-label="Your Numbers" className="sheet h-fit lg:sticky lg:top-4">
      <div className="sheet-head">
        <h2>Your Numbers</h2>
      </div>

      <div className="space-y-6 p-5 sm:p-6">
        <fieldset className="m-0 border-0 p-0">
          <div className="mb-2 flex items-center justify-between gap-2">
            <legend className="font-medium">Business ideas</legend>
            <button
              type="button"
              className="btn btn-quiet px-3 text-sm"
              onClick={() => setCreating(true)}
            >
              <Plus size={16} aria-hidden="true" /> New Idea
            </button>
          </div>
          <div role="radiogroup" aria-label="Preset or custom venture" className="grid grid-cols-1 gap-2">
            {visibleVentures.map((v) => (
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
          {ventures.length > VISIBLE && (
            <button
              type="button"
              className="link-btn mt-2"
              aria-expanded={showAllVentures}
              onClick={() => setShowAllVentures((v) => !v)}
            >
              {showAllVentures ? "Show less" : `Show ${ventures.length - VISIBLE} more`}
            </button>
          )}
        </fieldset>

        <fieldset className="m-0 space-y-2 border-0 p-0">
          <legend className="mb-1 font-display text-base font-semibold">Price &amp; Product Cost</legend>
          <Slider id="in-price" label="Selling price" value={input.sellingPriceINR} min={1} max={3000} step={1} badge={inr(input.sellingPriceINR)} onChange={(n) => onChange({ sellingPriceINR: n })} />
          <Slider id="in-cogs" label="Product Cost" value={input.rawMaterialCostINR} min={0} max={1500} step={1} badge={inr(input.rawMaterialCostINR)} onChange={(n) => onChange({ rawMaterialCostINR: n })} />
          <div>
            <label htmlFor="in-model" className="mb-1 block font-medium">
              Business type
            </label>
            <select id="in-model" className="select" value={input.model} onChange={(e) => onChange({ model: e.target.value as BusinessModelType })}>
              {MODEL_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="in-channel" className="mb-1 block font-medium">
              Where you sell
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

        <details className="advanced m-0">
          <summary>
            <span>Advanced settings</span>
            <ChevronDown className="chev" size={18} aria-hidden="true" />
          </summary>

          <div className="mt-3 space-y-6">
            <fieldset className="m-0 space-y-2 border-0 p-0">
              <legend className="mb-1 font-display text-base font-semibold">Packaging &amp; margin</legend>
              <Slider id="in-pkg" label="Packaging cost" value={input.packagingCostINR} min={0} max={200} step={2} badge={inr(input.packagingCostINR)} onChange={(n) => onChange({ packagingCostINR: n })} />
              {input.channel === "quick_commerce" && (
                <div>
                  <Slider
                    id="in-qcom-margin"
                    label="Quick-commerce trade margin"
                    value={input.customTradeMarginPct ?? 35}
                    min={20}
                    max={50}
                    step={1}
                    badge={`${count(input.customTradeMarginPct ?? 35)}%`}
                    onChange={(n) => onChange({ customTradeMarginPct: n })}
                  />
                  <p className="m-0 mt-1 text-xs text-muted">
                    Negotiated per brand — reported 20%–45% range (+ 12% in-app ads).
                  </p>
                </div>
              )}
            </fieldset>

            <fieldset className="m-0 space-y-2 border-0 p-0">
              <legend className="mb-1 font-display text-base font-semibold">Delivery &amp; Returns</legend>
              <Slider id="in-cod" label="Cash on Delivery (%)" value={input.codSharePct} min={0} max={100} step={1} badge={`${count(input.codSharePct)}%`} onChange={(n) => onChange({ codSharePct: n })} />
              <Slider id="in-rto" label="Returned Orders (%)" value={input.returnRtoPct} min={0} max={60} step={1} badge={`${count(input.returnRtoPct)}%`} onChange={(n) => onChange({ returnRtoPct: n })} />
            </fieldset>

            <fieldset className="m-0 space-y-2 border-0 p-0">
              <legend className="mb-1 font-display text-base font-semibold">Ads, Time &amp; Cash</legend>
              <Slider id="in-mkt" label="Monthly Ads" value={input.marketingSpendMonthlyINR} min={0} max={60000} step={500} badge={inr(input.marketingSpendMonthlyINR)} onChange={(n) => onChange({ marketingSpendMonthlyINR: n })} />
              {!input.gstRegistered && input.marketingSpendMonthlyINR > 0 && (
                <p className="m-0 text-xs text-amber">
                  +18% Meta GST applies (<span className="num">{inr(input.marketingSpendMonthlyINR * 0.18)}/mo</span> with no tax credit)
                </p>
              )}
              <label className="glass-card-elevated flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm">
                <span>
                  <span className="block font-medium">GST Registered</span>
                  <span className="block text-xs text-muted">Off adds 18% Meta ad GST</span>
                </span>
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-cobalt"
                  checked={input.gstRegistered}
                  onChange={(e) => onChange({ gstRegistered: e.target.checked })}
                />
              </label>
              <Slider id="in-hours" label="Your Work Hours / Month" value={input.founderHoursMonthly} min={0} max={240} step={5} badge={`${count(input.founderHoursMonthly)} h`} onChange={(n) => onChange({ founderHoursMonthly: n })} />
              <Slider id="in-cap" label="Starting cash" value={input.startingCapitalINR} min={0} max={300000} step={5000} badge={inr(input.startingCapitalINR)} onChange={(n) => onChange({ startingCapitalINR: n })} />
            </fieldset>
          </div>
        </details>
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
