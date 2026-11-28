"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { loginPayloadSchema, signupPayloadSchema } from "@/engine/validation";

interface Props {
  mode: "login" | "signup";
  initialError?: string | null;
}

export function AuthCard({ mode, initialError = null }: Props) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [notice, setNotice] = useState<string | null>(null);

  const isConfigured = supabase !== null;

  async function handleGoogle() {
    if (!supabase || busy) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (oauthErr) {
        setError("Could not start Google sign-in. Try email sign-in or guest mode.");
        setBusy(false);
      }
    } catch {
      setError("Could not reach authentication service.");
      setBusy(false);
    }
  }

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabase || busy) return;
    setError(null);
    setNotice(null);

    if (mode === "signup") {
      const parsed = signupPayloadSchema.safeParse({ fullName, email, password });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Check your signup details.");
        return;
      }

      setBusy(true);
      try {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: { full_name: parsed.data.fullName },
          },
        });
        if (signUpErr) {
          setError(signUpErr.message || "Could not create account.");
          return;
        }
        if (data.session) {
          router.push("/onboarding");
          router.refresh();
          return;
        }
        setNotice("Account created. Check your inbox to confirm your email, then sign in.");
      } finally {
        setBusy(false);
      }
      return;
    }

    const parsed = loginPayloadSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your email and password.");
      return;
    }

    setBusy(true);
    try {
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });
      if (signInErr) {
        setError("Invalid email or password.");
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/onboarding");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("onboarding_completed")
        .eq("id", user.id)
        .maybeSingle();

      router.push(profile?.onboarding_completed ? "/" : "/onboarding");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const heading = mode === "login" ? "Sign in to PehlaRupee" : "Create your PehlaRupee account";
  const sub =
    mode === "login"
      ? "Sync your venture ledger, milestones, and E-Cell cohort."
      : "Save your unit economics simulations and 30-day spend log.";

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-baseline justify-between">
          <Link href="/" className="font-[family-name:var(--font-display)] text-xl font-bold text-ink no-underline">
            PehlaRupee
          </Link>
          <span className="text-sm text-muted">Student Venture Ledger</span>
        </div>

        <section className="sheet" aria-labelledby="auth-h">
          <div className="sheet-head">
            <h1 id="auth-h" className="text-lg font-bold">
              {heading}
            </h1>
            <Lock size={16} className="text-muted" aria-hidden="true" />
          </div>

          <div className="space-y-4 p-4">
            <p className="m-0 text-sm text-muted">{sub}</p>

            {!isConfigured && (
              <p className="m-0 rounded-md border border-rule bg-canvas p-3 text-sm text-muted" role="status">
                Cloud auth is not configured in this environment. Use Guest Demo mode below to run the full simulator locally.
              </p>
            )}

            <button
              type="button"
              className="btn btn-quiet w-full"
              disabled={!isConfigured || busy}
              onClick={() => void handleGoogle()}
            >
              Continue with Google
            </button>

            <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-muted">
              <span className="h-px flex-1 bg-rule" />
              <span>or with email</span>
              <span className="h-px flex-1 bg-rule" />
            </div>

            <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3">
              {mode === "signup" && (
                <div>
                  <label htmlFor="auth-name" className="mb-1 block text-sm font-medium">
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    className="field"
                    value={fullName}
                    maxLength={120}
                    autoComplete="name"
                    placeholder="Aarav Sharma"
                    disabled={!isConfigured || busy}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1 block text-sm font-medium">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  className="field"
                  value={email}
                  maxLength={200}
                  autoComplete="email"
                  placeholder="founder@college.ac.in"
                  disabled={!isConfigured || busy}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="auth-pass" className="mb-1 block text-sm font-medium">
                  Password
                </label>
                <input
                  id="auth-pass"
                  type="password"
                  className="field"
                  value={password}
                  minLength={8}
                  maxLength={128}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  placeholder="Minimum 8 characters"
                  disabled={!isConfigured || busy}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              {error && (
                <p className="m-0 text-sm font-medium text-red" role="alert">
                  {error}
                </p>
              )}
              {notice && (
                <p className="m-0 text-sm font-medium text-safe" role="status">
                  {notice}
                </p>
              )}

              <button type="submit" className="btn w-full" disabled={!isConfigured || busy}>
                <Mail size={16} aria-hidden="true" />
                {mode === "login" ? "Sign in with Email" : "Create Account"}
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-3 text-sm">
              {mode === "login" ? (
                <Link href="/signup" className="font-medium text-cobalt underline">
                  Need an account? Sign up
                </Link>
              ) : (
                <Link href="/login" className="font-medium text-cobalt underline">
                  Already have an account? Sign in
                </Link>
              )}
              <Link href="/" className="inline-flex min-h-[44px] items-center gap-1 font-medium text-ink underline">
                Continue as Guest (Local Demo) <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
