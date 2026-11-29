"use client";

import { useEffect, useState } from "react";
import { AuthCard } from "@/components/AuthCard";
import { sanitizeUntrustedText } from "@/engine/validation";

const ERROR_MESSAGES: Record<string, string> = {
  missing_code: "Sign-in could not finish because the callback code was missing. Please try again.",
  oauth_exchange_failed: "Google sign-in could not complete. Please retry or use email and password.",
  auth_callback_failed: "Could not complete sign-in. Please try again.",
  session_unavailable: "Your session expired. Please sign in again.",
  access_denied: "Google sign-in was cancelled. Try again whenever you are ready.",
};

export default function LoginPage() {
  const [initialError, setInitialError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("error");
    const desc = params.get("error_description");
    if (!code && !desc) return;

    const mapped = code ? ERROR_MESSAGES[code] : undefined;
    const cleanDesc = desc ? sanitizeUntrustedText(desc).slice(0, 180) : "";
    const resolved =
      mapped ??
      (cleanDesc || "Sign-in did not complete. Please try again or sign in with email.");

    queueMicrotask(() => setInitialError(resolved));
  }, []);

  return <AuthCard mode="login" initialError={initialError} />;
}
