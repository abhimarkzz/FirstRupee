"use client";

import { useRef, useState, type FormEvent } from "react";
import { BadgeCheck, PanelRightClose, PanelRightOpen, SendHorizontal, Sparkles, Zap, ListChecks } from "lucide-react";
import type { SimulationResult, VentureInput } from "@/types/contracts";
import { inr } from "./format";
import { SourcesModal } from "./SourcesModal";

type Source = "Live AI" | "Verified Local Mentor";

interface Msg {
  id: number;
  role: "user" | "mentor";
  text: string;
  source?: Source;
}

const STARTERS = [
  "What could lose me money first?",
  "How do I get Customer #1 with ₹0 ads?",
  "Are platform fees eating too much of my price?",
];

export function MentorRail({ input, result }: { input: VentureInput; result: SimulationResult }) {
  const [open, setOpen] = useState(true);
  const [sources, setSources] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const next = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);

  function push(m: Omit<Msg, "id">) {
    setMsgs((x) => [...x, { ...m, id: next.current++ }]);
    requestAnimationFrame(() => endRef.current?.scrollIntoView({ block: "nearest" }));
  }

  async function ask(q: string) {
    const question = q.trim().slice(0, 400);
    if (!question || busy) return;
    push({ role: "user", text: question });
    setDraft("");
    setBusy(true);
    try {
      const res = await fetch("/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, simulation: result, question }),
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      const data = (await res.json()) as { mode: "gemini_live" | "offline_verified"; reply: string };
      push({ role: "mentor", text: data.reply, source: data.mode === "gemini_live" ? "Live AI" : "Verified Local Mentor" });
    } catch {
      push({ role: "mentor", text: "The mentor service did not answer. Your numbers are unchanged; try the question again in a moment." });
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void ask(draft);
  }

  return (
    <aside aria-label="Business Mentor" className={`rail ${open ? "rail-open" : "rail-closed"}`}>
      <div className="rail-head">
        {open && (
          <h2 className="flex items-center gap-2 text-[1.0625rem] font-semibold">
            <Sparkles size={18} aria-hidden="true" /> Business Mentor
          </h2>
        )}
        <button type="button" className="icon-btn" aria-expanded={open} aria-controls="mentor-body" aria-label={open ? "Collapse mentor panel" : "Expand mentor panel"} onClick={() => setOpen((o) => !o)}>
          {open ? <PanelRightClose size={20} aria-hidden="true" /> : <PanelRightOpen size={20} aria-hidden="true" />}
        </button>
      </div>

      <div id="mentor-body" hidden={!open} className="flex min-h-0 flex-1 flex-col">
        <p className="px-4 pt-3 text-sm text-muted">
          Based on your numbers: real profit <span className="num">{inr(result.trueMarginPerUnitINR)}</span>/order, Readiness <span className="num">{result.readiness.totalScore}</span>.
        </p>
        <div className="flex flex-col gap-2 p-4">
          {STARTERS.map((q) => (
            <button key={q} type="button" className="preset-btn" disabled={busy} onClick={() => void ask(q)}>{q}</button>
          ))}
        </div>
        <div className="mentor-log" role="log" aria-live="polite" aria-label="Mentor conversation">
          {msgs.map((m) =>
            m.role === "user" ? (
              <p key={m.id} className="msg-user">{m.text}</p>
            ) : (
              <div key={m.id} className="msg-mentor">
                <p className="m-0">{m.text}</p>
                {m.source && (
                  <span className={`src-badge ${m.source === "Live AI" ? "src-live" : "src-local"}`}>
                    {m.source === "Live AI" ? <Zap size={14} aria-hidden="true" /> : <BadgeCheck size={14} aria-hidden="true" />} {m.source}
                  </span>
                )}
              </div>
            ),
          )}
          {busy && <p className="m-0 text-sm text-muted" role="status">Mentor is thinking</p>}
          <div ref={endRef} />
        </div>
        <form onSubmit={submit} className="flex gap-2 border-t border-rule p-3">
          <label htmlFor="mentor-q" className="sr-only">Ask the mentor</label>
          <input id="mentor-q" className="field flex-1" value={draft} maxLength={400} placeholder="Ask about your numbers" onChange={(e) => setDraft(e.target.value)} />
          <button type="submit" className="btn" aria-label="Send question" disabled={busy}><SendHorizontal size={18} aria-hidden="true" /></button>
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
