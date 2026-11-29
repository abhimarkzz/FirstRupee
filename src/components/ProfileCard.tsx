"use client";

import { useEffect, useRef } from "react";
import { LogOut, Mail, X } from "lucide-react";
import type { UserProfileSummary } from "@/lib/persistence";

interface Props {
  user: UserProfileSummary;
  onClose: () => void;
  onSignOut: () => void;
}

export function ProfileCard({ user, onClose, onSignOut }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const name = user.fullName || user.email || "Founder";
  const initials =
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "F";
  const role =
    user.role === "organizer" ? "Organizer" : user.role === "student" ? "Student Founder" : "Member";
  const bio =
    user.role === "organizer"
      ? `Runs ${user.orgName || "an E-Cell cohort"}, tracking campus venture readiness on FirstRupee.`
      : user.founderStage === "have_startup"
        ? "Already running a venture — pressure-testing margins before scaling spend."
        : "Stress-testing unit economics before spending the first rupee.";

  return (
    <dialog
      ref={ref}
      className="modal"
      style={{ width: "min(420px, calc(100vw - 24px))" }}
      aria-labelledby="pf-h"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="relative">
        <div
          className="relative h-24 w-full overflow-hidden border-b border-white/10"
          style={{
            background:
              "linear-gradient(135deg, rgba(129, 140, 248, 0.14) 0%, #171923 65%)",
          }}
          aria-hidden="true"
        >
          <div className="bg-wave-contour absolute inset-0" />
        </div>
        <button
          type="button"
          className="icon-btn absolute right-3 top-3 border-white/15 bg-[#1C1F2B]/90 text-[#F5F7FA] hover:border-white/25"
          aria-label="Close profile"
          onClick={onClose}
        >
          <X size={20} aria-hidden="true" />
        </button>
        <div className="absolute left-1/2 top-24 -translate-x-1/2 -translate-y-1/2">
          <div className="rounded-full bg-[#1C1F2B] p-1.5 ring-1 ring-white/16 shadow-md">
            {user.avatarUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={user.avatarUrl}
                alt={name}
                width={88}
                height={88}
                referrerPolicy="no-referrer"
                className="h-[88px] w-[88px] rounded-full object-cover"
              />
            ) : (
              <span className="flex h-[88px] w-[88px] items-center justify-center rounded-full bg-[linear-gradient(135deg,#2563EB,#4F46E5)] text-2xl font-semibold text-white">
                {initials}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="px-6 pb-6 pt-14 text-center" id="pf-h">
        <h2 className="text-xl font-semibold tracking-[-0.025em] text-[#f8fafc]">{name}</h2>
        <span className="mt-2 inline-flex rounded-full bg-[var(--tint-cobalt)] px-3 py-1 text-xs font-semibold text-cobalt">
          {role}
        </span>
        <p className="mx-auto mt-3 max-w-[30ch] text-sm leading-relaxed text-secondary">{bio}</p>

        <dl className="glass-card-elevated mt-5 space-y-2.5 p-4 text-left">
          <div className="flex items-center gap-2 text-sm">
            <Mail size={15} className="shrink-0 text-muted" aria-hidden="true" />
            <dt className="sr-only">Email</dt>
            <dd className="m-0 min-w-0 flex-1 truncate font-medium">{user.email || "Not set"}</dd>
          </div>
          {user.role === "organizer" && user.orgName && (
            <div className="flex items-center gap-2 text-sm">
              <dt className="text-muted">College / E-Cell</dt>
              <dd className="m-0 min-w-0 flex-1 truncate text-right font-medium">{user.orgName}</dd>
            </div>
          )}
        </dl>

        <button type="button" className="btn-oauth mt-5 w-full" onClick={onSignOut}>
          <LogOut size={16} aria-hidden="true" /> Sign out
        </button>
      </div>
    </dialog>
  );
}
