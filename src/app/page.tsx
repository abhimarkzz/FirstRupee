import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRowSummary, UserProfileSummary } from "@/lib/persistence";

async function AuthenticatedAppShell() {
  let initialUser: UserProfileSummary | null = null;
  let initialProfile: ProfileRowSummary | null = null;

  try {
    const supabase = await createClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
        initialUser = {
          id: user.id,
          email: user.email ?? null,
          fullName:
            (typeof meta.full_name === "string" ? meta.full_name : null) ??
            (typeof meta.name === "string" ? meta.name : null),
          avatarUrl: typeof meta.avatar_url === "string" ? meta.avatar_url : null,
          role: null,
          founderStage: null,
          orgName: null,
          onboardingCompleted: false,
        };

        try {
          const { data: profileRow } = await supabase
            .from("profiles")
            .select("id, full_name, email, role, founder_stage, org_name, onboarding_completed")
            .eq("id", user.id)
            .maybeSingle();

          if (profileRow) {
            initialProfile = {
              fullName: profileRow.full_name ?? null,
              email: profileRow.email ?? null,
              role:
                profileRow.role === "student" || profileRow.role === "organizer"
                  ? profileRow.role
                  : null,
              founderStage:
                profileRow.founder_stage === "have_startup" ||
                profileRow.founder_stage === "building_idea" ||
                profileRow.founder_stage === "exploring"
                  ? profileRow.founder_stage
                  : null,
              orgName: profileRow.org_name ?? null,
              onboardingCompleted: Boolean(profileRow.onboarding_completed),
            };
          }
        } catch {
          /* keep initialUser even if profiles table query fails */
        }
      }
    }
  } catch {
    initialUser = null;
    initialProfile = null;
  }

  return <AppShell initialUser={initialUser} initialProfile={initialProfile} />;
}

export default function Home() {
  return (
    <Suspense fallback={<p className="p-6 text-muted">Loading workbench</p>}>
      <AuthenticatedAppShell />
    </Suspense>
  );
}
