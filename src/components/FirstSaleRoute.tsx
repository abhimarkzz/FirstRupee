"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { CircleCheck, OctagonAlert, TriangleAlert, Flame, RotateCcw, Upload, Paperclip, Check } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { MilestoneItem, SpendLogEntry, VentureInput } from "@/types/contracts";
import { computeDrift } from "@/engine/drift";
import { parseSpendLogCsv } from "@/engine/validation";
import { uploadMilestoneProofFile, type MilestoneProofRecord } from "@/lib/persistence";
import { PLAN_DAYS, REVENUE_CATEGORIES, SPEND_CATEGORIES, currentDay, plannedByDay, plannedMonthlySpend } from "./route-helpers";
import { CHART_TOOLTIP_STYLE, count, inr, pct } from "./format";

interface Props {
  input: VentureInput;
  ventureId: string | null;
  milestones: MilestoneItem[];
  proofs: Record<string, MilestoneProofRecord>;
  onToggle: (id: string) => void;
  onSaveProof: (milestoneId: string, patch: Partial<MilestoneProofRecord>) => void;
  log: SpendLogEntry[];
  onAdd: (e: Omit<SpendLogEntry, "id">) => void;
  onImport: (entries: Omit<SpendLogEntry, "id">[]) => void;
  onSimulateOverspend: () => void;
  onResetLog: () => void;
  readinessScore: number;
}

const TONE = {
  safe: { cls: "alert-safe", Icon: CircleCheck, label: "Spending On Track", color: "#34D399" },
  watch: { cls: "alert-watch", Icon: TriangleAlert, label: "Spending Watch", color: "#FBBF24" },
  redline: { cls: "alert-redline", Icon: OctagonAlert, label: "Overspending Alert", color: "#FB7185" },
} as const;

