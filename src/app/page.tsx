import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRowSummary, UserProfileSummary } from "@/lib/persistence";

export default async function Home() {
  // Render at request time (reads auth cookies; AppShell seeds a live simulation).
  await connection();
  const supabase = await createClient().catch(() => null);

  // Not configured → run the local workspace so the app is never locked out.
  if (!supabase) {
    return <AppShell initialUser={null} initialProfile={null} />;
  }

  let user: Awaited<ReturnType<typeof supabase.auth.getUser>>["data"]["user"] = null;
  try {
    user = (await supabase.auth.getUser()).data.user;
  } catch {
    user = null;
  }

  // Configured but signed out → land on the sign-in page by default.
  if (!user) {
    redirect("/login");
  }

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const initialUser: UserProfileSummary = {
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

  let initialProfile: ProfileRowSummary | null = null;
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
    /* keep initialUser even if the profiles query fails */
  }

  return <AppShell initialUser={initialUser} initialProfile={initialProfile} />;
}
