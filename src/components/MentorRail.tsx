"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ListChecks,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import type {
  MentorHistoryTurn,
  MentorProposedAction,
  MentorWorkspaceContext,
  SimulationResult,
  VentureInput,
} from "@/types/contracts";
import type { MentorResponsePayload } from "@/engine/mentor";
import type { UserProfileSummary } from "@/lib/persistence";
import type { TabId } from "./WorkbenchHeader";
import { inr } from "./format";
import { FirstRupeeLogo } from "./FirstRupeeLogo";
import { SourcesModal } from "./SourcesModal";

type Source = "Live AI" | "Verified Local Mentor";

interface Msg {
  id: number;
  role: "user" | "mentor";
  text: string;
  source?: Source;
  proposedAction?: MentorProposedAction | null;
  actionApplied?: boolean;
}

const DEFAULT_PROMPTS = [
  "What could lose me money first?",
  "How do I get Customer #1 with ₹0 ads?",
  "What price protects a 20% real profit?",
];

interface Props {
  input: VentureInput;
  result: SimulationResult;
  user: UserProfileSummary | null;
  workspaceContext: MentorWorkspaceContext;
  onUpdateInput: (patch: Partial<VentureInput>) => void;
  onSwitchTab: (tab: TabId) => void;
  onApplyPreOrder: () => void;
}

