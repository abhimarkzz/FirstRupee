import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { sanitizeNextRedirectPath } from "../../../engine/validation";
import { getSupabaseConfig } from "../../../lib/supabase/config";
import { ensureUserProfile } from "../../../lib/supabase/profile";

function resolveBaseUrl(request: NextRequest, origin: string): string {
  const rawForwardedHost = request.headers.get("x-forwarded-host");
  const validForwardedHost =
    rawForwardedHost && /^[a-zA-Z0-9.-]+(?::\d+)?$/.test(rawForwardedHost.trim())
      ? rawForwardedHost.trim()
      : null;

  if (!validForwardedHost) {
    return origin;
  }

  const hostOnly = validForwardedHost.split(":")[0]?.toLowerCase() ?? "";
  const isLocalHost = hostOnly === "localhost" || hostOnly === "127.0.0.1";
  if (isLocalHost || process.env.NODE_ENV === "development") {
    return origin;
  }

  const rawProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto = rawProto === "http" || rawProto === "https" ? rawProto : "https";
  return `${proto}://${validForwardedHost}`;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextPath = sanitizeNextRedirectPath(searchParams.get("next"));
  const nextBasePath = nextPath.split("?")[0]?.split("#")[0] ?? "/";
  const baseUrl = resolveBaseUrl(request, origin);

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
        : `${baseUrl}/login?error=${encodeURIComponent(callbackError ?? "missing_code")}`
    );
  }

  let cookieStore: Awaited<ReturnType<typeof cookies>> | null = null;
  try {
    cookieStore = await cookies();
  } catch {
    cookieStore = null;
  }
  const redirectCookieMap = new Map<
    string,
    { value: string; options: CookieOptions }
  >();
  const targetDefaultUrl = `${baseUrl}${nextPath}`;
  let response = NextResponse.redirect(targetDefaultUrl);

  const supabase = createServerClient(cfg.url, cfg.publishableKey, {
    cookies: {
      getAll() {
        const merged = new Map<string, string>();
        for (const c of request.cookies.getAll()) {
          merged.set(c.name, c.value);
        }
        if (cookieStore) {
          for (const c of cookieStore.getAll()) {
            merged.set(c.name, c.value);
          }
        }
        for (const [name, entry] of redirectCookieMap.entries()) {
          merged.set(name, entry.value);
        }
        return Array.from(merged.entries()).map(([name, value]) => ({
          name,
          value,
        }));
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          redirectCookieMap.set(name, { value, options });
          response.cookies.set(name, value, options);
          if (cookieStore) {
            try {
              cookieStore.set(name, value, options);
            } catch {
              /* ignore if cookie store is read-only in this context */
            }
          }
        });
      },
    },
  });

  const redirectWithCookies = (url: string): NextResponse => {
    if (url !== targetDefaultUrl) {
      response = NextResponse.redirect(url);
      for (const [name, entry] of redirectCookieMap.entries()) {
        response.cookies.set(name, entry.value, entry.options);
      }
    }
    return response;
  };

  const { data: exchangeData, error: exchangeError } =
    await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    console.warn(
      "[auth/callback] oauth_exchange_failed:",
      exchangeError.code ?? exchangeError.status ?? "unknown"
    );
    const isExpiredErr = /expired|otp|token/i.test(exchangeError.message ?? "");
    return NextResponse.redirect(
      isRecoveryFlow || (callbackErrorCode === "otp_expired" && isExpiredErr)
        ? `${baseUrl}/forgot-password?error=link_expired`
        : `${baseUrl}/login?error=oauth_exchange_failed`
    );
  }

  const {
    data: { user: verifiedUser },
  } = await supabase.auth.getUser();

  const user = verifiedUser ?? exchangeData.user;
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

  const { onboardingCompleted } = await ensureUserProfile(supabase, user);

  if (!onboardingCompleted) {
    return redirectWithCookies(`${baseUrl}/onboarding`);
  }

  return redirectWithCookies(`${baseUrl}${nextPath}`);
}
