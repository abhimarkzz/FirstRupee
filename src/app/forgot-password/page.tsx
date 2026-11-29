"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { forgotPasswordPayloadSchema } from "@/engine/validation";
import { AuthLayout } from "@/components/AuthLayout";

const ANTI_ENUM_NOTICE =
  "If an account exists for that email, we've sent a password reset link. Check your inbox and spam folder.";

export default function ForgotPasswordPage() {
  const [supabase] = useState(() => createClient());
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isConfigured = supabase !== null;

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("error");
    if (param === "link_expired") {
      queueMicrotask(() => {
        setError(
          "Your password reset link is invalid or has expired. Request a new link below."
        );
      });
    }
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabase || busy) return;
    setError(null);
    setNotice(null);

    const parsed = forgotPasswordPayloadSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }

    setBusy(true);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
        parsed.data.email,
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }
      );

      if (
        resetErr &&
        (resetErr.status === 429 ||
          /rate\s*limit|too many|after \d+ seconds/i.test(resetErr.message))
      ) {
        setError("Too many reset requests right now. Please wait a minute and try again.");
        return;
      }

      setNotice(ANTI_ENUM_NOTICE);
    } catch {
      setError(
        "Could not reach the password reset service. Check your connection and retry."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      headline="Reset your password cleanly."
      subtext="Enter the email you signed up with and we'll send a one-time link to pick a new password."
    >
      <h1 className="text-[2.125rem] font-semibold tracking-[-0.025em] text-[#f8fafc]">
        Forgot password
      </h1>
      <p className="mt-2.5 mb-7 max-w-[40ch] text-base leading-relaxed text-secondary">
        Enter your account email and we will send instructions to choose a new password.
      </p>

      {!isConfigured && (
        <p
          className="mb-5 rounded-xl border border-rule bg-sheet p-3 text-sm text-muted"
          role="status"
        >
          Password reset is not configured in this environment. Set your Supabase keys to enable
          email recovery.
        </p>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div>
          <label htmlFor="forgot-email" className="mb-1.5 block text-sm font-medium">
            Email
          </label>
          <div className="input-affix">
            <Mail className="lead" size={18} aria-hidden="true" />
            <input
              id="forgot-email"
              type="email"
              className="auth-field"
              value={email}
              maxLength={200}
              autoComplete="email"
              placeholder="founder@college.ac.in"
              disabled={!isConfigured || busy}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        {error && (
          <p className="m-0 text-sm font-medium text-red" role="alert">
            {error}
          </p>
        )}

        {notice && (
          <div
            className="rounded-xl border border-white/10 border-l-[3px] border-l-safe bg-[#171923] p-4 text-sm leading-relaxed text-[#f5f7fa]"
            role="status"
          >
            {notice}
          </div>
        )}

        <button type="submit" className="btn-brand w-full" disabled={!isConfigured || busy}>
          {busy ? "Sending link…" : "Send reset link"}
        </button>
      </form>

      <div className="mt-6 flex justify-center">
        <Link
          href="/login"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md px-2 text-sm font-semibold text-sky-300 no-underline hover:text-sky-200 hover:underline focus-visible:outline-2"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Log in
        </Link>
      </div>
    </AuthLayout>
  );
}
