import Image from "next/image";

interface FirstRupeeLogoProps {
  /** Background surface theme: "light" renders #0F172A + #1D4ED8; "dark" renders #FFFFFF + #60A5FA. */
  theme?: "light" | "dark";
  /** @deprecated Prefer `theme`. Retained for backwards compatibility. */
  variant?: "light" | "dark";
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export function FirstRupeeLogo({
  theme,
  variant,
  size = 28,
  showWordmark = true,
  className = "",
}: FirstRupeeLogoProps) {
  const resolvedTheme = theme ?? variant ?? "light";
  const src = resolvedTheme === "dark" ? "/brand/logo-dark.svg" : "/brand/logo-light.svg";
  const textTone = resolvedTheme === "dark" ? "text-[#f8fafc]" : "text-ink";

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Image
        src={src}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size }}
        unoptimized
        priority
        aria-hidden="true"
        className="block shrink-0"
      />
      {showWordmark && (
        <span
          className={`font-[family-name:var(--font-display)] text-xl font-semibold tracking-[-0.025em] ${textTone}`}
        >
          FirstRupee
        </span>
      )}
    </span>
  );
}
