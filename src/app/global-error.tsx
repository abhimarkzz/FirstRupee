"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * Root-level error boundary. It replaces the root layout, so it renders its own
 * <html>/<body> and carries self-contained styles (no globals, no fonts to rely
 * on). No stack traces reach the user.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px 16px",
          background:
            "radial-gradient(60% 55% at 8% 6%, rgba(56,189,248,0.24), transparent 58%), radial-gradient(62% 56% at 92% 94%, rgba(99,102,241,0.30), transparent 60%), linear-gradient(135deg, #121C3A 0%, #1A2856 48%, #262A68 100%)",
          color: "#F8FAFC",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 460,
            padding: "32px 28px",
            textAlign: "center",
            background: "rgba(18, 20, 29, 0.90)",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            borderRadius: 16,
            boxShadow: "0 24px 56px -18px rgba(0, 0, 0, 0.72)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-dark.svg" alt="FirstRupee" width={30} height={30} />
          </div>

          <div
            aria-hidden="true"
            style={{
              width: 56,
              height: 56,
              margin: "0 auto 20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 16,
              background: "#1C1F2B",
              border: "1px solid rgba(255, 255, 255, 0.14)",
              color: "#FBBF24",
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </svg>
          </div>

          <h1 style={{ fontSize: "1.5rem", fontWeight: 600, letterSpacing: "-0.025em", margin: 0, color: "#F5F7FA" }}>
            Something went wrong
          </h1>
          <p style={{ margin: "8px auto 28px", maxWidth: "36ch", fontSize: "0.9375rem", color: "#D1D5DB", lineHeight: 1.6 }}>
            FirstRupee hit an unexpected problem loading the app. Your saved work is intact. Try
            again, or head back to the simulator.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                minHeight: 48,
                border: 0,
                borderRadius: 12,
                color: "#FFFFFF",
                fontWeight: 600,
                fontSize: "1rem",
                cursor: "pointer",
                background: "linear-gradient(135deg, #2563EB 0%, #6366F1 52%, #7C3AED 100%)",
                boxShadow: "0 12px 26px -10px rgba(99, 102, 241, 0.60)",
              }}
            >
              Try again
            </button>
            <Link
              href="/"
              style={{
                minHeight: 48,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 12,
                border: "1px solid rgba(255, 255, 255, 0.14)",
                color: "#F5F7FA",
                fontWeight: 600,
                fontSize: "1rem",
                textDecoration: "none",
                background: "rgba(28, 31, 43, 0.90)",
              }}
            >
              Back to Simulator
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
