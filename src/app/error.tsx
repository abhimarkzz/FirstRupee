"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw, TriangleAlert } from "lucide-react";
import { FirstRupeeLogo } from "@/components/FirstRupeeLogo";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface for monitoring without exposing details to the user.
    console.error(error);
  }, [error]);

  return (
    <div className="state-wrap">
      <div className="state-card">
        <div className="mb-6 flex justify-center">
          <FirstRupeeLogo theme="dark" size={30} />
        </div>

        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/14 bg-[#1C1F2B] text-[#FBBF24]">
          <TriangleAlert size={26} aria-hidden="true" />
        </div>

        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#f8fafc]">Something broke mid-calculation</h1>
        <p className="mx-auto mt-2 mb-7 max-w-[36ch] text-[0.9375rem] leading-relaxed text-secondary">
          A step didn&apos;t finish as expected. Your saved work is intact. Try that action again, or
          head back to the simulator.
        </p>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button type="button" className="btn-brand flex-1" onClick={() => reset()}>
            <RotateCcw size={16} aria-hidden="true" /> Try again
          </button>
          <Link href="/" className="btn-oauth flex-1 no-underline">
            Back to Simulator <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
