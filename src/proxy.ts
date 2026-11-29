import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "./lib/supabase/config";

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // Safety net: if Supabase falls back to Site URL (`/?code=...`), forward to PKCE callback.
  if (pathname === "/" && searchParams.has("code")) {
    const callbackUrl = request.nextUrl.clone();
    callbackUrl.pathname = "/auth/callback";
    return NextResponse.redirect(callbackUrl);
  }

  // Preserve upstream OAuth/email errors landed on Site URL `/` instead of dropping them at `/login`.
  if (
    pathname === "/" &&
    (searchParams.has("error") || searchParams.has("error_code"))
  ) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    return NextResponse.redirect(loginUrl);
  }

  // Never alter cookies or intercept PKCE verifier state on `/auth/callback`.
  if (pathname.startsWith("/auth/callback")) {
    return NextResponse.next({ request });
  }

  const cfg = getSupabaseConfig();
  if (!cfg) {
    return NextResponse.next({ request });
  }

  const pendingCookies = new Map<string, { value: string; options: CookieOptions }>();
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(cfg.url, cfg.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          pendingCookies.set(name, { value, options });
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        pendingCookies.forEach(({ value, options }, name) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  // Refresh session cookies cleanly using getUser() without redirecting public auth pages.
  await supabase.auth.getUser();

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
