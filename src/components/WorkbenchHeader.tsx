"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { LogIn, LogOut, Presentation, RotateCcw, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import type { ReadinessBreakdown, SimulationResult, VentureInput } from "@/types/contracts";
import type { UserProfileSummary } from "@/lib/persistence";
import { FirstRupeeLogo } from "./FirstRupeeLogo";
import { ExportReportButton } from "./ExportReportButton";
import { ProfileCard } from "./ProfileCard";
import { RadialRing } from "./viz";
import type { VentureListItem } from "./route-helpers";

export type TabId = "simulator" | "risk" | "buyer" | "route" | "cohort";

const TABS: { id: TabId; label: string }[] = [
  { id: "simulator", label: "Simulator" },
  { id: "risk", label: "Risk & Pricing" },
  { id: "buyer", label: "Buyer Lab" },
  { id: "route", label: "First-Sale Route" },
  { id: "cohort", label: "E-Cell Cohort" },
];

interface Props {
  tab: TabId;
  onTab: (t: TabId) => void;
  ventures: VentureListItem[];
  presetId: string;
  onPreset: (id: string) => void;
  input: VentureInput;
  result: SimulationResult;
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
  input,
  result,
  readiness,
  demoMode,
  onToggleDemo,
  onReset,
  user,
  onSignOut,
}: Props) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [showProfile, setShowProfile] = useState(false);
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
  const ringColor = g === "Ready to Spend" ? "#34D399" : g === "Fix Fragilities" ? "#FBBF24" : "#FB7185";
  const Icon = g === "Ready to Spend" ? ShieldCheck : g === "Fix Fragilities" ? ShieldAlert : ShieldX;

  const displayName = user?.fullName || user?.email || "Founder";
  const initials =
    displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "F";
  const roleLabel =
    user?.role === "organizer" ? "Organizer" : user?.role === "student" ? "Student" : "Founder";

  return (
    <header className="app-header sticky top-0 z-30 border-b border-white/[0.09] bg-[#0E1018]/86 shadow-[0_14px_34px_-18px_rgba(0,0,0,0.75)] backdrop-blur-xl print:hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-indigo-400/60 to-transparent"
        style={{
          backgroundImage:
            "linear-gradient(90deg, transparent 0%, rgba(56, 189, 248, 0.36) 24%, rgba(129, 140, 248, 0.62) 50%, rgba(167, 139, 250, 0.38) 76%, transparent 100%)",
        }}
      />

      {/* Row 1: brand · tabs · readiness + user + sign out */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center gap-2.5 px-4 py-3 sm:gap-3 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg no-underline"
          aria-label="FirstRupee home"
        >
          <FirstRupeeLogo theme="dark" size={26} />
        </Link>

        <div
          className="tabs-pill order-last flex w-full min-w-0 items-center gap-1 overflow-x-auto rounded-full border border-white/[0.08] bg-[#0B0D14]/90 p-1 xl:order-none xl:mx-auto xl:w-auto"
          role="tablist"
          aria-label="Workbench sections"
        >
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
              className={`tab-pill min-h-[44px] cursor-pointer rounded-full px-3.5 text-sm font-semibold whitespace-nowrap transition-all ${
                tab === t.id
                  ? "bg-[linear-gradient(135deg,#2563EB_0%,#6366F1_52%,#7C3AED_100%)] text-white shadow-[0_6px_18px_-6px_rgba(99,102,241,0.65)]"
                  : "text-[#CBD5E1] hover:bg-white/[0.05] hover:text-[#F5F7FA]"
              }`}
              aria-selected={tab === t.id}
              aria-controls="panel"
              onClick={() => onTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <div
            className="readiness-chip inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.10] bg-[#161925] py-1 pl-1.5 pr-3"
            role="status"
            aria-label={`Readiness score ${readiness.totalScore} of 100, ${g}`}
          >
            <RadialRing value={readiness.totalScore} size={34} stroke={4} color={ringColor}>
              <Icon size={14} color={ringColor} aria-hidden="true" />
            </RadialRing>
            <span className="leading-tight">
              <span className="block text-[0.65rem] font-medium tracking-wider text-[#9CA3AF] uppercase">
                Readiness
              </span>
              <span className="num text-sm font-bold" style={{ color: ringColor }}>
                {readiness.totalScore}
                <span className="hidden font-medium text-[#D1D5DB] md:inline xl:hidden min-[1400px]:inline">
                  {" "}
                  · {g}
                </span>
              </span>
            </span>
          </div>

          {user ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Open your profile"
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.10] bg-[#161925]/90 p-1 text-left transition-colors hover:border-white/[0.20] hover:bg-[#1E2232] focus-visible:outline-2 sm:pr-3"
                onClick={() => setShowProfile(true)}
              >
                {user.avatarUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={user.avatarUrl}
                    alt={displayName}
                    width={34}
                    height={34}
                    referrerPolicy="no-referrer"
                    className="h-[34px] w-[34px] shrink-0 rounded-full border border-white/20 object-cover"
                  />
                ) : (
                  <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#2563EB,#4F46E5)] text-xs font-semibold text-white">
                    {initials}
                  </span>
                )}
                <span className="hidden text-xs font-semibold text-[#D1D5DB] sm:inline">
                  {roleLabel}
                </span>
              </button>

              <button
                type="button"
                aria-label="Sign out"
                onClick={onSignOut}
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/[0.10] bg-[#161925]/90 px-3 text-sm font-medium whitespace-nowrap text-[#D1D5DB] transition-colors hover:border-white/[0.20] hover:bg-[#1E2232] hover:text-white"
              >
                <LogOut size={16} aria-hidden="true" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/[0.10] bg-[#161925]/90 px-3.5 text-sm font-medium whitespace-nowrap text-[#D1D5DB] no-underline transition-colors hover:border-white/[0.20] hover:bg-[#1E2232] hover:text-white"
            >
              <LogIn size={16} aria-hidden="true" /> Sign in
            </Link>
          )}
        </div>
      </div>

      {/* Row 2: venture picker · demo / reset / export toolbar */}
      <div className="border-t border-white/[0.06] bg-white/[0.015] py-2">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center gap-2 px-4 sm:px-6">
          <div className="w-full min-w-0 sm:w-56 lg:w-64">
            <label htmlFor="hdr-preset" className="sr-only">
              Venture preset
            </label>
            <select
              id="hdr-preset"
              className="select rounded-full border border-white/[0.12] bg-[#0B0D14] px-4 pr-9 text-sm font-medium text-[#F5F7FA] transition-colors hover:border-white/[0.22]"
              value={presetId}
              onChange={(e) => onPreset(e.target.value)}
            >
              {ventures.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">
            <button
              type="button"
              className={`inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-all sm:flex-none ${
                demoMode
                  ? "border border-transparent bg-[linear-gradient(135deg,#2563EB_0%,#6366F1_52%,#7C3AED_100%)] text-white shadow-[0_6px_18px_-6px_rgba(99,102,241,0.65)] hover:opacity-95"
                  : "border border-white/[0.10] bg-[#161925]/90 text-[#D1D5DB] hover:border-white/[0.20] hover:bg-[#1E2232] hover:text-white"
              }`}
              aria-pressed={demoMode}
              onClick={onToggleDemo}
            >
              <Presentation size={16} aria-hidden="true" /> Judge Demo
            </button>
            <button
              type="button"
              className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.10] bg-[#161925]/90 px-4 text-sm font-medium whitespace-nowrap text-[#D1D5DB] transition-colors hover:border-white/[0.20] hover:bg-[#1E2232] hover:text-white sm:flex-none"
              onClick={onReset}
            >
              <RotateCcw size={16} aria-hidden="true" /> Reset
            </button>
            <ExportReportButton input={input} result={result} />
          </div>
        </div>
      </div>

      {showProfile && user && (
        <ProfileCard
          user={user}
          onClose={() => setShowProfile(false)}
          onSignOut={() => {
            setShowProfile(false);
            onSignOut();
          }}
        />
      )}
    </header>
  );
}
