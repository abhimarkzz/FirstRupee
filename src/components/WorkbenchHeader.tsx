"use client";

import { useRef, type KeyboardEvent } from "react";
import Link from "next/link";
import { LogIn, LogOut, Presentation, RotateCcw, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import type { ReadinessBreakdown } from "@/types/contracts";
import type { UserProfileSummary } from "@/lib/persistence";
import type { VentureListItem } from "./route-helpers";

export type TabId = "simulator" | "route" | "cohort";

const TABS: { id: TabId; label: string }[] = [
  { id: "simulator", label: "Simulator" },
  { id: "route", label: "First-Sale Route" },
  { id: "cohort", label: "E-Cell Cohort" },
];

interface Props {
  tab: TabId;
  onTab: (t: TabId) => void;
  ventures: VentureListItem[];
  presetId: string;
  onPreset: (id: string) => void;
  readiness: ReadinessBreakdown;
  demoMode: boolean;
  onToggleDemo: () => void;
  onReset: () => void;
  user: UserProfileSummary | null;
  onSignOut: () => void;
}

export function WorkbenchHeader({
  tab,
  onTab,
  ventures,
  presetId,
  onPreset,
  readiness,
  demoMode,
  onToggleDemo,
  onReset,
  user,
  onSignOut,
}: Props) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  function onKey(e: KeyboardEvent, idx: number) {
    let n = -1;
    if (e.key === "ArrowRight") n = (idx + 1) % TABS.length;
    else if (e.key === "ArrowLeft") n = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = TABS.length - 1;
    if (n < 0) return;
    e.preventDefault();
    onTab(TABS[n].id);
    refs.current[TABS[n].id]?.focus();
  }
  const g = readiness.grade;
  const tone = g === "Ready to Spend" ? "pill-safe" : g === "Fix Fragilities" ? "pill-warn" : "pill-bad";
  const Icon = g === "Ready to Spend" ? ShieldCheck : g === "Fix Fragilities" ? ShieldAlert : ShieldX;

  const displayName = user?.fullName || user?.email || "Founder";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "F";
  const roleLabel =
    user?.role === "organizer"
      ? "Organizer"
      : user?.role === "student"
        ? "Student"
        : "Account";

  return (
    <header className="app-header">
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center gap-x-4 gap-y-3 px-4 pt-3 sm:px-6">
        <p className="font-[family-name:var(--font-display)] text-xl font-bold">PehlaRupee</p>

        <div className="order-3 w-full min-w-0 sm:order-none sm:w-auto sm:flex-1 sm:max-w-xs">
          <label htmlFor="hdr-preset" className="sr-only">
            Venture preset
          </label>
          <select id="hdr-preset" className="select" value={presetId} onChange={(e) => onPreset(e.target.value)}>
            {ventures.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="order-4 flex w-full flex-wrap items-center gap-2 sm:order-none sm:ml-auto sm:w-auto">
          <button type="button" className={`btn flex-1 sm:flex-none ${demoMode ? "" : "btn-quiet"}`} aria-pressed={demoMode} onClick={onToggleDemo}>
            <Presentation size={18} aria-hidden="true" /> Judge Demo Mode
          </button>
          <button type="button" className="btn btn-quiet flex-1 sm:flex-none" onClick={onReset}>
            <RotateCcw size={18} aria-hidden="true" /> Reset
          </button>
        </div>

        <div className={`pill ${tone}`} role="status" aria-label={`Readiness score ${readiness.totalScore} of 100, ${g}`}>
          <Icon size={18} aria-hidden="true" />
          <span>
            Readiness <span className="num">{readiness.totalScore}</span>
            <span className="hidden sm:inline"> · {g}</span>
          </span>
        </div>

        {user ? (
          <div className="order-5 flex w-full flex-wrap items-center justify-between gap-2 border-t border-rule pt-2 sm:order-none sm:w-auto sm:border-t-0 sm:pt-0">
            <div className="flex min-w-0 items-center gap-2">
              {user.avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={user.avatarUrl}
                  alt={displayName}
                  width={32}
                  height={32}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-full border border-rule object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-rule bg-canvas text-xs font-bold text-ink"
                >
                  {initials}
                </span>
              )}
              <span className="max-w-[120px] truncate text-sm font-medium">{displayName}</span>
              <span className="badge text-xs">{roleLabel}</span>
            </div>
            <button type="button" className="btn btn-quiet px-3 text-sm" onClick={onSignOut}>
              <LogOut size={16} aria-hidden="true" /> Sign out
            </button>
          </div>
        ) : (
          <div className="order-5 flex items-center gap-2 sm:order-none">
            <Link href="/login" className="btn btn-quiet px-3 text-sm no-underline">
              <LogIn size={16} aria-hidden="true" /> Sign in
            </Link>
          </div>
        )}
      </div>

      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6">
        <div className="tablist" role="tablist" aria-label="Workbench sections">
          {TABS.map((t, idx) => (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[t.id] = el;
              }}
              tabIndex={tab === t.id ? 0 : -1}
              onKeyDown={(e) => onKey(e, idx)}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              className="tab"
              aria-selected={tab === t.id}
              aria-controls="panel"
              onClick={() => onTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
