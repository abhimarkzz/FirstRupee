import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { proxy } from "../src/proxy";
import { GET as authCallbackGet } from "../src/app/auth/callback/route";
import {
  runEmailSignIn,
  runEmailSignup,
  runGoogleOAuth,
} from "../src/lib/supabase/auth-flows";
import { ensureUserProfile } from "../src/lib/supabase/profile";

function makeMockProfileDb(initialRow: {
  id: string;
  full_name: string | null;
  email: string | null;
  onboarding_completed: boolean;
} | null) {
  let row = initialRow ? { ...initialRow } : null;
  const inserts: Array<Record<string, unknown>> = [];
  const updates: Array<Record<string, unknown>> = [];

  return {
    get row() {
      return row;
    },
    inserts,
    updates,
    from(table: string) {
      expect(table).toBe("profiles");
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: row, error: null }),
          }),
        }),
        insert: async (payload: Record<string, unknown>) => {
          inserts.push(payload);
          row = {
            id: String(payload.id),
            full_name: (payload.full_name as string | null) ?? null,
            email: (payload.email as string | null) ?? null,
            onboarding_completed: Boolean(payload.onboarding_completed ?? false),
          };
          return { data: row, error: null };
        },
        update: (payload: Record<string, unknown>) => ({
          eq: async () => {
            updates.push(payload);
            if (row) {
              row = {
                ...row,
                full_name:
                  "full_name" in payload
                    ? (payload.full_name as string | null)
                    : row.full_name,
                email:
                  "email" in payload ? (payload.email as string | null) : row.email,
              };
            }
            return { data: row, error: null };
          },
        }),
      };
    },
  };
}

