import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { FirstRupeeLogo } from "@/components/FirstRupeeLogo";

export default function NotFound() {
  return (
    <div className="state-wrap">
      <div className="state-card">
        <div className="mb-6 flex justify-center">
          <FirstRupeeLogo theme="dark" size={30} />
        </div>

        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/14 bg-[#1C1F2B] text-[#818CF8]">
          <Compass size={26} aria-hidden="true" />
        </div>

        <p className="num m-0 text-sm font-semibold tracking-widest text-cobalt">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-[#f8fafc]">We couldn&apos;t find that page</h1>
        <p className="mx-auto mt-2 mb-7 max-w-[34ch] text-[0.9375rem] leading-relaxed text-secondary">
          The page you&apos;re after has moved or never existed. Your ledger and saved ventures are
          safe.
        </p>

        <Link href="/" className="btn-brand w-full no-underline">
          Back to Simulator <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
