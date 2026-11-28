"use client";

import { useEffect, useState } from "react";
import { AuthCard } from "@/components/AuthCard";

const ERROR_MESSAGES: Record<string, string> = {
  missing_code: "Authentication code was missing. Please try signing in again.",
  auth_callback_failed: "Could not complete sign-in. Please retry or continue as guest.",
  session_unavailable: "Your session expired. Please sign in again.",
};

export default function LoginPage() {
  const [initialError, setInitialError] = useState<string | null>(null);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("error");
    if (code && ERROR_MESSAGES[code]) {
      queueMicrotask(() => setInitialError(ERROR_MESSAGES[code]));
    }
  }, []);

  return <AuthCard mode="login" initialError={initialError} />;
}
