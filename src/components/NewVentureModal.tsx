"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Plus, Pencil, X } from "lucide-react";
import type { BusinessModelType, SalesChannel, VentureInput } from "@/types/contracts";
import { IdeaDescriptionBox } from "./IdeaDescriptionBox";
import { CHANNEL_OPTIONS, MODEL_OPTIONS, buildVentureFromQuickForm } from "./route-helpers";

type Props =
  | {
      mode: "create";
      onClose: () => void;
      onCreate: (input: VentureInput) => void;
    }
  | {
      mode: "rename";
      initialName: string;
      onClose: () => void;
      onRename: (name: string) => void;
    };

export function NewVentureModal(props: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(props.mode === "rename" ? props.initialName : "");
  const [model, setModel] = useState<BusinessModelType>("custom_other");
  const [channel, setChannel] = useState<SalesChannel>("direct_upi");
  const [price, setPrice] = useState("499");
  const [cogs, setCogs] = useState("180");
  const [capital, setCapital] = useState("15000");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Enter a venture name.");
      return;
    }
    if (trimmed.length > 120) {
      setError("Venture name must be 120 characters or fewer.");
      return;
    }

    if (props.mode === "rename") {
      props.onRename(trimmed);
      props.onClose();
      return;
    }

    const sellingPriceINR = Number(price);
    const rawMaterialCostINR = Number(cogs);
    const startingCapitalINR = Number(capital);

    if (!Number.isFinite(sellingPriceINR) || sellingPriceINR < 1 || sellingPriceINR > 1_000_000) {
      setError("Selling price must be between ₹1 and ₹10,00,000.");
      return;
    }
    if (!Number.isFinite(rawMaterialCostINR) || rawMaterialCostINR < 0 || rawMaterialCostINR > 1_000_000) {
      setError("Product cost must be between ₹0 and ₹10,00,000.");
      return;
    }
    if (!Number.isFinite(startingCapitalINR) || startingCapitalINR < 0 || startingCapitalINR > 50_000_000) {
      setError("Starting capital must be ₹0 or more.");
      return;
    }

    const input = buildVentureFromQuickForm({
      name: trimmed,
      model,
      channel,
      sellingPriceINR: Math.round(sellingPriceINR),
      rawMaterialCostINR: Math.round(rawMaterialCostINR),
      startingCapitalINR: Math.round(startingCapitalINR),
    });

    props.onCreate(input);
    props.onClose();
  }

  const title = props.mode === "create" ? "Add a business idea" : "Rename your idea";

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="nv-h"
      onClose={props.onClose}
      onClick={(e) => {
        if (e.target === ref.current) props.onClose();
      }}
    >
      <div className="sheet-head">
        <h2 id="nv-h" className="flex items-center gap-2">
          {props.mode === "create" ? <Plus size={18} aria-hidden="true" /> : <Pencil size={18} aria-hidden="true" />}
          {title}
        </h2>
        <button type="button" className="icon-btn" aria-label="Close modal" onClick={props.onClose}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="max-h-[82vh] overflow-y-auto">
        {props.mode === "create" && (
          <div className="border-b border-rule bg-canvas p-4">
            <IdeaDescriptionBox
              compact
              onApplyAnalyzedVenture={(newInput) => {
                props.onCreate(newInput);
                props.onClose();
              }}
            />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          {props.mode === "create" && (
            <p className="m-0 text-xs font-semibold uppercase tracking-wide text-muted">
              Or fill in numbers manually
            </p>
          )}
          <div>
            <label htmlFor="nv-name" className="mb-1 block text-sm font-medium">
              Business idea name
            </label>
          <input
            id="nv-name"
            className="field"
            value={name}
            maxLength={120}
            placeholder="e.g. Hostel Cold Brew Club"
            autoFocus
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
          />
        </div>

        {props.mode === "create" && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="nv-model" className="mb-1 block text-sm font-medium">
                  Business type
                </label>
                <select
                  id="nv-model"
                  className="select"
                  value={model}
                  onChange={(e) => setModel(e.target.value as BusinessModelType)}
                >
                  {MODEL_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="nv-channel" className="mb-1 block text-sm font-medium">
                  Where you sell
                </label>
                <select
                  id="nv-channel"
                  className="select"
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as SalesChannel)}
                >
                  {CHANNEL_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="nv-price" className="mb-1 block text-sm font-medium">
                  Selling Price (₹)
                </label>
                <input
                  id="nv-price"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={1000000}
                  className="field num"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="nv-cogs" className="mb-1 block text-sm font-medium">
                  Product Cost (₹)
                </label>
                <input
                  id="nv-cogs"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={1000000}
                  className="field num"
                  value={cogs}
                  onChange={(e) => setCogs(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="nv-cap" className="mb-1 block text-sm font-medium">
                  Starting Cash (₹)
                </label>
                <input
                  id="nv-cap"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={50000000}
                  className="field num"
                  value={capital}
                  onChange={(e) => setCapital(e.target.value)}
                />
              </div>
            </div>
          </>
        )}

        {error && (
          <p className="m-0 text-sm font-medium text-red" role="alert">
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button type="button" className="btn btn-quiet" onClick={props.onClose}>
            Cancel
          </button>
          <button type="submit" className="btn">
            {props.mode === "create" ? "Save and open idea" : "Save name"}
          </button>
        </div>
        </form>
      </div>
    </dialog>
  );
}
