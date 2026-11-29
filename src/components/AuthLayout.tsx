import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { FirstRupeeLogo } from "./FirstRupeeLogo";

interface AuthLayoutProps {
  children: ReactNode;
  headline: string;
  subtext: string;
}

/**
 * Split-screen auth/onboarding shell: a deep architectural brand canvas on the
 * left and the form panel on the right. On mobile and tablet the brand canvas
 * collapses to a compact header so the form stays full-width above the fold.
 */
export function AuthLayout({ children, headline, subtext }: AuthLayoutProps) {
  return (
    <main className="auth-split">
      <aside className="auth-brand bg-twilight-mesh" aria-label="About FirstRupee">
        <div
          className="bg-wave-contour pointer-events-none absolute -inset-8 z-0 opacity-95"
          style={{ transform: "rotate(-12deg)" }}
          aria-hidden="true"
        />
        <div
          className="bg-fading-grid pointer-events-none absolute inset-0 z-0"
          aria-hidden="true"
        />
        <div className="auth-brand-inner">
          {/* Mobile & tablet (<1024px): compact logo at the top */}
          <Link
            href="/"
            className="inline-flex min-h-[44px] w-fit items-center no-underline lg:hidden"
            aria-label="FirstRupee home"
          >
            <FirstRupeeLogo theme="dark" size={30} />
          </Link>

          {/* Desktop (>=1024px): big logo sitting right above the circular emblem, centered */}
          <div className="hidden flex-1 flex-col items-center justify-center gap-8 lg:flex">
            <Link href="/" className="no-underline" aria-label="FirstRupee home">
              <FirstRupeeLogo theme="dark" size={56} className="[&>span]:text-[2.25rem]" />
            </Link>
            <div className="brand-medallion" aria-hidden="true">
              <span className="brand-medallion-core">
                <FirstRupeeLogo theme="dark" size={76} showWordmark={false} />
              </span>
            </div>
          </div>

          <div className="max-w-[26rem] space-y-2.5 lg:space-y-3">
            <h2 className="text-xl font-semibold leading-tight tracking-[-0.025em] text-[#f8fafc] sm:text-2xl lg:text-[1.75rem]">
              {headline}
            </h2>
            <p className="m-0 text-sm leading-relaxed text-[#cbd5e1] sm:text-[0.9375rem]">{subtext}</p>
          </div>
        </div>
      </aside>

      <section className="auth-panel relative flex flex-col justify-start px-5 py-10 sm:px-10 lg:justify-center lg:px-14">
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden print:hidden"
          aria-hidden="true"
        >
          <Image
            src="/brand/auth-bg.png"
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{ background: "rgba(11, 18, 42, 0.36)" }}
          />
        </div>
        <div className="auth-form relative z-10">{children}</div>
      </section>
    </main>
  );
}
