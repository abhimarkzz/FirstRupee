"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, Eye, EyeOff, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { resetPasswordPayloadSchema } from "@/engine/validation";
import { AuthLayout } from "@/components/AuthLayout";

type RecoveryState = "checking" | "ready" | "expired" | "not_configured" | "done";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [recoveryState, setRecoveryState] = useState<RecoveryState>(() =>
    supabase ? "checking" : "not_configured"
  );
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    async function verifySession() {
      if (!supabase) return;
      try {
        const { data, error: userErr } = await supabase.auth.getUser();
        if (!active) return;
        if (userErr || !data.user) {
          setRecoveryState("expired");
          return;
        }
        setRecoveryState("ready");
      } catch {
        if (active) setRecoveryState("expired");
      }
    }

    void verifySession();
    return () => {
      active = false;
    };
  }, [supabase]);

  useEffect(() => {
    if (recoveryState !== "done") return;
    const timer = window.setTimeout(() => {
      router.push("/");
      router.refresh();
    }, 800);
    return () => {
      window.clearTimeout(timer);
    };
  }, [recoveryState, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabase || busy || recoveryState !== "ready") return;
    setError(null);

    const parsed = resetPasswordPayloadSchema.safeParse({
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your new password details.");
      return;
    }

    setBusy(true);
    try {
      const { error: updateErr } = await supabase.auth.updateUser({
        password: parsed.data.password,
      });

      if (updateErr) {
        if (/session|expired|jwt|refresh|not authenticated/i.test(updateErr.message)) {
          setRecoveryState("expired");
          return;
        }
        setError(updateErr.message || "Could not update your password. Try another password.");
        return;
      }

      setPassword("");
      setConfirmPassword("");
      setRecoveryState("done");
    } catch {
      setError("Could not update your password right now. Check your connection and retry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      headline="Set a strong new password."
      subtext="Use at least 8 characters to keep your ventures, unit economics, and cohort data protected."
    >
      <h1 className="text-[2.125rem] font-semibold tracking-[-0.025em] text-[#f8fafc]">
        Reset password
      </h1>
      <p className="mt-2.5 mb-7 max-w-[40ch] text-base leading-relaxed text-secondary">
        {recoveryState === "expired"
          ? "Your password reset link is missing, expired, or has already been used."
          : recoveryState === "done"
            ? "Your password has been updated. Opening your FirstRupee workbench."
            : "Choose a new password for your FirstRupee account."}
      </p>

      {recoveryState === "not_configured" && (
        <div className="space-y-4">
          <p
            className="rounded-xl border border-rule bg-sheet p-4 text-sm text-muted"
            role="status"
          >
            Password reset is not configured in this environment. Set your Supabase keys to update
            passwords.
          </p>
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md text-sm font-semibold text-sky-300 no-underline hover:text-sky-200 hover:underline focus-visible:outline-2"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to Log in
          </Link>
        </div>
      )}

      {recoveryState === "checking" && (
        <div
          className="glass-card p-5 text-sm text-secondary"
          role="status"
          aria-live="polite"
        >
          Verifying your password reset session…
        </div>
      )}

      {recoveryState === "expired" && (
        <div className="space-y-5">
          <div
            className="rounded-xl border border-white/10 border-l-[3px] border-l-amber bg-[#171923] p-4 text-sm leading-relaxed text-[#f5f7fa]"
            role="alert"
          >
            <div className="flex items-start gap-3">
              <Clock size={18} className="mt-0.5 shrink-0 text-amber" aria-hidden="true" />
              <p className="m-0">
                Reset links work once and expire quickly for your security. Request a new reset
                email to continue.
              </p>
            </div>
          </div>

          <Link href="/forgot-password" className="btn-brand w-full no-underline">
            Request a new link
          </Link>

          <div className="flex justify-center">
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md px-2 text-sm font-semibold text-sky-300 no-underline hover:text-sky-200 hover:underline focus-visible:outline-2"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back to Log in
            </Link>
          </div>
        </div>
      )}

      {recoveryState === "done" && (
        <div className="space-y-5">
          <div
            className="rounded-xl border border-white/10 border-l-[3px] border-l-safe bg-[#171923] p-4 text-sm leading-relaxed text-[#f5f7fa]"
            role="status"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-safe" aria-hidden="true" />
              <p className="m-0">
                Password updated cleanly. Redirecting you to your workbench…
              </p>
            </div>
          </div>

          <Link href="/" className="btn-brand w-full no-underline">
            Go to Workbench
          </Link>
        </div>
      )}

      {recoveryState === "ready" && (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="reset-pass" className="mb-1.5 block text-sm font-medium">
              New password
            </label>
            <div className="input-affix">
              <Lock className="lead" size={18} aria-hidden="true" />
              <input
                id="reset-pass"
                type={showPassword ? "text" : "password"}
                className="auth-field has-trail"
                value={password}
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                disabled={busy}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="trail min-h-[44px] min-w-[44px]"
                aria-pressed={showPassword}
                aria-label={showPassword ? "Hide new password" : "Show new password"}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? (
                  <EyeOff size={18} aria-hidden="true" />
                ) : (
                  <Eye size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="reset-confirm" className="mb-1.5 block text-sm font-medium">
              Confirm new password
            </label>
            <div className="input-affix">
              <Lock className="lead" size={18} aria-hidden="true" />
              <input
                id="reset-confirm"
                type={showConfirm ? "text" : "password"}
                className="auth-field has-trail"
                value={confirmPassword}
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                disabled={busy}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <button
                type="button"
                className="trail min-h-[44px] min-w-[44px]"
                aria-pressed={showConfirm}
                aria-label={showConfirm ? "Hide confirmed password" : "Show confirmed password"}
                onClick={() => setShowConfirm((v) => !v)}
              >
                {showConfirm ? (
                  <EyeOff size={18} aria-hidden="true" />
                ) : (
                  <Eye size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p className="m-0 text-sm font-medium text-red" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn-brand w-full" disabled={busy}>
            {busy ? "Updating password…" : "Update password"}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
