import type { SupabaseClient } from "@supabase/supabase-js";
import { sanitizeUntrustedText } from "../../engine/validation";

export interface AuthUserLike {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
}

export function extractBestFullName(
  user: AuthUserLike,
  fallbackName?: string | null
): string | null {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const raw =
    (typeof meta.full_name === "string" ? meta.full_name : null) ??
    (typeof meta.name === "string" ? meta.name : null) ??
    (typeof fallbackName === "string" ? fallbackName : null);

  if (!raw) return null;
  const cleaned = sanitizeUntrustedText(raw).slice(0, 120);
  return cleaned || null;
}

/**
 * Ensures a `public.profiles` row exists for the signed-in user and fills missing
 * `full_name` / `email` from user metadata without overwriting an existing custom profile.
 */
export async function ensureUserProfile(
  supabase: SupabaseClient,
  user: AuthUserLike,
  fallbackName?: string | null
): Promise<{ onboardingCompleted: boolean }> {
  const metaName = extractBestFullName(user, fallbackName);
  const email = user.email ?? null;

  try {
    const { data: existing, error: selectErr } = await supabase
      .from("profiles")
      .select("id, full_name, email, onboarding_completed")
      .eq("id", user.id)
      .maybeSingle();

    if (selectErr) {
      return { onboardingCompleted: false };
    }

    if (!existing) {
      await supabase.from("profiles").insert({
        id: user.id,
        full_name: metaName,
        email,
      });
      return { onboardingCompleted: false };
    }

    const patch: Record<string, string> = {};
    if ((!existing.full_name || existing.full_name.trim() === "") && metaName) {
      patch.full_name = metaName;
    }
    if (!existing.email && email) {
      patch.email = email;
    }

    if (Object.keys(patch).length > 0) {
      await supabase.from("profiles").update(patch).eq("id", user.id);
    }

    return { onboardingCompleted: Boolean(existing.onboarding_completed) };
  } catch {
    return { onboardingCompleted: false };
  }
}
