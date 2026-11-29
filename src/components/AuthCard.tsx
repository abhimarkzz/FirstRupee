"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { loginPayloadSchema, signupPayloadSchema } from "@/engine/validation";
import { AuthLayout } from "./AuthLayout";

interface Props {
  mode: "login" | "signup";
  initialError?: string | null;
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path
        fill="#4285F4"
        d="M47.5 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h13.2c-.6 3-2.3 5.6-4.9 7.3v6h7.9c4.6-4.3 7.3-10.5 7.3-17.3z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.9-6c-2.2 1.5-5 2.3-8 2.3-6.1 0-11.3-4.1-13.2-9.6H2.6v6.2C6.6 42.9 14.7 48 24 48z"
      />
      <path
        fill="#FBBC05"
        d="M10.8 28.9c-.5-1.5-.8-3.1-.8-4.9s.3-3.4.8-4.9v-6.2H2.6C.9 16.3 0 20 0 24s.9 7.7 2.6 11.1l8.2-6.2z"
      />
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.9 2.4 30.5 0 24 0 14.7 0 6.6 5.1 2.6 12.9l8.2 6.2C12.7 13.6 17.9 9.5 24 9.5z"
      />
    </svg>
  );
}

export function AuthCard({ mode: initialMode, initialError = null }: Props) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [mode, setMode] = useState<"login" | "signup">(initialMode);

  function switchMode(next: "login" | "signup") {
    if (next === mode) return;
    setMode(next);
    setError(null);
    setNotice(null);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", next === "signup" ? "/signup" : "/login");
    }
  }

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [notice, setNotice] = useState<string | null>(null);

  const isConfigured = supabase !== null;
  const isSignup = mode === "signup";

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
        setError("Could not start Google sign-in. Try email instead.");
        setBusy(false);
      }
    } catch {
      setError("Could not reach the sign-in service. Check your connection and retry.");
      setBusy(false);
    }
  }

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabase || busy) return;
    setError(null);
    setNotice(null);

    if (isSignup) {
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

  const heading = isSignup ? "Create your account" : "Welcome back";
  const sub = isSignup
    ? "Save your idea, your plan, and your spending — all in one place."
    : "Open your saved ideas and pick up right where you left off.";

  return (
    <AuthLayout
      headline={
        isSignup
          ? "Know the real cost before you spend."
          : "Pick up where you left off."
      }
      subtext={
        isSignup
          ? "FirstRupee shows your real profit per order and whether your idea can survive — before you spend any money."
          : "Your saved ideas, plans, and progress are right where you left them."
      }
    >
      <h1 className="text-[2.125rem] font-semibold tracking-[-0.025em] text-[#f8fafc]">{heading}</h1>
      <p className="mt-2.5 mb-7 max-w-[40ch] text-base leading-relaxed text-secondary">{sub}</p>

      {!isConfigured && (
        <p
          className="mb-5 rounded-xl border border-rule bg-sheet p-3 text-sm text-muted"
          role="status"
        >
          Sign-in is not configured in this environment. Set your Supabase keys to enable Google and
          email sign-in.
        </p>
      )}

      <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3.5">
        {isSignup && (
          <div>
            <label htmlFor="auth-name" className="mb-1.5 block text-sm font-medium">
              Full name
            </label>
            <div className="input-affix">
              <User className="lead" size={18} aria-hidden="true" />
              <input
                id="auth-name"
                type="text"
                className="auth-field"
                value={fullName}
                maxLength={120}
                autoComplete="name"
                placeholder="Aarav Sharma"
                disabled={!isConfigured || busy}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="mb-1.5 block text-sm font-medium">
            Email
          </label>
          <div className="input-affix">
            <Mail className="lead" size={18} aria-hidden="true" />
            <input
              id="auth-email"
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

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="auth-pass" className="text-sm font-medium">
              Password
            </label>
            {!isSignup && (
              <Link
                href="/forgot-password"
                className="-my-2 inline-flex min-h-[44px] items-center rounded-md px-1 text-sm text-sky-300 hover:text-sky-200 hover:underline focus-visible:outline-2"
              >
                Forgot password?
              </Link>
            )}
          </div>
          <div className="input-affix">
            <Lock className="lead" size={18} aria-hidden="true" />
            <input
              id="auth-pass"
              type={showPassword ? "text" : "password"}
              className="auth-field has-trail"
              value={password}
              minLength={8}
              maxLength={128}
              autoComplete={isSignup ? "new-password" : "current-password"}
              placeholder="Minimum 8 characters"
              disabled={!isConfigured || busy}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="trail"
              aria-pressed={showPassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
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

        <button type="submit" className="btn-brand w-full" disabled={!isConfigured || busy}>
          {busy ? "Working…" : isSignup ? "Create account" : "Log in"}
        </button>
      </form>

      <div className="auth-divider my-5">
        <span className="line" />
        <span>Or</span>
        <span className="line" />
      </div>

      <button
        type="button"
        className="btn-oauth w-full"
        disabled={!isConfigured || busy}
        onClick={() => void handleGoogle()}
      >
        <GoogleMark />
        Continue with Google
      </button>

      <p className="mt-6 text-center text-sm text-secondary">
        {isSignup ? (
          <>
            Already have an account?{" "}
            <button
              type="button"
              className="font-semibold text-[#93c5fd] hover:underline"
              onClick={() => switchMode("login")}
            >
              Log in
            </button>
          </>
        ) : (
          <>
            New to FirstRupee?{" "}
            <button
              type="button"
              className="font-semibold text-[#93c5fd] hover:underline"
              onClick={() => switchMode("signup")}
            >
              Create an account
            </button>
          </>
        )}
      </p>
    </AuthLayout>
  );
}
