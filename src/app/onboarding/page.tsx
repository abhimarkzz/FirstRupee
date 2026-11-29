"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, Check, Copy, UserCheck } from "lucide-react";
import { AuthLayout } from "@/components/AuthLayout";

type Role = "student" | "organizer";
type FounderStage = "have_startup" | "building_idea";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [role, setRole] = useState<Role | null>(null);
  const [founderStage, setFounderStage] = useState<FounderStage>("building_idea");
  const [inviteCode, setInviteCode] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function chooseRole(selected: Role) {
    setRole(selected);
    setError(null);
    setStep(2);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!role || busy) return;
    setError(null);
    setBusy(true);

    try {
      const payload =
        role === "student"
          ? {
              role: "student" as const,
              founderStage,
              inviteCode: inviteCode.trim().toUpperCase(),
            }
          : {
              role: "organizer" as const,
              collegeName: collegeName.trim(),
            };

      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        inviteCode?: string;
        error?: string;
      };

      if (!res.ok) {
        setError(data.error ?? "Could not save onboarding.");
        return;
      }

      if (role === "organizer" && data.inviteCode) {
        setGeneratedCode(data.inviteCode);
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Network error while saving onboarding. Check your connection and retry.");
    } finally {
      setBusy(false);
    }
  }

  async function copyCode() {
    if (!generatedCode) return;
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const heading =
    step === 1
      ? "How will you use FirstRupee?"
      : role === "student"
        ? "Where are you right now?"
        : "Set up your E-Cell cohort";

  return (
    <AuthLayout
      headline="Two quick questions, then your workbench opens."
      subtext="Tell us how you'll use FirstRupee so we can tailor your ledger, cohort, and First-Sale Route."
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-muted">Set up your workspace</span>
        <span className="num text-sm font-medium text-muted">Step {step} of 2</span>
      </div>

      <h1 className="mt-3 text-[1.625rem] font-semibold leading-tight tracking-[-0.025em] text-[#f8fafc]">{heading}</h1>

      <div className="mt-6">
        {step === 1 && (
          <div className="grid grid-cols-1 gap-3.5">
            <button
              type="button"
              className="bento-card flex items-start gap-3.5 p-5 text-left transition-[transform,border-color] duration-150 hover:-translate-y-px hover:border-white/22"
              onClick={() => chooseRole("student")}
            >
              <span className="icon-badge icon-badge-cobalt" aria-hidden="true">
                <UserCheck size={20} />
              </span>
              <span className="flex flex-col gap-1">
                <span className="font-semibold text-ink">Student Founder</span>
                <span className="text-sm leading-relaxed text-secondary">
                  Stress-test margins, Monte Carlo survival, and your First-Sale Route.
                </span>
              </span>
            </button>

            <button
              type="button"
              className="bento-card flex items-start gap-3.5 p-5 text-left transition-[transform,border-color] duration-150 hover:-translate-y-px hover:border-white/22"
              onClick={() => chooseRole("organizer")}
            >
              <span className="icon-badge icon-badge-safe" aria-hidden="true">
                <Building2 size={20} />
              </span>
              <span className="flex flex-col gap-1">
                <span className="font-semibold text-ink">E-Cell, Organizer, or Mentor</span>
                <span className="text-sm leading-relaxed text-secondary">
                  Create a campus cohort invite code and track venture readiness.
                </span>
              </span>
            </button>
          </div>
        )}

        {step === 2 && !generatedCode && (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
            {role === "student" ? (
              <>
                <div
                  role="radiogroup"
                  aria-label="Founder stage"
                  className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                >
                  {(
                    [
                      ["have_startup", "I already have a startup"],
                      ["building_idea", "I'm building an idea"],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      role="radio"
                      aria-checked={founderStage === val}
                      className="preset-btn p-3 text-left"
                      onClick={() => setFounderStage(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div>
                  <label htmlFor="ob-code" className="mb-1.5 block text-sm font-medium">
                    College invite code (optional)
                  </label>
                  <input
                    id="ob-code"
                    className="auth-field num uppercase"
                    style={{ paddingLeft: 14 }}
                    value={inviteCode}
                    maxLength={6}
                    placeholder="e.g. IITB26"
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  />
                </div>
              </>
            ) : (
              <div>
                <label htmlFor="ob-college" className="mb-1.5 block text-sm font-medium">
                  College or E-Cell name
                </label>
                <input
                  id="ob-college"
                  className="auth-field"
                  style={{ paddingLeft: 14 }}
                  value={collegeName}
                  maxLength={120}
                  placeholder="e.g. E-Cell NIT Trichy"
                  autoFocus
                  onChange={(e) => setCollegeName(e.target.value)}
                />
              </div>
            )}

            {error && (
              <p className="m-0 text-sm font-medium text-red" role="alert">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                className="btn-oauth px-4"
                disabled={busy}
                onClick={() => {
                  setStep(1);
                  setError(null);
                }}
              >
                <ArrowLeft size={16} aria-hidden="true" /> Back
              </button>
              <button type="submit" className="btn-brand px-5" disabled={busy}>
                {busy
                  ? "Saving…"
                  : role === "organizer"
                    ? "Generate invite code"
                    : "Open the simulator"}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </form>
        )}

        {generatedCode && (
          <div className="space-y-4">
            <p className="m-0 text-sm text-muted">
              Cohort created for <strong className="text-ink">{collegeName}</strong>. Share this
              6-character code with your student founders:
            </p>
            <div className="bento-card flex items-center justify-between gap-3 px-4 py-3.5">
              <span className="num text-2xl font-bold tracking-[0.3em] text-cobalt">
                {generatedCode}
              </span>
              <button type="button" className="btn-oauth px-4" onClick={() => void copyCode()}>
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <Link href="/" className="btn-brand w-full no-underline">
              Open the FirstRupee workbench <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}
