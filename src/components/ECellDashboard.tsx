"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { X, BookOpenText, Copy, Check, Users, TrendingUp } from "lucide-react";
import type { ECellCohortRow, ReadinessBreakdown } from "@/types/contracts";
import { GUESSS_INDIA_2025_STATS, SYNTHETIC_ECELL_COHORT } from "@/data/benchmarks-2026";
import type { CohortSummary, UserProfileSummary } from "@/lib/persistence";
import { pct } from "./format";

const STAGES: { id: ECellCohortRow["stage"]; label: string }[] = [
  { id: "idea", label: "Idea" },
  { id: "simulated", label: "Simulated" },
  { id: "margin_positive", label: "Margin positive" },
  { id: "first_sale", label: "First sale" },
];
const ORDER = STAGES.map((s) => s.id);
const stageLabel = (s: ECellCohortRow["stage"]) => STAGES.find((x) => x.id === s)?.label ?? s;

interface Props {
  readiness: ReadinessBreakdown;
  user: UserProfileSummary | null;
  cohort: CohortSummary | null;
  organizerVentures: ECellCohortRow[];
  onCohortJoined: (cohort: CohortSummary) => void;
}

export function ECellDashboard({
  readiness,
  user,
  cohort,
  organizerVentures,
  onCohortJoined,
}: Props) {
  const [stage, setStage] = useState("all");
  const [domain, setDomain] = useState("all");
  const [drawer, setDrawer] = useState(false);
  const [inviteInput, setInviteInput] = useState("");
  const [joinBusy, setJoinBusy] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinSuccess, setJoinSuccess] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!drawer) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawer(false);
        openRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer]);

  const isOrganizer = user?.role === "organizer";
  const activeData: ECellCohortRow[] = isOrganizer
    ? organizerVentures
    : SYNTHETIC_ECELL_COHORT;

  const total = activeData.length;
  const funnel = STAGES.map((s) => ({
    ...s,
    n: activeData.filter((c) => ORDER.indexOf(c.stage) >= ORDER.indexOf(s.id)).length,
  }));
  const cohortConv = total > 0 ? Math.round((funnel[3].n / total) * 100) : 0;
  const domains = Array.from(new Set(activeData.map((c) => c.domain))).sort();
  const rows = activeData.filter(
    (c) => (stage === "all" || c.stage === stage) && (domain === "all" || c.domain === domain)
  );

  const parts: [string, number, number][] = [
    ["Profit per order", readiness.marginScore, 30],
    ["Profit stability", readiness.resilienceScore, 25],
    ["Cash cushion & break-even", readiness.runwayScore, 20],
    ["Launch checklist done", readiness.validationScore, 25],
  ];

  async function copyInvite() {
    if (!cohort?.inviteCode) return;
    try {
      await navigator.clipboard.writeText(cohort.inviteCode);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function handleJoinCohort(e: FormEvent) {
    e.preventDefault();
    if (joinBusy) return;
    setJoinError(null);
    setJoinSuccess(null);
    const code = inviteInput.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      setJoinError("Enter a 6-character college invite code (letters & digits).");
      return;
    }

    setJoinBusy(true);
    try {
      const res = await fetch("/api/cohort", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode: code }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        cohort?: CohortSummary;
        error?: string;
      };
      if (!res.ok || !data.cohort) {
        setJoinError(data.error ?? "Could not join cohort.");
        return;
      }
      onCohortJoined(data.cohort);
      setJoinSuccess(`Joined ${data.cohort.collegeName} (${data.cohort.inviteCode}).`);
      setInviteInput("");
    } catch {
      setJoinError("Network error while joining cohort.");
    } finally {
      setJoinBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#f8fafc] sm:text-3xl">E-Cell Cohort</h1>
        <button ref={openRef} type="button" className="btn btn-quiet" aria-haspopup="dialog" onClick={() => setDrawer(true)}>
          <BookOpenText size={18} aria-hidden="true" /> How readiness is scored
        </button>
      </div>

      {isOrganizer ? (
        <section
          className="rounded-2xl border border-white/12 p-5 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.65)] sm:p-6"
          style={{
            background: "linear-gradient(90deg, rgba(129, 140, 248, 0.10) 0%, #171923 58%)",
            borderLeft: "3px solid #818CF8",
          }}
          aria-labelledby="org-cohort-h"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="icon-badge icon-badge-sm icon-badge-cobalt" aria-hidden="true">
                  <Users size={18} />
                </span>
                <h2 id="org-cohort-h" className="text-lg font-semibold tracking-[-0.025em] text-[#F5F7FA]">
                  {cohort ? cohort.collegeName : user?.orgName || "Organizer Cohort"}
                </h2>
                <span className="meta-pill">Live Supabase cohort</span>
              </div>
              {cohort ? (
                <p className="m-0 text-sm text-secondary">
                  Share this 6-character invite code with your student founders:
                </p>
              ) : (
                <p className="m-0 text-sm text-secondary">
                  Complete organizer setup to generate a college invite code.
                </p>
              )}
            </div>

            {cohort ? (
              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-xl border border-white/14 bg-[#0B0D14]/90 px-4 py-2">
                  <span className="num text-2xl font-semibold tracking-[0.22em] text-[#F5F7FA]">
                    {cohort.inviteCode}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-quiet"
                  onClick={() => void copyInvite()}
                >
                  {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                  {copied ? "Copied code" : "Copy invite code"}
                </button>
              </div>
            ) : (
              <Link
                href="/onboarding"
                className="btn btn-quiet no-underline"
              >
                Set up cohort
              </Link>
            )}
          </div>
        </section>
      ) : (
        <section className="sheet" aria-labelledby="join-cohort-h">
          <div className="sheet-head">
            <h2 id="join-cohort-h">Join E-Cell Cohort</h2>
            <span className="sheet-note">
              {cohort ? `Joined: ${cohort.collegeName}` : "Optional college cohort"}
            </span>
          </div>
          <div className="p-4">
            {user ? (
              <form onSubmit={(e) => void handleJoinCohort(e)} className="flex flex-wrap items-end gap-3">
                <div className="min-w-[200px] flex-1">
                  <label htmlFor="ecell-invite" className="mb-1 block text-sm font-medium">
                    College invite code
                  </label>
                  <input
                    id="ecell-invite"
                    className="field num uppercase"
                    value={inviteInput}
                    maxLength={6}
                    placeholder="e.g. IITB26"
                    onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                  />
                </div>
                <button type="submit" className="btn" disabled={joinBusy}>
                  {joinBusy ? "Joining..." : cohort ? "Switch Cohort" : "Join Cohort"}
                </button>
              </form>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="m-0 text-sm text-muted">
                  Sign in to link your ventures to your college E-Cell cohort using an invite code.
                </p>
                <Link href="/login" className="btn btn-quiet no-underline">
                  Sign in to join
                </Link>
              </div>
            )}
            {joinError && (
              <p className="mt-2 mb-0 text-sm font-medium text-red" role="alert">
                {joinError}
              </p>
            )}
            {joinSuccess && (
              <p className="mt-2 mb-0 text-sm font-medium text-safe" role="status">
                {joinSuccess}
              </p>
            )}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="sheet min-w-0" aria-labelledby="bm-h">
          <div className="sheet-head">
            <h2 id="bm-h" className="flex items-center gap-2">
              <span className="icon-badge icon-badge-sm icon-badge-cobalt" aria-hidden="true">
                <TrendingUp size={18} />
              </span>
              Students making their first real sale
            </h2>
            <span className="sheet-note">GUESSS India 2025 · <span className="num">{GUESSS_INDIA_2025_STATS.sampleSize.toLocaleString("en-IN")}</span> students</span>
          </div>
          <div className="space-y-4 p-4">
            {[
              ["All India student founders", GUESSS_INDIA_2025_STATS.firstSaleIndiaPct, "#FBBF24"],
              ["Global student average", GUESSS_INDIA_2025_STATS.firstSaleGlobalPct, "#38BDF8"],
              [isOrganizer ? "Your E-Cell teams" : "Sample College Teams (demo data)", cohortConv, "#34D399"],
            ].map(([label, v, c]) => (
              <div key={label as string}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium">{label}</span>
                  <span className="num font-semibold">{pct(v as number)}</span>
                </div>
                <div className="bar-track" role="img" aria-label={`${label}: ${v}% first-sale conversion`}>
                  <div className="bar-fill" style={{ width: `${Math.min(100, (v as number) * (100 / 30))}%`, background: c as string }} />
                </div>
              </div>
            ))}
            <p className="text-[0.8125rem] text-muted">
              Source:{" "}
              <a
                href={GUESSS_INDIA_2025_STATS.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-cobalt underline"
              >
                {GUESSS_INDIA_2025_STATS.source}
              </a>
              .
            </p>
          </div>
        </section>

        <section className="sheet min-w-0" aria-labelledby="fn-h">
          <div className="sheet-head">
            <h2 id="fn-h" className="flex items-center gap-2">
              <span className="icon-badge icon-badge-sm icon-badge-safe" aria-hidden="true">
                <Users size={18} />
              </span>
              {isOrganizer ? "Your joined teams" : "Sample college teams"}
            </h2>
            <span className="sheet-note"><span className="num">{total}</span> teams</span>
          </div>
          <ol className="m-0 list-none space-y-3 p-4">
            {funnel.map((f, k) => (
              <li key={f.id}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium">{f.label}</span>
                  <span className="num font-semibold">
                    {f.n}
                    {k > 0 && funnel[k - 1].n > 0 && (
                      <span className="font-normal text-muted"> ({pct((f.n / funnel[k - 1].n) * 100)} of previous)</span>
                    )}
                  </span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${total > 0 ? (f.n / total) * 100 : 0}%`,
                      background: "linear-gradient(90deg, #38BDF8, #6366F1)",
                    }}
                  />
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="sheet min-w-0" aria-labelledby="tb-h">
        <div className="sheet-head">
          <h2 id="tb-h">{isOrganizer ? "Joined student teams" : "Sample College Teams (demo data until real teams join)"}</h2>
          <span className="sheet-note">
            {isOrganizer ? "Live cohort" : "Demo data"} · <span className="num">{rows.length}</span> of <span className="num">{total}</span> shown
          </span>
        </div>
        {!isOrganizer && (
          <p className="m-0 px-4 pt-3 text-sm text-muted">
            Sample college teams calibrated against the GUESSS India 2025 (10% first-sale) baseline until real student teams join your cohort.
          </p>
        )}
        <div className="grid grid-cols-2 gap-3 p-4 sm:max-w-md">
          <div>
            <label htmlFor="f-stage" className="mb-1 block text-sm font-medium">Stage</label>
            <select id="f-stage" className="select" value={stage} onChange={(e) => setStage(e.target.value)}>
              <option value="all">All stages</option>
              {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="f-dom" className="mb-1 block text-sm font-medium">Domain</label>
            <select id="f-dom" className="select" value={domain} onChange={(e) => setDomain(e.target.value)}>
              <option value="all">All domains</option>
              {domains.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
        </div>
        <div className="table-wrap">
          <table className="ledger">
            <caption className="sr-only">Cohort ventures with stage, readiness, true margin and first sale</caption>
            <thead>
              <tr>
                <th scope="col">Team / Idea</th><th scope="col">Category</th><th scope="col">Stage</th>
                <th scope="col" className="text-right">Readiness</th><th scope="col" className="text-right">Real profit %</th><th scope="col" className="text-right">First sale</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-muted">
                    {isOrganizer
                      ? `No student ventures have joined${cohort ? ` with code ${cohort.inviteCode}` : ""} yet.`
                      : "No ventures match these filters."}
                  </td>
                </tr>
              )}
              {rows.map((c) => (
                <tr key={c.id}>
                  <th scope="row" className="font-medium">{c.ventureName}</th>
                  <td>{c.domain}</td>
                  <td>
                    <span className="meta-pill">{stageLabel(c.stage)}</span>
                  </td>
                  <td className="num text-right">{c.readinessScore}</td>
                  <td className="text-right">
                    <span className={`trend-pill ${c.trueMarginPct < 0 ? "trend-down" : "trend-up"}`}>
                      {pct(c.trueMarginPct, 1)}
                    </span>
                  </td>
                  <td className="num text-right">{c.firstSaleINR ? `₹${c.firstSaleINR.toLocaleString("en-IN")}` : "None yet"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className={`drawer-scrim ${drawer ? "is-open" : ""}`} onClick={() => setDrawer(false)} aria-hidden="true" />
      <aside className={`drawer ${drawer ? "is-open" : ""}`} role="dialog" aria-modal="true" aria-labelledby="dr-h" aria-hidden={!drawer} inert={!drawer}>
        <div className="sheet-head">
          <h2 id="dr-h">How readiness is scored</h2>
          <button ref={closeRef} type="button" className="icon-btn" aria-label="Close explainer" onClick={() => { setDrawer(false); openRef.current?.focus(); }}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-4 overflow-y-auto p-4 text-[0.9375rem]">
          <p className="m-0">Readiness adds four numbers out of 100 (30, 25, 20, 25). Every point comes from verified rate-card math, not AI guesswork.</p>
          <ul className="m-0 list-none space-y-3 p-0">
            <li><strong>Profit per order, up to 30.</strong> Real profit as a % of price; full 30 points at 25% profit or higher.</li>
            <li><strong>Profit stability, up to 25.</strong> Share of 2,000 simulated months that end in profit.</li>
            <li><strong>Cash cushion &amp; break-even, up to 20.</strong> Starting cash covering 3 months of expenses plus how fast you break even.</li>
            <li><strong>Launch checklist done, up to 25.</strong> Steps finished on the First-Sale Route out of 8.</li>
          </ul>
          <table className="ledger">
            <caption className="sr-only">Your current score by part</caption>
            <thead><tr><th scope="col">Part</th><th scope="col" className="text-right">Score</th></tr></thead>
            <tbody>
              {parts.map(([l, v, m]) => <tr key={l}><th scope="row" className="font-medium">{l}</th><td className="num text-right">{v} / {m}</td></tr>)}
              <tr><th scope="row">Total</th><td className="num text-right font-bold">{readiness.totalScore} / 100</td></tr>
            </tbody>
          </table>
          <p className="m-0 text-muted">Grades: 70 or more is Ready to Spend, 45 to 69 is Fix Fragilities, below 45 is Do Not Spend Yet.</p>
        </div>
      </aside>
    </div>
  );
}