export function FirstSaleRoute({
  input,
  ventureId,
  milestones,
  proofs,
  onToggle,
  onSaveProof,
  log,
  onAdd,
  onImport,
  onSimulateOverspend,
  onResetLog,
  readinessScore,
}: Props) {
  const lastDay = currentDay(log);
  const drift = computeDrift(log, plannedMonthlySpend(input), lastDay);
  const tone = TONE[drift.status];
  const done = milestones.filter((m) => m.completed).length;

  const [day, setDay] = useState(1);
  const [type, setType] = useState<"spend" | "revenue">("spend");
  const [category, setCategory] = useState<string>(SPEND_CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvSuccess, setCsvSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [openProofId, setOpenProofId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [proofError, setProofError] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const proofFileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const cats: readonly string[] = type === "spend" ? SPEND_CATEGORIES : REVENUE_CATEGORIES;

  function submit(e: FormEvent) {
    e.preventDefault();
    const n = Math.round(Number(amount));
    if (!n || n <= 0) return;
    onAdd({ day: Math.min(PLAN_DAYS, Math.max(1, Math.round(day))), category, amountINR: n, type, note: "" });
    setAmount("");
  }

  async function handleCsvFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setCsvError(null);
    setCsvSuccess(null);

    if (file.size > 256 * 1024) {
      setCsvError("CSV file exceeds 256 KB limit.");
      return;
    }

    const text = await file.text();
    const parsed = parseSpendLogCsv(text);
    if (!parsed.ok) {
      setCsvError(parsed.error);
      return;
    }

    onImport(parsed.entries);
    setCsvSuccess(`Imported ${parsed.entries.length} ledger ${parsed.entries.length === 1 ? "entry" : "entries"}.`);
  }

  function openProofEditor(milestoneId: string) {
    if (openProofId === milestoneId) {
      setOpenProofId(null);
      setProofError(null);
      return;
    }
    setOpenProofId(milestoneId);
    setNoteDraft(proofs[milestoneId]?.proofNote ?? "");
    setProofError(null);
  }

  function saveProofNote(milestoneId: string) {
    const trimmed = noteDraft.trim().slice(0, 240);
    onSaveProof(milestoneId, { proofNote: trimmed });
    setOpenProofId(null);
    setProofError(null);
  }

  async function handleProofFile(milestoneId: string, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setProofError(null);
    setUploadingId(milestoneId);
    try {
      const res = await uploadMilestoneProofFile({
        ventureId,
        milestoneId,
        file,
      });
      if (!res.ok) {
        setProofError(res.error);
        return;
      }
      onSaveProof(milestoneId, { proofUrl: res.proofUrl });
    } finally {
      setUploadingId(null);
    }
  }

  const series = Array.from({ length: PLAN_DAYS }, (_, k) => {
    const d = k + 1;
    const actual = log.filter((l) => l.type === "spend" && l.day <= d).reduce((s, l) => s + l.amountINR, 0);
    return { day: d, planned: Math.round(plannedByDay(input, d)), actual: d <= lastDay ? actual : null };
  });
  const sorted = [...log].sort((a, b) => b.day - a.day);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#f8fafc] sm:text-3xl">First-Sale Route</h1>
        <p className="m-0 mt-1 text-sm leading-relaxed text-secondary">
          Week-by-week plan and spending tracker for your first real sales.
        </p>
      </div>

      <section className={`alert ${tone.cls}`} role="status" aria-live="polite" aria-label="Spending alert status">
        <span
          className={`icon-badge shrink-0 ${
            drift.status === "safe"
              ? "icon-badge-safe"
              : drift.status === "watch"
                ? "icon-badge-amber"
                : "icon-badge-red"
          }`}
          aria-hidden="true"
        >
          <tone.Icon size={20} />
        </span>
        <div className="min-w-0 flex-1 basis-64">
          <p className="font-semibold">
            {tone.label}: <span className="num">{drift.driftPct > 0 ? "+" : drift.driftPct < 0 ? "−" : ""}{pct(Math.abs(drift.driftPct))}</span> vs. plan
          </p>
          <p className="text-sm">{drift.alertMessage.replace(/^(Overspending Alert|Spending Watch|REDLINE|WATCH): /, "")}</p>
          <p className="mt-1 text-sm font-medium">Next step: {drift.nextAction}</p>
        </div>
      </section>

      {(input.ideaDescription || (input.customFirstSteps && input.customFirstSteps.length > 0)) && (
        <section className="callout" aria-label="Custom idea plan notes">
          <CircleCheck size={20} className="shrink-0 text-cobalt" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="m-0 font-semibold text-ink">
              Tailored checklist active{input.ideaDescription ? `: “${input.ideaDescription.slice(0, 120)}${input.ideaDescription.length > 120 ? "…" : ""}”` : ""}
            </p>
            {input.customFirstSteps && input.customFirstSteps.length > 0 && (
              <p className="m-0 mt-1 text-xs text-muted">
                First steps woven below: {input.customFirstSteps.join(" · ")}
              </p>
            )}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <section className="sheet min-w-0" aria-labelledby="ms-h">
          <div className="sheet-head">
            <h2 id="ms-h">Four-week launch checklist</h2>
            <span className="sheet-note">
              <span className="num">{done}</span> of {milestones.length} done · Readiness <span className="num">{readinessScore}</span>
            </span>
          </div>
          <div className="flex items-center gap-3 border-b border-rule px-4 py-3">
            <div className="bar-track flex-1" role="img" aria-label={`${done} of ${milestones.length} milestones complete`}>
              <div
                className="bar-fill"
                style={{
                  width: `${milestones.length ? (done / milestones.length) * 100 : 0}%`,
                  background: "linear-gradient(90deg, #38BDF8, #6366F1)",
                }}
              />
            </div>
            <span className="num shrink-0 text-sm font-bold text-cobalt">
              {milestones.length ? Math.round((done / milestones.length) * 100) : 0}%
            </span>
          </div>
          <ol className="m-0 list-none p-0">
            {milestones.map((m) => {
              const proof = proofs[m.id];
              const isOpen = openProofId === m.id;
              return (
                <li key={m.id} className="timeline-row">
                  <input id={`ms-${m.id}`} type="checkbox" className="check" checked={m.completed} onChange={() => onToggle(m.id)} aria-describedby={`ms-p-${m.id}`} />
                  <label htmlFor={`ms-${m.id}`} className="min-w-0 cursor-pointer">
                    <span className="num inline-flex items-center rounded-md bg-[var(--tint-cobalt)] px-2 py-0.5 text-xs font-semibold text-cobalt">
                      Week {m.week}
                    </span>
                    <span className={`mt-1 block font-semibold ${m.completed ? "text-safe" : ""}`}>{m.title}</span>
                  </label>
                  <p id={`ms-p-${m.id}`} className="col-start-2 m-0 text-sm text-muted">
                    Proof: {m.proofRequired}
                    {m.targetCostINR > 0 && <> Budget <span className="num">{inr(m.targetCostINR)}</span>.</>}
                  </p>
                  <div className="col-start-2 mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-quiet px-3 text-xs"
                      onClick={() => openProofEditor(m.id)}
                    >
                      <Paperclip size={14} aria-hidden="true" />
                      {proof?.proofNote || proof?.proofUrl ? "Edit proof" : "Attach proof"}
                    </button>
                    {proof?.proofNote && (
                      <span className="text-xs text-muted">Note: {proof.proofNote}</span>
                    )}
                    {proof?.proofUrl && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-safe">
                        <Check size={13} aria-hidden="true" /> File attached
                      </span>
                    )}
                  </div>

                  {isOpen && (
                    <div className="glass-card-elevated col-start-2 mt-2 space-y-2 p-3.5">
                      <div className="flex flex-wrap gap-2">
                        <label htmlFor={`proof-note-${m.id}`} className="sr-only">
                          Proof note
                        </label>
                        <input
                          id={`proof-note-${m.id}`}
                          className="field flex-1 text-sm"
                          value={noteDraft}
                          maxLength={240}
                          placeholder="Short proof note or UPI ref..."
                          onChange={(e) => setNoteDraft(e.target.value)}
                        />
                        <button
                          type="button"
                          className="btn px-3 text-sm"
                          onClick={() => saveProofNote(m.id)}
                        >
                          Save note
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-muted">PNG, JPEG, or PDF up to 3 MB</span>
                        <input
                          ref={(el) => {
                            proofFileRefs.current[m.id] = el;
                          }}
                          type="file"
                          accept="image/png,image/jpeg,application/pdf"
                          className="sr-only"
                          aria-label={`Upload proof file for ${m.title}`}
                          onChange={(e) => void handleProofFile(m.id, e)}
                        />
                        <button
                          type="button"
                          className="btn btn-quiet px-3 text-xs"
                          disabled={uploadingId === m.id}
                          onClick={() => proofFileRefs.current[m.id]?.click()}
                        >
                          <Upload size={14} aria-hidden="true" />
                          {uploadingId === m.id ? "Uploading..." : "Upload file"}
                        </button>
                      </div>
                      {proofError && (
                        <p className="m-0 text-xs font-medium text-red" role="alert">
                          {proofError}
                        </p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        <section className="sheet min-w-0" aria-labelledby="lg-h">
          <div className="sheet-head">
            <h2 id="lg-h">Money spent &amp; earned</h2>
            <span className="sheet-note">
              Spent <span className="num">{inr(drift.totalSpentINR)}</span> · Earned <span className="num">{inr(drift.totalEarnedINR)}</span>
            </span>
          </div>
          <form onSubmit={submit} className="grid grid-cols-2 gap-3 p-4">
            <fieldset className="col-span-2 m-0 flex gap-2 border-0 p-0" aria-label="Entry type">
              {(["spend", "revenue"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={type === t}
                  className="preset-btn flex-1 text-center"
                  onClick={() => {
                    setType(t);
                    setCategory(t === "spend" ? SPEND_CATEGORIES[0] : REVENUE_CATEGORIES[0]);
                  }}
                >
                  {t === "spend" ? "Spend" : "Revenue"}
                </button>
              ))}
            </fieldset>
            <div>
              <label htmlFor="lg-day" className="mb-1 block text-sm font-medium">Day (1 to {PLAN_DAYS})</label>
              <input id="lg-day" type="number" inputMode="numeric" min={1} max={PLAN_DAYS} className="field num" value={day} onChange={(e) => setDay(Number(e.target.value))} />
            </div>
            <div>
              <label htmlFor="lg-cat" className="mb-1 block text-sm font-medium">Category</label>
              <select id="lg-cat" className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                {cats.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label htmlFor="lg-amt" className="mb-1 block text-sm font-medium">Amount in rupees</label>
              <input id="lg-amt" type="number" inputMode="numeric" min={1} className="field num" value={amount} placeholder="1500" onChange={(e) => setAmount(e.target.value)} />
            </div>
            <button type="submit" className="btn col-span-2 sm:col-span-1">Add entry</button>
            <button type="button" className="btn btn-quiet col-span-2 sm:col-span-1" onClick={onSimulateOverspend}>
              <Flame size={18} aria-hidden="true" /> Simulate Ad Overspend
            </button>

            <div className="col-span-2 border-t border-rule pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted">
                  CSV columns: <code className="num">day,category,type,amountINR,note</code>
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  aria-label="Upload CSV expense log"
                  onChange={(e) => void handleCsvFile(e)}
                />
                <button
                  type="button"
                  className="btn btn-quiet"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={16} aria-hidden="true" /> Import CSV
                </button>
              </div>
              {csvError && (
                <p className="mt-2 mb-0 text-sm font-medium text-red" role="alert">
                  {csvError}
                </p>
              )}
              {csvSuccess && (
                <p className="mt-2 mb-0 text-sm font-medium text-safe" role="status">
                  {csvSuccess}
                </p>
              )}
            </div>
          </form>
        </section>
      </div>

      <section className="sheet min-w-0" aria-labelledby="burn-h">
        <div className="sheet-head">
          <h2 id="burn-h">Planned vs. actual spending</h2>
          <span className="sheet-note">Total spent over <span className="num">{PLAN_DAYS}</span> days · Plan <span className="num">{inr(plannedMonthlySpend(input))}</span></span>
        </div>
        <figure className="m-0 px-2 pt-3 pb-3">
          <figcaption className="sr-only">
            Line chart of cumulative spend. Planned reaches {inr(plannedMonthlySpend(input))} by day {PLAN_DAYS}; actual is {inr(drift.totalSpentINR)} by day {lastDay}.
          </figcaption>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 260 }}>
              <LineChart data={series} margin={{ top: 10, right: 20, bottom: 4, left: 0 }}>
                <defs>
                  <linearGradient id="burnPlanned" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#6366F1" />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255, 255, 255, 0.08)" strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="day" type="number" domain={[1, PLAN_DAYS]} ticks={[1, 5, 10, 15, 20, 25, 30]} tick={{ fontSize: 12, fill: "#9CA3AF", fontFamily: "var(--font-num)" }} tickLine={false} axisLine={{ stroke: "rgba(255, 255, 255, 0.10)" }} />
                <YAxis width={56} tickFormatter={(v: number) => (v >= 1000 ? `${inr(v / 1000)}k` : inr(v))} tick={{ fontSize: 12, fill: "#9CA3AF", fontFamily: "var(--font-num)" }} tickLine={false} axisLine={false} />
                <Tooltip labelFormatter={(d) => `Day ${d}`} formatter={(v, n) => [inr(Number(v)), n === "planned" ? "Planned" : "Actual"]} contentStyle={CHART_TOOLTIP_STYLE} />
                <Line type="linear" dataKey="planned" stroke="url(#burnPlanned)" strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
                <Line type="stepAfter" dataKey="actual" stroke={tone.color} strokeWidth={3} dot={false} connectNulls={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 px-3 pt-1 text-[0.8125rem] text-muted">
            <li><span className="legend-dot" style={{ background: "#6366F1" }} />Planned</li>
            <li><span className="legend-dot" style={{ background: tone.color }} />Actual ({tone.label})</li>
          </ul>
        </figure>
      </section>

      <section className="sheet min-w-0" aria-labelledby="ent-h">
        <div className="sheet-head">
          <h2 id="ent-h">Entries</h2>
          <button type="button" className="btn btn-quiet" onClick={onResetLog}>
            <RotateCcw size={16} aria-hidden="true" /> Reset log
          </button>
        </div>
        <div className="table-wrap">
          <table className="ledger">
            <thead>
              <tr><th scope="col">Day</th><th scope="col">Category</th><th scope="col">Type</th><th scope="col" className="text-right">Amount</th></tr>
            </thead>
            <tbody>
              {sorted.map((l) => (
                <tr key={l.id}>
                  <td className="num">{count(l.day)}</td>
                  <td>{l.category}</td>
                  <td>{l.type === "spend" ? "Spend" : "Revenue"}</td>
                  <td className={`num text-right ${l.type === "spend" ? "" : "text-safe"}`}>{l.type === "spend" ? inr(-l.amountINR) : `+${inr(l.amountINR)}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
