import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { sanitizeNextRedirectPath } from "@/engine/validation";
import { getSupabaseConfig } from "@/lib/supabase/config";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextPath = sanitizeNextRedirectPath(searchParams.get("next"));
  const nextBasePath = nextPath.split("?")[0]?.split("#")[0] ?? "/";

  const rawForwardedHost = request.headers.get("x-forwarded-host");
  const validForwardedHost =
    rawForwardedHost && /^[a-zA-Z0-9.-]+(?::\d+)?$/.test(rawForwardedHost.trim())
      ? rawForwardedHost.trim()
      : null;
  const isLocalEnv = process.env.NODE_ENV === "development";
  const baseUrl = !isLocalEnv && validForwardedHost ? `https://${validForwardedHost}` : origin;

  const callbackError = searchParams.get("error");
  const callbackErrorCode = searchParams.get("error_code");
  const isRecoveryFlow =
    nextBasePath === "/reset-password" ||
    searchParams.get("type") === "recovery" ||
    callbackErrorCode === "otp_expired";

  const cfg = getSupabaseConfig();
  if (!cfg) {
    return NextResponse.redirect(`${baseUrl}/`);
  }

  if (callbackError || !code) {
    return NextResponse.redirect(
      isRecoveryFlow
        ? `${baseUrl}/forgot-password?error=link_expired`
        : `${baseUrl}/login?error=missing_code`
    );
  }

  const pendingCookies: Array<{
    name: string;
    value: string;
    options: CookieOptions;
  }> = [];

  const supabase = createServerClient(cfg.url, cfg.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          pendingCookies.push({ name, value, options });
          try {
            request.cookies.set(name, value);
          } catch {
            /* ignore read-only request cookie mutation errors */
          }
        });
      },
    },
  });

  const redirectWithCookies = (url: string): NextResponse => {
    const response = NextResponse.redirect(url);
    for (const { name, value, options } of pendingCookies) {
      response.cookies.set(name, value, options);
    }
    return response;
  };

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    const isExpiredErr = /expired|otp|token/i.test(exchangeError.message ?? "");
    return NextResponse.redirect(
      isRecoveryFlow || isExpiredErr
        ? `${baseUrl}/forgot-password?error=link_expired`
        : `${baseUrl}/login?error=auth_callback_failed`
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(
      isRecoveryFlow
        ? `${baseUrl}/forgot-password?error=link_expired`
        : `${baseUrl}/login?error=session_unavailable`
    );
  }

  if (nextBasePath === "/reset-password") {
    return redirectWithCookies(`${baseUrl}${nextPath}`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !profile.onboarding_completed) {
    return redirectWithCookies(`${baseUrl}/onboarding`);
  }

  return redirectWithCookies(`${baseUrl}${nextPath}`);
}
