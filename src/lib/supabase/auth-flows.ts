import type { SupabaseClient } from "@supabase/supabase-js";
import { loginPayloadSchema, signupPayloadSchema } from "../../engine/validation";
import { ensureUserProfile } from "./profile";

export interface AuthRouterLike {
  push: (href: string) => void;
  refresh: () => void;
}

export async function runGoogleOAuth(
  supabase: SupabaseClient,
  origin: string
): Promise<{ error: string | null }> {
  try {
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${origin}/auth/callback`,
      },
    });
    if (oauthErr) {
      return {
        error: oauthErr.message || "Could not start Google sign-in. Try email instead.",
      };
    }
    return { error: null };
  } catch {
    return {
      error: "Could not reach the sign-in service. Check your connection and retry.",
    };
  }
}

export async function runEmailSignup(
  supabase: SupabaseClient,
  router: AuthRouterLike,
  origin: string,
  fields: { fullName: string; email: string; password: string }
): Promise<{
  error: string | null;
  notice: string | null;
  redirectedTo: string | null;
}> {
  const parsed = signupPayloadSchema.safeParse(fields);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check your signup details.",
      notice: null,
      redirectedTo: null,
    };
  }

  try {
    const { data, error: signUpErr } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${origin}/auth/callback`,
        data: { full_name: parsed.data.fullName },
      },
    });

    if (signUpErr) {
      const msg = signUpErr.message ?? "";
      if (
        signUpErr.status === 429 ||
        /rate\s*limit|too many|after \d+ seconds/i.test(msg)
      ) {
        return {
          error: "Too many sign-up attempts right now. Please wait a minute and try again.",
          notice: null,
          redirectedTo: null,
        };
      }
      if (/already registered|already exists/i.test(msg)) {
        return {
          error:
            "An account with this email already exists. Try Log in or Continue with Google.",
          notice: null,
          redirectedTo: null,
        };
      }
      return {
        error: msg || "Could not create account.",
        notice: null,
        redirectedTo: null,
      };
    }

    if (data.session) {
      const signedUser = data.session.user ?? data.user;
      if (signedUser) {
        await ensureUserProfile(supabase, signedUser, parsed.data.fullName);
      }
      router.push("/onboarding");
      router.refresh();
      return {
        error: null,
        notice: null,
        redirectedTo: "/onboarding",
      };
    }

    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return {
        error:
          "An account with this email already exists. Try Log in or Continue with Google.",
        notice: null,
        redirectedTo: null,
      };
    }

    return {
      error: null,
      notice:
        "Account created, and email confirmation is enabled in Supabase. Check your inbox and spam folder to confirm your email before logging in.",
      redirectedTo: null,
    };
  } catch {
    return {
      error: "Could not reach the sign-up service. Check your connection and retry.",
      notice: null,
      redirectedTo: null,
    };
  }
}

export async function runEmailSignIn(
  supabase: SupabaseClient,
  router: AuthRouterLike,
  fields: { email: string; password: string }
): Promise<{
  error: string | null;
  redirectedTo: string | null;
}> {
  const parsed = loginPayloadSchema.safeParse(fields);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check your email and password.",
      redirectedTo: null,
    };
  }

  try {
    const { data, error: signInErr } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (signInErr) {
      const msg = signInErr.message ?? "";
      if (
        signInErr.status === 429 ||
        /rate\s*limit|too many|after \d+ seconds/i.test(msg)
      ) {
        return {
          error: "Too many login attempts right now. Please wait a minute and try again.",
          redirectedTo: null,
        };
      }
      if (/email not confirmed/i.test(msg)) {
        return {
          error: "Please confirm your email from the link in your inbox before logging in.",
          redirectedTo: null,
        };
      }
      return {
        error: "Invalid email or password.",
        redirectedTo: null,
      };
    }

    const {
      data: { user: verifiedUser },
    } = await supabase.auth.getUser();
    const activeUser = verifiedUser ?? data.user;

    if (activeUser) {
      await ensureUserProfile(supabase, activeUser);
    }

    router.push("/");
    router.refresh();
    return { error: null, redirectedTo: "/" };
  } catch {
    return {
      error: "Could not reach the sign-in service. Check your connection and retry.",
      redirectedTo: null,
    };
  }
}