export function MentorRail({
  input,
  result,
  user,
  workspaceContext,
  onUpdateInput,
  onSwitchTab,
  onApplyPreOrder,
}: Props) {
  const [open, setOpen] = useState(false);
  const [sources, setSources] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [prompts, setPrompts] = useState<string[]>(DEFAULT_PROMPTS);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const next = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);

  const firstName =
    user?.fullName?.trim().split(/\s+/)[0]?.replace(/[^a-zA-Z0-9.-]/g, "") || null;

  function push(m: Omit<Msg, "id">) {
    setMsgs((x) => [...x, { ...m, id: next.current++ }]);
    requestAnimationFrame(() => endRef.current?.scrollIntoView({ block: "nearest" }));
  }

  function clearChat() {
    setMsgs([]);
    setPrompts(DEFAULT_PROMPTS);
    setDraft("");
  }

  function applyProposedAction(msgId: number, action: MentorProposedAction) {
    if (action.type === "update_inputs" && action.patch) {
      onUpdateInput(action.patch);
    } else if (action.type === "switch_tab" && action.targetTab) {
      onSwitchTab(action.targetTab);
    } else if (action.type === "apply_preorder") {
      onApplyPreOrder();
    }
    setMsgs((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, actionApplied: true } : m))
    );
  }

  async function ask(q: string) {
    const question = q.trim().slice(0, 500);
    if (!question || busy) return;

    const historySnapshot: MentorHistoryTurn[] = msgs.slice(-8).map((m) => ({
      role: m.role === "user" ? "user" : "assistant",
      text: m.text.slice(0, 600),
    }));

    push({ role: "user", text: question });
    setDraft("");
    setBusy(true);
    try {
      const res = await fetch("/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input,
          simulation: result,
          question,
          history: historySnapshot,
          workspaceContext,
        }),
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      const data = (await res.json()) as MentorResponsePayload;
      push({
        role: "mentor",
        text: data.reply,
        source: data.mode === "gemini_live" ? "Live AI" : "Verified Local Mentor",
        proposedAction: data.proposedAction ?? null,
      });
      if (Array.isArray(data.suggestedPrompts) && data.suggestedPrompts.length >= 2) {
        setPrompts(data.suggestedPrompts.slice(0, 3));
      }
    } catch {
      push({
        role: "mentor",
        text: "The mentor service did not answer. Your numbers are unchanged; try the question again in a moment.",
      });
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void ask(draft);
  }

  if (!open) {
    return (
      <button
        type="button"
        className="mentor-fab"
        aria-label="Open Business Mentor"
        onClick={() => setOpen(true)}
      >
        <span className="fab-badge" aria-hidden="true">
          <FirstRupeeLogo theme="dark" size={24} showWordmark={false} />
        </span>
        <span>Ask Mentor</span>
      </button>
    );
  }

  return (
    <aside aria-label="Business Mentor" className="mentor-float">
      <div className="rail-head">
        <h2 className="flex items-center gap-2 text-[1.0625rem] font-semibold">
          <Sparkles size={18} aria-hidden="true" /> Business Mentor
        </h2>
        <div className="flex items-center gap-1">
          {msgs.length > 0 && (
            <button
              type="button"
              className="btn btn-quiet px-2.5 text-xs"
              aria-label="Clear chat history"
              onClick={clearChat}
            >
              <RotateCcw size={14} aria-hidden="true" /> Clear
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            aria-label="Close mentor panel"
            onClick={() => setOpen(false)}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div id="mentor-body" className="flex min-h-0 flex-1 flex-col">
        <div className="border-b border-rule px-4 py-3 text-sm">
          <p className="m-0 font-medium text-ink">
            Hi {firstName ?? "Founder"}, I can see your {input.name} numbers
            {input.ideaDescription ? ", idea notes," : ""} and spending plan. Ask me anything—pricing, finding buyers, or fixing risks.
          </p>
          <p className="m-0 mt-1 text-xs text-muted">
            Real profit <span className="num font-semibold">{inr(result.trueMarginPerUnitINR)}</span>/order · Readiness{" "}
            <span className="num font-semibold">{result.readiness.totalScore}</span> · Steps{" "}
            <span className="num">
              {workspaceContext.completedMilestones}/{workspaceContext.totalMilestones}
            </span>
          </p>
        </div>

        <div className="mentor-log" role="log" aria-live="polite" aria-label="Mentor conversation">
          {msgs.map((m) =>
            m.role === "user" ? (
              <p key={m.id} className="msg-user">{m.text}</p>
            ) : (
              <div key={m.id} className="msg-mentor">
                <p className="m-0">{m.text}</p>
                {m.proposedAction && (
                  <button
                    type="button"
                    className={`mt-2 w-full px-3 text-xs ${
                      m.actionApplied ? "btn btn-quiet text-safe" : "btn-brand btn-sm"
                    }`}
                    disabled={m.actionApplied}
                    onClick={() => applyProposedAction(m.id, m.proposedAction!)}
                  >
                    <span className="truncate">
                      {m.actionApplied
                        ? `Applied: ${m.proposedAction.label}`
                        : `Apply: ${m.proposedAction.label}`}
                    </span>
                    {m.actionApplied ? (
                      <Check size={14} aria-hidden="true" />
                    ) : (
                      <ArrowRight size={14} aria-hidden="true" />
                    )}
                  </button>
                )}
                {m.source && (
                  <span className={`src-badge ${m.source === "Live AI" ? "src-live" : "src-local"}`}>
                    {m.source === "Live AI" ? <Zap size={14} aria-hidden="true" /> : <BadgeCheck size={14} aria-hidden="true" />} {m.source}
                  </span>
                )}
              </div>
            )
          )}
          {busy && <p className="m-0 text-sm text-muted" role="status">Mentor is thinking…</p>}
          <div ref={endRef} />
        </div>

        <div className="flex flex-col gap-1.5 border-t border-rule px-3 pt-2.5 pb-2">
          {prompts.map((q) => (
            <button key={q} type="button" className="preset-btn py-2 text-xs" disabled={busy} onClick={() => void ask(q)}>
              {q}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="flex gap-2 border-t border-rule p-3">
          <label htmlFor="mentor-q" className="sr-only">Ask the mentor</label>
          <input
            id="mentor-q"
            className="field min-w-0 flex-1"
            value={draft}
            maxLength={500}
            placeholder="Ask about price, fees, or first buyers..."
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" className="btn shrink-0" aria-label="Send question" disabled={busy}>
            <SendHorizontal size={18} aria-hidden="true" />
          </button>
        </form>
        <div className="px-3 pb-3">
          <button type="button" className="btn btn-quiet w-full" onClick={() => setSources(true)}>
            <ListChecks size={18} aria-hidden="true" /> See 2026 Rate Cards
          </button>
        </div>
      </div>
      {sources && <SourcesModal onClose={() => setSources(false)} />}
    </aside>
  );
}
