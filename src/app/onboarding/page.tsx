"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, Check, Copy, UserCheck } from "lucide-react";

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
      setError("Network error while saving onboarding. You can continue in guest mode.");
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

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      <div className="w-full max-w-lg space-y-5">
        <div className="flex items-baseline justify-between">
          <Link href="/" className="font-[family-name:var(--font-display)] text-xl font-bold text-ink no-underline">
            FirstRupee
          </Link>
          <span className="num text-sm text-muted">Step {step} of 2</span>
        </div>

        <section className="sheet" aria-labelledby="ob-h">
          <div className="sheet-head">
            <h1 id="ob-h" className="text-lg font-bold">
              {step === 1
                ? "How will you use FirstRupee?"
                : role === "student"
                  ? "Where are you right now?"
                  : "Set up your E-Cell cohort"}
            </h1>
          </div>

          <div className="p-4">
            {step === 1 && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  className="preset-btn flex flex-col gap-1 p-4"
                  onClick={() => chooseRole("student")}
                >
                  <span className="flex items-center gap-2 font-semibold text-ink">
                    <UserCheck size={18} className="text-cobalt" aria-hidden="true" />
                    Student Founder
                  </span>
                  <span className="text-sm font-normal text-muted">
                    Stress-test margins, Monte Carlo survival, and First-Sale Route.
                  </span>
                </button>

                <button
                  type="button"
                  className="preset-btn flex flex-col gap-1 p-4"
                  onClick={() => chooseRole("organizer")}
                >
                  <span className="flex items-center gap-2 font-semibold text-ink">
                    <Building2 size={18} className="text-cobalt" aria-hidden="true" />
                    E-Cell / Organizer / Mentor
                  </span>
                  <span className="text-sm font-normal text-muted">
                    Create a campus cohort invite code and track venture readiness.
                  </span>
                </button>
              </div>
            )}

            {step === 2 && !generatedCode && (
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                {role === "student" ? (
                  <>
                    <div role="radiogroup" aria-label="Founder stage" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {(
                        [
                          ["have_startup", "I already have a startup"],
                          ["building_idea", "I am building an idea"],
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
                      <label htmlFor="ob-code" className="mb-1 block text-sm font-medium">
                        College invite code (optional)
                      </label>
                      <input
                        id="ob-code"
                        className="field num uppercase"
                        value={inviteCode}
                        maxLength={6}
                        placeholder="e.g. IITB26"
                        onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <label htmlFor="ob-college" className="mb-1 block text-sm font-medium">
                      College or E-Cell name
                    </label>
                    <input
                      id="ob-college"
                      className="field"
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

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    className="btn btn-quiet"
                    disabled={busy}
                    onClick={() => {
                      setStep(1);
                      setError(null);
                    }}
                  >
                    <ArrowLeft size={16} aria-hidden="true" /> Back
                  </button>
                  <button type="submit" className="btn" disabled={busy}>
                    {role === "organizer" ? "Generate Invite Code" : "Continue to Simulator"}
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </form>
            )}

            {generatedCode && (
              <div className="space-y-4">
                <p className="m-0 text-sm text-muted">
                  Cohort created for <strong>{collegeName}</strong>. Share this 6-character code with student founders:
                </p>
                <div className="flex items-center justify-between gap-3 rounded-md border border-rule bg-canvas px-4 py-3">
                  <span className="num text-2xl font-bold tracking-widest text-cobalt">
                    {generatedCode}
                  </span>
                  <button type="button" className="btn btn-quiet" onClick={() => void copyCode()}>
                    {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                    {copied ? "Copied" : "Copy code"}
                  </button>
                </div>
                <Link href="/" className="btn w-full no-underline">
                  Open FirstRupee Workbench <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            )}

            <div className="mt-4 border-t border-rule pt-3 text-right">
              <Link href="/" className="inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-ink underline">
                Continue as Guest (Local Demo) <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