describe("FirstRupee Supabase SSR Auth Flows, Callback & Proxy", () => {
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const prevKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_key";
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (prevUrl !== undefined) {
      process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    } else {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    }
    if (prevKey !== undefined) {
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = prevKey;
    } else {
      delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    }
  });

  it("1. Proxy allows auth routes untouched and forwards /?code=... to /auth/callback", async () => {
    const codeReq = new NextRequest("http://localhost:3000/?code=pkce_abc&next=/");
    const codeRes = await proxy(codeReq);
    expect(codeRes.status).toBe(307);
    expect(codeRes.headers.get("location")).toBe(
      "http://localhost:3000/auth/callback?code=pkce_abc&next=/"
    );

    const errReq = new NextRequest(
      "http://localhost:3000/?error=access_denied&error_description=User+denied"
    );
    const errRes = await proxy(errReq);
    expect(errRes.status).toBe(307);
    expect(errRes.headers.get("location")).toBe(
      "http://localhost:3000/login?error=access_denied&error_description=User+denied"
    );

    const cbReq = new NextRequest("http://localhost:3000/auth/callback?code=pkce_abc");
    const cbRes = await proxy(cbReq);
    expect(cbRes.status).toBe(200);
    expect(cbRes.headers.get("location")).toBeNull();

    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    for (const p of ["/login", "/signup", "/forgot-password", "/reset-password"]) {
      const res = await proxy(new NextRequest(`http://localhost:3000${p}`));
      expect(res.status).toBe(200);
      expect(res.headers.get("location")).toBeNull();
    }
  });

  it("2. /auth/callback redirects missing code and failed code exchange to /login?error=..., preserving open-redirect rejection", async () => {
    const missingCodeRes = await authCallbackGet(
      new NextRequest("http://localhost:3000/auth/callback?next=//evil.com")
    );
    expect(missingCodeRes.status).toBe(307);
    expect(missingCodeRes.headers.get("location")).toBe(
      "http://localhost:3000/login?error=missing_code"
    );

    const warns: string[] = [];
    vi.spyOn(console, "warn").mockImplementation((...args: unknown[]) => {
      warns.push(args.map(String).join(" "));
    });
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "invalid_grant", error_description: "bad verifier" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    );

    const failedExchangeRes = await authCallbackGet(
      new NextRequest("http://localhost:3000/auth/callback?code=bad_code_secret&next=https://evil.com")
    );
    expect(failedExchangeRes.status).toBe(307);
    expect(failedExchangeRes.headers.get("location")).toBe(
      "http://localhost:3000/login?error=oauth_exchange_failed"
    );
    expect(warns.join(" ")).not.toContain("bad_code_secret");

    // Verify valid OAuth callback attaches session cookie directly onto NextResponse.redirect and blocks //evil.com
    vi.restoreAllMocks();
    const headerPayload = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
    const bodyPayload = Buffer.from(JSON.stringify({ sub: "oauth-user-1", exp: 9999999999 })).toString("base64url");
    const fakeJwt = `${headerPayload}.${bodyPayload}.sig`;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes("/auth/v1/token")) {
        return new Response(
          JSON.stringify({
            access_token: fakeJwt,
            token_type: "bearer",
            expires_in: 3600,
            refresh_token: "ref_tok_123",
            user: {
              id: "oauth-user-1",
              email: "googleuser@college.ac.in",
              user_metadata: { full_name: "Priya Verma" },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/auth/v1/user")) {
        return new Response(
          JSON.stringify({
            id: "oauth-user-1",
            email: "googleuser@college.ac.in",
            user_metadata: { full_name: "Priya Verma" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/rest/v1/profiles")) {
        return new Response(
          JSON.stringify({
            id: "oauth-user-1",
            full_name: "Priya Verma",
            email: "googleuser@college.ac.in",
            onboarding_completed: true,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } });
    });

    const encodedVerifier = `base64-${Buffer.from(JSON.stringify("verifier_secret_123")).toString("base64url")}`;
    const okCallbackReq = new NextRequest(
      "http://localhost:3000/auth/callback?code=valid_pkce_code&next=//evil.com",
      {
        headers: {
          cookie: `sb-example-auth-token-code-verifier=${encodedVerifier}`,
        },
      }
    );
    const okCallbackRes = await authCallbackGet(okCallbackReq);
    expect(okCallbackRes.status).toBe(307);
    expect(okCallbackRes.headers.get("location")).toBe("http://localhost:3000/");
    const setCookies = okCallbackRes.headers.getSetCookie();
    expect(setCookies.some((c) => c.includes("sb-example-auth-token="))).toBe(true);
  });

  it("3. ensureUserProfile populates full_name for new users and never overwrites custom profile names", async () => {
    const dbNew = makeMockProfileDb(null);
    const created = await ensureUserProfile(
      dbNew as unknown as SupabaseClient,
      {
        id: "user-1",
        email: "aarav@iitb.ac.in",
        user_metadata: { full_name: "Aarav Sharma" },
      }
    );
    expect(created.onboardingCompleted).toBe(false);
    expect(dbNew.inserts).toHaveLength(1);
    expect(dbNew.row?.full_name).toBe("Aarav Sharma");

    const dbExisting = makeMockProfileDb({
      id: "user-2",
      full_name: "Custom Founder Name",
      email: "founder@college.ac.in",
      onboarding_completed: true,
    });
    const existing = await ensureUserProfile(
      dbExisting as unknown as SupabaseClient,
      {
        id: "user-2",
        email: "founder@college.ac.in",
        user_metadata: { name: "Google Display Name" },
      }
    );
    expect(existing.onboardingCompleted).toBe(true);
    expect(dbExisting.updates).toHaveLength(0);
    expect(dbExisting.row?.full_name).toBe("Custom Founder Name");
  });

  it("4. AuthCard signup/login/OAuth flows handle immediate session, duplicate identities:[], errors, and Google redirectTo", async () => {
    const push = vi.fn();
    const refresh = vi.fn();
    const router = { push, refresh };

    // (a) Immediate session on Sign-Up saves profiles.full_name and routes to /onboarding
    const dbImmediate = makeMockProfileDb(null);
    const mockImmediateClient = {
      auth: {
        signUp: async () => ({
          data: {
            session: {
              access_token: "tok",
              user: {
                id: "u-new",
                email: "diya@college.ac.in",
                user_metadata: { full_name: "Diya Nair" },
              },
            },
            user: {
              id: "u-new",
              email: "diya@college.ac.in",
              user_metadata: { full_name: "Diya Nair" },
            },
          },
          error: null,
        }),
      },
      from: dbImmediate.from.bind(dbImmediate),
    } as unknown as SupabaseClient;

    const immediateRes = await runEmailSignup(
      mockImmediateClient,
      router,
      "http://localhost:3000",
      {
        fullName: "Diya Nair",
        email: "diya@college.ac.in",
        password: "Password123!",
      }
    );
    expect(immediateRes.error).toBeNull();
    expect(immediateRes.notice).toBeNull();
    expect(immediateRes.redirectedTo).toBe("/onboarding");
    expect(dbImmediate.row?.full_name).toBe("Diya Nair");
    expect(push).toHaveBeenCalledWith("/onboarding");
    expect(refresh).toHaveBeenCalled();

    // (b) Existing email on Sign-Up (`identities: []`) shows actionable error, never "check your email"
    const mockDuplicateClient = {
      auth: {
        signUp: async () => ({
          data: {
            session: null,
            user: { id: "u-dup", identities: [] },
          },
          error: null,
        }),
      },
    } as unknown as SupabaseClient;

    const dupRes = await runEmailSignup(
      mockDuplicateClient,
      router,
      "http://localhost:3000",
      {
        fullName: "Diya Nair",
        email: "existing@college.ac.in",
        password: "Password123!",
      }
    );
    expect(dupRes.notice).toBeNull();
    expect(dupRes.error).toContain("already exists");

    // (c) Explicit error on Sign-Up suppresses notice cleanly
    const mockErrClient = {
      auth: {
        signUp: async () => ({
          data: { session: null, user: null },
          error: { status: 429, message: "Email rate limit exceeded" },
        }),
      },
    } as unknown as SupabaseClient;

    const errRes = await runEmailSignup(
      mockErrClient,
      router,
      "http://localhost:3000",
      {
        fullName: "Diya Nair",
        email: "new@college.ac.in",
        password: "Password123!",
      }
    );
    expect(errRes.notice).toBeNull();
    expect(errRes.error).toContain("Too many sign-up attempts");

    // (d) Sign-In routes to "/" + router.refresh() and backfills profile if needed
    push.mockClear();
    refresh.mockClear();
    const dbSignIn = makeMockProfileDb(null);
    const mockSignInClient = {
      auth: {
        signInWithPassword: async () => ({
          data: {
            user: {
              id: "u-login",
              email: "login@college.ac.in",
              user_metadata: { full_name: "Rohan Mehta" },
            },
          },
          error: null,
        }),
        getUser: async () => ({
          data: {
            user: {
              id: "u-login",
              email: "login@college.ac.in",
              user_metadata: { full_name: "Rohan Mehta" },
            },
          },
        }),
      },
      from: dbSignIn.from.bind(dbSignIn),
    } as unknown as SupabaseClient;

    const loginRes = await runEmailSignIn(mockSignInClient, router, {
      email: "login@college.ac.in",
      password: "Password123!",
    });
    expect(loginRes.error).toBeNull();
    expect(loginRes.redirectedTo).toBe("/");
    expect(dbSignIn.row?.full_name).toBe("Rohan Mehta");
    expect(push).toHaveBeenCalledWith("/");
    expect(refresh).toHaveBeenCalled();

    // (e) Google OAuth passes ${origin}/auth/callback and surfaces error message
    const signInWithOAuth = vi.fn(async () => ({
      error: { message: "Unsupported provider: google" },
    }));
    const oauthClient = { auth: { signInWithOAuth } } as unknown as SupabaseClient;
    const oauthRes = await runGoogleOAuth(oauthClient, "http://localhost:3000");
    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: "http://localhost:3000/auth/callback" },
    });
    expect(oauthRes.error).toBe("Unsupported provider: google");
  });
});
