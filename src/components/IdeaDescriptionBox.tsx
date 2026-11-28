"use client";

import { useState, type FormEvent } from "react";
import { BadgeCheck, Sparkles, Zap } from "lucide-react";
import type { AnalyzeIdeaResponse, VentureInput } from "@/types/contracts";
import { buildVentureInputFromAnalysis } from "@/engine/analyze-idea";

interface Props {
  initialDescription?: string;
  onApplyAnalyzedVenture: (input: VentureInput, analysis: AnalyzeIdeaResponse) => void;
  compact?: boolean;
}

const EXAMPLE_IDEAS = [
  "Homemade mango pickle jars sold on Instagram DMs for ₹349",
  "Roasted makhana packs sold on Blinkit / Zepto at ₹199",
  "Freelance UI design & landing page packages at ₹2,500",
];

export function IdeaDescriptionBox({
  initialDescription = "",
  onApplyAnalyzedVenture,
  compact = false,
}: Props) {
  const [description, setDescription] = useState(initialDescription);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAnalysis, setLastAnalysis] = useState<AnalyzeIdeaResponse | null>(null);

  async function runAnalyze(textToAnalyze: string) {
    const trimmed = textToAnalyze.trim();
    if (trimmed.length < 15) {
      setError("Describe your business idea in at least 15 characters.");
      return;
    }
    if (busy) return;
    setBusy(true);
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
      setLastAnalysis(data);
      onApplyAnalyzedVenture(builtInput, data);
    } catch {
      setError("Network error while analyzing idea. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void runAnalyze(description);
  }

  return (
    <section
      className={compact ? "space-y-3" : "sheet"}
      aria-labelledby="idea-box-h"
    >
      {!compact && (
        <div className="sheet-head">
          <h2 id="idea-box-h" className="flex items-center gap-2">
            <Sparkles size={18} className="text-cobalt" aria-hidden="true" />
            Describe Your Business Idea
          </h2>
          <span className="sheet-note">Turns plain English into an editable plan</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={compact ? "space-y-3" : "space-y-3 p-4"}
      >
        <div>
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <label htmlFor="idea-desc-input" className="text-sm font-medium">
              {compact ? "Describe Your Business Idea" : "What do you want to sell, for how much, and where?"}
            </label>
            <span className="num text-xs text-muted">{description.length} / 1,000</span>
          </div>
          <textarea
            id="idea-desc-input"
            className="field min-h-[84px] w-full resize-y py-2 text-sm leading-relaxed"
            maxLength={1000}
            value={description}
            placeholder="e.g. Homemade spicy mango pickle in 250g glass jars sold at ₹349 through Instagram DMs to college students and working families..."
            onChange={(e) => {
              setDescription(e.target.value);
              if (error) setError(null);
            }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {EXAMPLE_IDEAS.map((ex) => (
              <button
                key={ex}
                type="button"
                className="btn btn-quiet px-2.5 text-xs"
                disabled={busy}
                onClick={() => {
                  setDescription(ex);
                  void runAnalyze(ex);
                }}
              >
                {ex}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="btn shrink-0"
            disabled={busy || description.trim().length === 0}
          >
            <Sparkles size={16} aria-hidden="true" />
            {busy ? "Building plan..." : "Analyze & Build My Plan"}
          </button>
        </div>

        {error && (
          <p className="m-0 text-sm font-medium text-red" role="alert">
            {error}
          </p>
        )}

        {lastAnalysis && (
          <div className="rounded-md border border-rule bg-canvas p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="m-0 font-semibold text-ink">
                Starting estimates from your description — adjust any slider to match your real quotes.
              </p>
              <span
                className={`src-badge ${
                  lastAnalysis.mode === "gemini_live" ? "src-live" : "src-local"
                }`}
              >
                {lastAnalysis.mode === "gemini_live" ? (
                  <Zap size={13} aria-hidden="true" />
                ) : (
                  <BadgeCheck size={13} aria-hidden="true" />
                )}
                {lastAnalysis.mode === "gemini_live"
                  ? "Live AI Estimate"
                  : "Verified Offline Analyzer"}
              </span>
            </div>
            <p className="m-0 mt-1 text-xs text-muted">{lastAnalysis.reasoning}</p>
            <div className="mt-2">
              <p className="m-0 text-xs font-semibold text-ink">Top tailored risks:</p>
              <ul className="m-0 mt-1 list-disc space-y-0.5 pl-4 text-xs text-muted">
                {lastAnalysis.tailoredRisks.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </form>
    </section>
  );
}
