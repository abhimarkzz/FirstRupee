"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  BadgeCheck,
  MessageSquare,
  RotateCcw,
  SendHorizontal,
  ShieldAlert,
  Tag,
  Trophy,
  UserRound,
  Users,
  Zap,
} from "lucide-react";
import type {
  BuyerPersonaId,
  NegotiationOffer,
  NegotiationScorecard,
  NegotiationTurn,
  SimulationResult,
  VentureInput,
} from "@/types/contracts";
import {
  BUYER_PERSONAS,
  evaluateOfferImpact,
  getPersonaProfile,
  type NegotiateResponsePayload,
} from "@/engine/negotiation";
import { inr, pct } from "./format";
import { RadialRing } from "./viz";

const PERSONA_ICON: Record<BuyerPersonaId, typeof Users> = {
  hostel_peer: Users,
  working_parent: UserRound,
  instagram_bargainer: Tag,
};

interface Props {
  input: VentureInput;
  result: SimulationResult;
  onGoToRoute: () => void;
}

interface TranscriptEntry extends NegotiationTurn {
  id: number;
  sourceLabel?: "Live AI" | "Verified Local Rehearsal";
}

export function BuyerLab({ input, result, onGoToRoute }: Props) {
  const defaultPrice = Math.max(1, Math.round(input.sellingPriceINR || 1));

  const [personaId, setPersonaId] = useState<BuyerPersonaId>("hostel_peer");
  const [offer, setOffer] = useState<NegotiationOffer>({
    offeredPriceINR: defaultPrice,
    freeShipping: false,
    allowCod: input.codSharePct > 0,
  });
  const [turns, setTurns] = useState<TranscriptEntry[]>([
    { id: 1, role: "buyer", text: getPersonaProfile("hostel_peer").openingLine },
  ]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scorecard, setScorecard] = useState<NegotiationScorecard | null>(null);
  const [nextId, setNextId] = useState(2);

  const persona = getPersonaProfile(personaId);
  const impact = useMemo(() => evaluateOfferImpact(input, offer), [input, offer]);
  const founderTurnCount = turns.filter((t) => t.role === "founder").length;
  const isComplete = Boolean(scorecard?.completed) || founderTurnCount >= 3;

  function resetConversation(nextPersonaId: BuyerPersonaId) {
    const nextPersona = getPersonaProfile(nextPersonaId);
    setPersonaId(nextPersonaId);
    setOffer({
      offeredPriceINR: Math.max(1, Math.round(input.sellingPriceINR || 1)),
      freeShipping: false,
      allowCod: input.codSharePct > 0,
    });
    setTurns([{ id: 1, role: "buyer", text: nextPersona.openingLine }]);
    setNextId(2);
    setDraft("");
    setError(null);
    setScorecard(null);
  }

  async function sendPitch(
    pitchText: string,
    overrideOffer?: NegotiationOffer
  ) {
    const cleanText = pitchText.trim().slice(0, 300);
    if (!cleanText || busy || isComplete) return;

    const activeOffer = overrideOffer ?? offer;
    const activeImpact = evaluateOfferImpact(input, activeOffer);
    const historySnapshot: NegotiationTurn[] = turns
      .slice(-6)
      .map(({ role, text, offerSnapshot, marginAfterOfferINR }) => ({
        role,
        text,
        ...(offerSnapshot ? { offerSnapshot } : {}),
        ...(marginAfterOfferINR !== undefined ? { marginAfterOfferINR } : {}),
      }));

    const founderEntryId = nextId;
    const buyerEntryId = nextId + 1;
    setNextId(nextId + 2);
    setDraft("");
    setError(null);
    setTurns((prev) => [
      ...prev,
      {
        id: founderEntryId,
        role: "founder",
        text: cleanText,
        offerSnapshot: activeOffer,
        marginAfterOfferINR: activeImpact.trueMarginPerUnitINR,
      },
    ]);
    setBusy(true);

    try {
      const res = await fetch("/api/negotiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input,
          personaId,
          offer: activeOffer,
          message: cleanText,
          history: historySnapshot,
        }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        setError(errBody.error ?? "Could not send pitch. Check your offer values.");
        return;
      }

      const data = (await res.json()) as NegotiateResponsePayload;
      setTurns((prev) => [
        ...prev,
        {
          id: buyerEntryId,
          role: "buyer",
          text: data.buyerReply,
          sourceLabel:
            data.mode === "gemini_live" ? "Live AI" : "Verified Local Rehearsal",
        },
      ]);
      if (data.scorecard) {
        setScorecard(data.scorecard);
      }
    } catch {
      setError("Network error during rehearsal. Your live math calculation is preserved.");
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendPitch(draft);
  }

  const quickChips: Array<{
    label: string;
    patchedOffer: NegotiationOffer;
    text: string;
  }> = [
    {
      label: "Hold price & explain quality",
      patchedOffer: {
        offeredPriceINR: defaultPrice,
        freeShipping: false,
        allowCod: false,
      },
      text: `Holding ${inr(defaultPrice)}—we source verified materials, share sample photos before dispatch, and accept instant UPI.`,
    },
    {
      label: "Offer ₹40 UPI prepaid discount only",
      patchedOffer: {
        offeredPriceINR: Math.max(1, defaultPrice - 40),
        freeShipping: false,
        allowCod: false,
      },
      text: `I can give ₹40 off at ${inr(Math.max(1, defaultPrice - 40))} only if you pay via direct UPI QR today instead of COD.`,
    },
    {
      label: "Offer free local campus pickup",
      patchedOffer: {
        offeredPriceINR: defaultPrice,
        freeShipping: false,
        allowCod: false,
      },
      text: `No courier shipping fee—pick up directly at the hostel/campus gate for ${inr(defaultPrice)} via UPI QR.`,
    },
  ];

  const underwater = impact.trueMarginPerUnitINR <= 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#f8fafc] sm:text-3xl">Buyer Pitch Practice</h1>
        <span className="num text-sm text-muted">
          Turn {Math.min(3, founderTurnCount + (isComplete ? 0 : 1))} of 3
        </span>
      </div>

      <div
        className="callout"
        role="note"
        style={{
          background: "linear-gradient(90deg, rgba(129, 140, 248, 0.10) 0%, #171923 55%)",
          borderColor: "var(--rule-line)",
          borderLeftColor: "#818CF8",
        }}
      >
        <span className="icon-badge icon-badge-cobalt shrink-0" aria-hidden="true">
          <MessageSquare size={20} />
        </span>
        <p className="m-0 text-sm text-ink">
          Practice replying to buyer doubts while seeing how discounts affect your real profit.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Left Column: Personas, Offer Controls & Live Math Guardrail */}
        <div className="flex min-w-0 flex-col gap-4">
          <section className="sheet" aria-labelledby="persona-h">
            <div className="sheet-head">
              <h2 id="persona-h">Choose a buyer</h2>
              <span className="sheet-note">3 common Indian buyers</span>
            </div>
            <div role="radiogroup" aria-label="Buyer persona" className="space-y-2 p-4">
              {BUYER_PERSONAS.map((p) => {
                const PIcon = PERSONA_ICON[p.id] ?? Users;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={personaId === p.id}
                    className="preset-btn flex w-full items-start gap-3"
                  onClick={() => resetConversation(p.id)}
                >
                  <span className="icon-badge icon-badge-sm icon-badge-cobalt mt-0.5" aria-hidden="true">
                    <PIcon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{p.name}</span>
                    <span className="mt-0.5 block text-xs text-muted">{p.budgetHint}</span>
                    <span className="mt-1 block text-xs text-ink">Main worry: &ldquo;{p.mainDoubt}&rdquo;</span>
                  </span>
                </button>
                );
              })}
            </div>
          </section>

          <section className="sheet" aria-labelledby="offer-h">
            <div className="sheet-head">
              <h2 id="offer-h">Your offer</h2>
              <span className="sheet-note">Test price &amp; perks live</span>
            </div>
            <div className="space-y-3 p-4">
              <div>
                <label htmlFor="offer-price" className="mb-1 block text-sm font-medium">
                  Offered price (₹)
                </label>
                <input
                  id="offer-price"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={1000000}
                  className="field num"
                  value={offer.offeredPriceINR}
                  onChange={(e) => {
                    const v = Math.max(1, Math.round(Number(e.target.value) || 1));
                    setOffer((prev) => ({ ...prev, offeredPriceINR: v }));
                  }}
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                <button
                  type="button"
                  role="switch"
                  aria-checked={offer.freeShipping}
                  className="preset-btn flex items-center justify-between"
                  onClick={() =>
                    setOffer((prev) => ({ ...prev, freeShipping: !prev.freeShipping }))
                  }
                >
                  <span>Offer free delivery (+₹45 shipping)</span>
                  <span className="badge text-xs">{offer.freeShipping ? "ON" : "OFF"}</span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={offer.allowCod}
                  className="preset-btn flex items-center justify-between"
                  onClick={() =>
                    setOffer((prev) => ({ ...prev, allowCod: !prev.allowCod }))
                  }
                >
                  <span>Allow Cash on Delivery (COD)</span>
                  <span className="badge text-xs">{offer.allowCod ? "ON" : "OFF"}</span>
                </button>
              </div>
            </div>
          </section>

          <section
            className={`sheet ${underwater ? "border-red" : "border-safe"}`}
            aria-labelledby="guard-h"
            aria-live="polite"
          >
            <div className="sheet-head">
              <h2 id="guard-h" className="flex items-center gap-2">
                <ShieldAlert
                  size={18}
                  className={underwater ? "text-red" : "text-safe"}
                  aria-hidden="true"
                />
                Live profit check
              </h2>
              <span className={`trend-pill ${underwater ? "trend-down" : "trend-up"}`}>
                {underwater ? "Losing money" : "Profitable"}
              </span>
            </div>
            <div className="space-y-3 p-4">
              <dl className="m-0 grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-xs text-muted">Normal real profit</dt>
                  <dd className="num m-0 mt-0.5 text-lg font-bold text-ink">
                    {inr(result.trueMarginPerUnitINR)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Profit with this offer</dt>
                  <dd
                    className={`num m-0 mt-0.5 text-xl font-bold ${
                      underwater ? "text-red" : "text-safe"
                    }`}
                  >
                    {inr(impact.trueMarginPerUnitINR)}{" "}
                    <span className="text-xs font-medium">
                      ({pct(impact.trueMarginPct, 1)})
                    </span>
                  </dd>
                </div>
              </dl>
              <div
                className="compare-bar"
                role="img"
                aria-label={`Profit impact: ${pct(impact.trueMarginPct, 1)} real profit`}
              >
                <span
                  style={{
                    width: underwater
                      ? "100%"
                      : `${Math.min(100, Math.max(6, (impact.trueMarginPct / 40) * 100))}%`,
                    background: underwater
                      ? "linear-gradient(90deg, #f43f5e, #be123c)"
                      : "linear-gradient(90deg, #34d399, #047857)",
                  }}
                />
              </div>
              {underwater && (
                <p className="m-0 text-xs font-semibold text-red" role="alert">
                  This discount loses {inr(impact.trueMarginPerUnitINR)} on every order.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Chat Transcript, Quick Chips & Scorecard */}
        <div className="flex min-w-0 flex-col gap-4">
          <section className="sheet flex min-w-0 flex-col" aria-labelledby="chat-h">
            <div className="sheet-head">
              <h2 id="chat-h">Pitch with {persona.name}</h2>
              <button
                type="button"
                className="btn btn-quiet px-3 text-sm"
                onClick={() => resetConversation(personaId)}
              >
                <RotateCcw size={15} aria-hidden="true" /> Restart
              </button>
            </div>

            <div
              className="flex max-h-[380px] min-h-[240px] flex-col gap-3 overflow-y-auto p-4"
              role="log"
              aria-live="polite"
              aria-label="Negotiation transcript"
            >
              {turns.map((t) =>
                t.role === "founder" ? (
                  <div key={t.id} className="msg-user">
                    <p className="m-0">{t.text}</p>
                    {t.offerSnapshot && (
                      <p className="num m-0 mt-1 text-xs text-muted">
                        Offer: {inr(t.offerSnapshot.offeredPriceINR)} ·{" "}
                        {t.offerSnapshot.allowCod ? "COD" : "Prepaid UPI"} ·{" "}
                        {t.offerSnapshot.freeShipping ? "Free ship" : "Standard"} · Margin{" "}
                        <span
                          className={
                            (t.marginAfterOfferINR ?? 0) <= 0 ? "font-bold text-red" : "font-bold text-safe"
                          }
                        >
                          {inr(t.marginAfterOfferINR ?? 0)}
                        </span>
                      </p>
                    )}
                  </div>
                ) : (
                  <div key={t.id} className="msg-mentor">
                    <p className="m-0">{t.text}</p>
                    {t.sourceLabel && (
                      <span
                        className={`src-badge ${
                          t.sourceLabel === "Live AI" ? "src-live" : "src-local"
                        }`}
                      >
                        {t.sourceLabel === "Live AI" ? (
                          <Zap size={13} aria-hidden="true" />
                        ) : (
                          <BadgeCheck size={13} aria-hidden="true" />
                        )}
                        {t.sourceLabel}
                      </span>
                    )}
                  </div>
                )
              )}
              {busy && (
                <p className="m-0 text-sm text-muted" role="status">
                  Buyer is responding…
                </p>
              )}
            </div>

            {!isComplete && (
              <div className="space-y-3 border-t border-rule p-4">
                <div className="flex flex-wrap gap-2">
                  {quickChips.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      className="btn btn-quiet px-3 text-xs"
                      disabled={busy}
                      onClick={() => {
                        setOffer(chip.patchedOffer);
                        void sendPitch(chip.text, chip.patchedOffer);
                      }}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {error && (
                  <p className="m-0 text-sm font-medium text-red" role="alert">
                    {error}
                  </p>
                )}

                <form onSubmit={handleSubmit} className="flex gap-2">
                  <label htmlFor="buyer-pitch-in" className="sr-only">
                    Your pitch reply
                  </label>
                  <input
                    id="buyer-pitch-in"
                    className="field flex-1"
                    value={draft}
                    maxLength={300}
                    placeholder="Respond to the buyer's objection (max 300 chars)..."
                    disabled={busy}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn"
                    disabled={busy || !draft.trim()}
                    aria-label="Send pitch reply"
                  >
                    <SendHorizontal size={18} aria-hidden="true" />
                  </button>
                </form>
              </div>
            )}
          </section>

          {scorecard && (
            <section className="sheet" aria-labelledby="sc-h">
              <div className="sheet-head">
                <h2 id="sc-h" className="flex items-center gap-2">
                  <span className="icon-badge icon-badge-sm icon-badge-safe" aria-hidden="true">
                    <Trophy size={18} />
                  </span>
                  Pitch scorecard
                </h2>
                <span className="trend-pill trend-flat">Score {scorecard.priceHeldScore}/100</span>
              </div>
              <div className="space-y-3 p-4">
                <div className="glass-card-elevated flex items-center gap-4 p-4">
                  <RadialRing
                    value={scorecard.priceHeldScore}
                    size={72}
                    stroke={9}
                    color={
                      scorecard.priceHeldScore >= 70
                        ? "#34D399"
                        : scorecard.priceHeldScore >= 40
                          ? "#FBBF24"
                          : "#FB7185"
                    }
                  >
                    <span className="num text-base font-bold">{scorecard.priceHeldScore}</span>
                  </RadialRing>
                  <div>
                    <p className="m-0 text-xs text-muted">Price discipline</p>
                    <p className="num m-0 text-xl font-bold">{scorecard.priceHeldScore} / 100</p>
                    <p className="m-0 text-xs text-muted">How well you held your price under pressure.</p>
                  </div>
                </div>
                <dl className="m-0 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted">Profit stayed positive</dt>
                    <dd
                      className={`m-0 mt-0.5 text-xl font-bold ${
                        scorecard.marginProtected ? "text-safe" : "text-red"
                      }`}
                    >
                      {scorecard.marginProtected ? "Yes" : "No"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Final real profit</dt>
                    <dd
                      className={`num m-0 mt-0.5 text-xl font-bold ${
                        scorecard.finalTrueMarginINR <= 0 ? "text-red" : "text-safe"
                      }`}
                    >
                      {inr(scorecard.finalTrueMarginINR)}/order
                    </dd>
                  </div>
                </dl>
                <p className="m-0 text-sm text-muted">
                  <strong>Buyer&apos;s main worry:</strong> {scorecard.topObjection}
                </p>
                <p className="m-0 text-sm text-ink">
                  <strong>Tip:</strong> {scorecard.coachingTip}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button type="button" className="btn-brand" onClick={onGoToRoute}>
                    Use This Pitch on 3 Real Buyers <ArrowRight size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet"
                    onClick={() => resetConversation(personaId)}
                  >
                    Try Another Buyer
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
