"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { QUICK_COMMERCE_BENCHMARKS } from "@/data/benchmarks-2026";
import { buildVentureInputFromAnalysis } from "@/engine/analyze-idea";
import type {
  AnalyzeIdeaResponse,
  BusinessModelType,
  SalesChannel,
  VentureInput,
} from "@/types/contracts";
import {
  CHANNEL_OPTIONS,
  MODEL_OPTIONS,
  buildVentureFromQuickForm,
} from "./route-helpers";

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

type ModalTab = "ai" | "manual";

const STARTER_IDEAS = [
  "Homemade pickles · ₹349 on Instagram",
  "College fest hoodies · ₹999 on UPI",
  "Exam notes web app · ₹199/mo",
] as const;

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function formatRoughRupees(amount: number): string {
  const rounded = Math.round(amount);
  if (rounded < 0) {
    return `-₹${Math.abs(rounded).toLocaleString("en-IN")}`;
  }
  return `₹${rounded.toLocaleString("en-IN")}`;
}

export function NewVentureModal(props: Props) {
  const { mode, onClose } = props;
  const dialogRef = useRef<HTMLDivElement>(null);
  const pointerDownOnBackdrop = useRef(false);

  const [activeTab, setActiveTab] = useState<ModalTab>("ai");
  const [description, setDescription] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [aiDraft, setAiDraft] = useState<VentureInput | null>(null);
  const [aiFilledNote, setAiFilledNote] = useState(false);

  const [name, setName] = useState(
    mode === "rename" ? props.initialName : ""
  );
  const [model, setModel] = useState<BusinessModelType>("custom_other");
  const [channel, setChannel] = useState<SalesChannel>("direct_upi");
  const [price, setPrice] = useState("499");
  const [cogs, setCogs] = useState("180");
  const [capital, setCapital] = useState("15000");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus();
    };
  }, [onClose]);

  async function runAnalyzeAndFill(saveImmediately = false) {
    const trimmed = description.trim();
    if (trimmed.length < 15) {
      setError("Describe your business idea in at least 15 characters.");
      return;
    }
    if (analyzing) return;

    setAnalyzing(true);
    setError(null);

    try {
      const res = await fetch("/api/analyze-idea", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ideaDescription: trimmed.slice(0, 1000) }),
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        setError(errBody.error ?? "Could not analyze idea. Please check your text.");
        return;
      }

      const data = (await res.json()) as AnalyzeIdeaResponse;
      const builtInput = buildVentureInputFromAnalysis(data, trimmed);

      if (saveImmediately && props.mode === "create") {
        props.onCreate(builtInput);
        props.onClose();
        return;
      }

      setAiDraft(builtInput);
      setName(builtInput.name);
      setModel(builtInput.model);
      setChannel(builtInput.channel);
      setPrice(String(builtInput.sellingPriceINR));
      setCogs(String(builtInput.rawMaterialCostINR));
      setCapital(String(builtInput.startingCapitalINR));
      setAiFilledNote(true);
      setActiveTab("manual");
    } catch {
      setError("Network error while analyzing idea. Try again in a moment.");
    } finally {
      setAnalyzing(false);
    }
  }

  function buildFinalVentureInput(fields: {
    name: string;
    model: BusinessModelType;
    channel: SalesChannel;
    sellingPriceINR: number;
    rawMaterialCostINR: number;
    startingCapitalINR: number;
  }): VentureInput {
    if (!aiDraft) {
      return buildVentureFromQuickForm(fields);
    }
    return {
      ...aiDraft,
      name: fields.name,
      model: fields.model,
      channel: fields.channel,
      sellingPriceINR: fields.sellingPriceINR,
      rawMaterialCostINR: fields.rawMaterialCostINR,
      startingCapitalINR: fields.startingCapitalINR,
      customTradeMarginPct:
        fields.channel === "quick_commerce"
          ? (aiDraft.customTradeMarginPct ?? QUICK_COMMERCE_BENCHMARKS.defaultTradeMarginPct)
          : undefined,
    };
  }

  function handleSaveSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (props.mode === "rename") {
      const trimmed = name.trim();
      if (!trimmed) {
        setError("Enter a venture name.");
        return;
      }
      if (trimmed.length > 120) {
        setError("Venture name must be 120 characters or fewer.");
        return;
      }
      props.onRename(trimmed);
      props.onClose();
      return;
    }

    if (activeTab === "ai" && !name.trim()) {
      if (description.trim().length >= 15) {
        void runAnalyzeAndFill(true);
        return;
      }
      setError(
        "Describe your idea in 15+ characters and click Analyze, or switch to Manual setup."
      );
      return;
    }

    const trimmed = name.trim();
    if (!trimmed) {
      setError("Enter a venture name.");
      return;
    }
    if (trimmed.length > 120) {
      setError("Venture name must be 120 characters or fewer.");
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
      setError("Starting cash must be ₹0 or more.");
      return;
    }

    const input = buildFinalVentureInput({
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

  const parsedPrice = Number(price);
  const parsedCost = Number(cogs);
  const hasValidMarginInputs =
    Number.isFinite(parsedPrice) &&
    parsedPrice > 0 &&
    Number.isFinite(parsedCost) &&
    parsedCost >= 0;
  const roughMargin = hasValidMarginInputs ? parsedPrice - parsedCost : 0;
  const roughMarginPct = hasValidMarginInputs
    ? Math.round((roughMargin / parsedPrice) * 100)
    : 0;
  const isNegativeOrZeroMargin = hasValidMarginInputs && parsedCost >= parsedPrice;
  const canAnalyze = description.trim().length >= 15 && !analyzing;

  const isCreate = mode === "create";
  const title = isCreate ? "Add a business idea" : "Rename your idea";
  const subtitle = isCreate
    ? "Start in plain English or enter your own numbers"
    : "Give this business idea a clear, memorable title";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060812]/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nv-h"
      aria-describedby="nv-sub"
      onMouseDown={(e) => {
        pointerDownOnBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (pointerDownOnBackdrop.current && e.target === e.currentTarget) {
          onClose();
        }
        pointerDownOnBackdrop.current = false;
      }}
    >
      <div
        ref={dialogRef}
        className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/[0.12] bg-[#12141D]/95 shadow-[0_28px_70px_-20px_rgba(0,0,0,0.85)]"
      >
        {/* Top 1px chromatic accent hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-indigo-400/70 to-transparent"
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-6 py-5">
          <div className="flex min-w-0 items-start gap-3.5">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-400/25 bg-indigo-500/15 text-indigo-300"
            >
              {isCreate ? <Plus size={18} /> : <Pencil size={18} />}
            </span>
            <div className="min-w-0">
              <h2
                id="nv-h"
                className="text-lg font-semibold leading-snug tracking-[-0.02em] text-[#F5F7FA]"
              >
                {title}
              </h2>
              <p id="nv-sub" className="mt-0.5 m-0 text-sm text-[#9CA3AF]">
                {subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/[0.08] bg-[#161925] text-[#9CA3AF] transition-colors hover:border-white/[0.18] hover:bg-[#1E2232] hover:text-[#F5F7FA]"
            aria-label="Close modal"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Form body + dedicated footer */}
        <form
          onSubmit={handleSaveSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          {isCreate && (
            <div className="px-6 pt-5">
              <div
                className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-[#0B0D14] p-1"
                role="tablist"
                aria-label="Idea setup mode"
              >
                <button
                  type="button"
                  role="tab"
                  id="nv-tab-ai"
                  aria-selected={activeTab === "ai"}
                  aria-controls="nv-panel-ai"
                  onClick={() => {
                    setActiveTab("ai");
                    setError(null);
                  }}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium whitespace-nowrap transition-colors sm:gap-2 sm:px-3 sm:text-sm ${
                    activeTab === "ai"
                      ? "border border-indigo-400/30 bg-[#1C1F2B] text-[#F5F7FA] shadow-sm"
                      : "border border-transparent text-[#9CA3AF] hover:text-[#F5F7FA]"
                  }`}
                >
                  <Sparkles size={15} aria-hidden="true" />
                  Describe with AI
                </button>
                <button
                  type="button"
                  role="tab"
                  id="nv-tab-manual"
                  aria-selected={activeTab === "manual"}
                  aria-controls="nv-panel-manual"
                  onClick={() => {
                    setActiveTab("manual");
                    setError(null);
                  }}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg px-2 text-xs font-medium whitespace-nowrap transition-colors sm:px-3 sm:text-sm ${
                    activeTab === "manual"
                      ? "border border-indigo-400/30 bg-[#1C1F2B] text-[#F5F7FA] shadow-sm"
                      : "border border-transparent text-[#9CA3AF] hover:text-[#F5F7FA]"
                  }`}
                >
                  Manual setup
                </button>
              </div>
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            {isCreate && activeTab === "ai" && (
              <div
                id="nv-panel-ai"
                role="tabpanel"
                aria-labelledby="nv-tab-ai"
                className="space-y-4"
              >
                <div>
                  <div className="mb-2 flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="nv-ai-desc"
                      className="text-sm font-medium text-[#D1D5DB]"
                    >
                      Describe your idea in plain English
                    </label>
                    <span className="num text-xs tabular-nums text-[#9CA3AF]">
                      {description.length.toLocaleString("en-IN")} / 1,000
                    </span>
                  </div>
                  <textarea
                    id="nv-ai-desc"
                    className="min-h-[124px] w-full resize-none rounded-xl border border-white/[0.12] bg-[#0B0D14] p-4 text-sm leading-relaxed text-[#F5F7FA] placeholder:text-[#7B8498] focus:border-indigo-400/80 focus:ring-2 focus:ring-indigo-400/20 focus:outline-none"
                    maxLength={1000}
                    autoFocus
                    value={description}
                    placeholder="e.g. Selling homemade mango pickle jars for ₹349 via Instagram DMs to college hostels, starting with ₹10,000..."
                    onChange={(e) => {
                      setDescription(e.target.value);
                      if (error) setError(null);
                    }}
                  />
                </div>

                <div>
                  <p className="m-0 mb-2 text-xs font-medium text-[#9CA3AF]">
                    Try a quick example
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {STARTER_IDEAS.map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => {
                          setDescription(sample);
                          setError(null);
                        }}
                        className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-white/[0.10] bg-[#161925] px-3.5 text-left text-xs font-medium text-[#D1D5DB] transition-colors hover:border-white/[0.20] hover:bg-[#1E2232] hover:text-[#F5F7FA]"
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAnalyze}
                  onClick={() => void runAnalyzeAndFill(false)}
                  className={`inline-flex h-11 min-h-[44px] w-full items-center justify-center gap-2 rounded-xl text-sm font-medium transition-[transform,opacity,background-color] duration-150 motion-reduce:transition-none ${
                    canAnalyze
                      ? "cursor-pointer bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#7C3AED] text-white shadow-[0_8px_22px_-8px_rgba(99,102,241,0.65)] hover:opacity-95 active:scale-[0.98] motion-reduce:active:scale-100"
                      : "cursor-not-allowed border border-white/[0.09] bg-[#1B1E2B] text-[#8E95A5]"
                  }`}
                >
                  {analyzing ? (
                    <>
                      <Loader2
                        size={16}
                        className="animate-spin motion-reduce:animate-none"
                        aria-hidden="true"
                      />
                      Analyzing your idea…
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} aria-hidden="true" />
                      Analyze &amp; Build My Plan
                    </>
                  )}
                </button>
              </div>
            )}

            {(!isCreate || activeTab === "manual") && (
              <div
                id="nv-panel-manual"
                role={isCreate ? "tabpanel" : undefined}
                aria-labelledby={isCreate ? "nv-tab-manual" : undefined}
                className="space-y-4"
              >
                {isCreate && aiFilledNote && (
                  <div
                    role="status"
                    className="flex items-center gap-2.5 rounded-xl border border-emerald-400/25 bg-[linear-gradient(90deg,rgba(52,211,153,0.12)_0%,rgba(99,102,241,0.12)_100%)] px-4 py-2.5 text-xs font-medium text-[#F5F7FA]"
                  >
                    <CheckCircle2
                      size={16}
                      className="shrink-0 text-[#34D399]"
                      aria-hidden="true"
                    />
                    <span>Filled from your idea — adjust any number before saving</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="nv-name"
                    className="mb-1.5 block text-sm font-medium text-[#D1D5DB]"
                  >
                    Business idea name
                  </label>
                  <input
                    id="nv-name"
                    className="h-11 w-full rounded-xl border border-white/[0.12] bg-[#0B0D14] px-3.5 text-sm text-[#F5F7FA] placeholder:text-[#7B8498] focus:border-indigo-400/80 focus:ring-2 focus:ring-indigo-400/20 focus:outline-none"
                    value={name}
                    maxLength={120}
                    placeholder="e.g. Hostel Cold Brew Club"
                    autoFocus={!isCreate}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError(null);
                    }}
                  />
                </div>

                {isCreate && (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="nv-model"
                          className="mb-1.5 block text-sm font-medium text-[#D1D5DB]"
                        >
                          Business type
                        </label>
                        <select
                          id="nv-model"
                          className="select h-11 rounded-xl border-white/[0.12] bg-[#0B0D14] px-3.5 pr-9 text-sm text-[#F5F7FA] focus:border-indigo-400/80 focus:ring-2 focus:ring-indigo-400/20"
                          value={model}
                          onChange={(e) =>
                            setModel(e.target.value as BusinessModelType)
                          }
                        >
                          {MODEL_OPTIONS.map((m) => (
                            <option key={m.value} value={m.value}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="nv-channel"
                          className="mb-1.5 block text-sm font-medium text-[#D1D5DB]"
                        >
                          Where you sell
                        </label>
                        <select
                          id="nv-channel"
                          className="select h-11 rounded-xl border-white/[0.12] bg-[#0B0D14] px-3.5 pr-9 text-sm text-[#F5F7FA] focus:border-indigo-400/80 focus:ring-2 focus:ring-indigo-400/20"
                          value={channel}
                          onChange={(e) =>
                            setChannel(e.target.value as SalesChannel)
                          }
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
                        <label
                          htmlFor="nv-price"
                          className="mb-1.5 block text-sm font-medium text-[#D1D5DB]"
                        >
                          Selling Price
                        </label>
                        <div className="relative flex items-center">
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 text-sm font-medium text-[#9CA3AF]"
                          >
                            ₹
                          </span>
                          <input
                            id="nv-price"
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={1000000}
                            className="num h-11 w-full rounded-xl border border-white/[0.12] bg-[#0B0D14] pl-8 pr-3 text-sm tabular-nums text-[#F5F7FA] placeholder:text-[#7B8498] focus:border-indigo-400/80 focus:ring-2 focus:ring-indigo-400/20 focus:outline-none"
                            value={price}
                            onChange={(e) => {
                              setPrice(e.target.value);
                              if (error) setError(null);
                            }}
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="nv-cogs"
                          className="mb-1.5 block text-sm font-medium text-[#D1D5DB]"
                        >
                          Product Cost
                        </label>
                        <div className="relative flex items-center">
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 text-sm font-medium text-[#9CA3AF]"
                          >
                            ₹
                          </span>
                          <input
                            id="nv-cogs"
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={1000000}
                            className="num h-11 w-full rounded-xl border border-white/[0.12] bg-[#0B0D14] pl-8 pr-3 text-sm tabular-nums text-[#F5F7FA] placeholder:text-[#7B8498] focus:border-indigo-400/80 focus:ring-2 focus:ring-indigo-400/20 focus:outline-none"
                            value={cogs}
                            onChange={(e) => {
                              setCogs(e.target.value);
                              if (error) setError(null);
                            }}
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="nv-cap"
                          className="mb-1.5 block text-sm font-medium text-[#D1D5DB]"
                        >
                          Starting Cash
                        </label>
                        <div className="relative flex items-center">
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 text-sm font-medium text-[#9CA3AF]"
                          >
                            ₹
                          </span>
                          <input
                            id="nv-cap"
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={50000000}
                            className="num h-11 w-full rounded-xl border border-white/[0.12] bg-[#0B0D14] pl-8 pr-3 text-sm tabular-nums text-[#F5F7FA] placeholder:text-[#7B8498] focus:border-indigo-400/80 focus:ring-2 focus:ring-indigo-400/20 focus:outline-none"
                            value={capital}
                            onChange={(e) => {
                              setCapital(e.target.value);
                              if (error) setError(null);
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Live Quick-Margin Strip */}
                    <div
                      aria-live="polite"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#181B26] px-4 py-2.5 text-sm"
                    >
                      <span className="text-[#D1D5DB]">Rough margin before fees:</span>
                      {hasValidMarginInputs ? (
                        <span
                          className={`num inline-flex items-center gap-1.5 font-semibold tabular-nums ${
                            isNegativeOrZeroMargin ? "text-[#FB7185]" : "text-[#34D399]"
                          }`}
                        >
                          {isNegativeOrZeroMargin && (
                            <AlertTriangle size={15} aria-hidden="true" />
                          )}
                          {formatRoughRupees(roughMargin)}/unit ({roughMarginPct}%)
                        </span>
                      ) : (
                        <span className="num text-xs tabular-nums text-[#9CA3AF]">
                          Enter valid price and cost
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {error && (
              <p className="mt-4 mb-0 text-sm font-medium text-[#FB7185]" role="alert">
                {error}
              </p>
            )}
          </div>

          {/* Dedicated Footer Bar */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/[0.08] bg-[#0D0F18]/90 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="h-11 min-h-[44px] cursor-pointer rounded-xl border border-white/[0.10] bg-[#161925] px-5 text-sm font-medium text-[#D1D5DB] transition-colors hover:bg-[#1F2333] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={analyzing}
              className="h-11 min-h-[44px] cursor-pointer rounded-xl border-0 bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#7C3AED] px-6 text-sm font-medium text-white shadow-[0_8px_24px_-8px_rgba(99,102,241,0.7)] transition-[transform,opacity] duration-150 hover:opacity-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              {isCreate ? "Save & Open Idea" : "Save Name"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
