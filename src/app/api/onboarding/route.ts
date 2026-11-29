import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ensureUserProfile } from "@/lib/supabase/profile";
import { onboardingPayloadSchema, sanitizeUntrustedText } from "@/engine/validation";

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
} as const;

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateInviteCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
  }
  return code;
}

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 422, headers: SECURITY_HEADERS }
    );
  }

  const parsed = onboardingPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Validation failed",
      },
      { status: 422, headers: SECURITY_HEADERS }
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured. Continue in Guest Demo mode." },
      { status: 503, headers: SECURITY_HEADERS }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Please sign in before completing onboarding." },
      { status: 401, headers: SECURITY_HEADERS }
    );
  }

  const data = parsed.data;
  await ensureUserProfile(supabase, user);

  if (data.role === "student") {
    let orgName: string | null = null;
    const cleanCode = data.inviteCode?.trim().toUpperCase() ?? "";

    if (cleanCode) {
      const { data: cohort } = await supabase
        .from("ecell_cohorts")
        .select("id, college_name")
        .eq("invite_code", cleanCode)
        .maybeSingle();

      if (!cohort) {
        return NextResponse.json(
          { error: "College invite code was not found. Leave blank or check with your E-Cell organizer." },
          { status: 422, headers: SECURITY_HEADERS }
        );
      }
      orgName = cohort.college_name;
    }

    const { error: profileError } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        email: user.email ?? null,
        role: "student",
        founder_stage: data.founderStage,
        org_name: orgName,
        onboarding_completed: true,
      },
      { onConflict: "id" }
    );

    if (profileError) {
      return NextResponse.json(
        { error: "Could not save onboarding profile." },
        { status: 500, headers: SECURITY_HEADERS }
      );
    }

    return NextResponse.json(
      { ok: true, role: "student", orgName },
      { status: 200, headers: SECURITY_HEADERS }
    );
  }

  // Organizer flow: ensure profile exists first, then create cohort with unique 6-char code
  const collegeName = sanitizeUntrustedText(data.collegeName);
  const { error: preProfileErr } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      email: user.email ?? null,
      role: "organizer",
      founder_stage: null,
      org_name: collegeName,
      onboarding_completed: true,
    },
    { onConflict: "id" }
  );

  if (preProfileErr) {
    return NextResponse.json(
      { error: "Could not save organizer profile." },
      { status: 500, headers: SECURITY_HEADERS }
    );
  }

  let inviteCode = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateInviteCode();
    const { error: cohortErr } = await supabase.from("ecell_cohorts").insert({
      organizer_id: user.id,
      college_name: collegeName,
      invite_code: candidate,
    });
    if (!cohortErr) {
      inviteCode = candidate;
      break;
    }
  }

  if (!inviteCode) {
    return NextResponse.json(
      { error: "Could not generate cohort invite code. Please retry." },
      { status: 500, headers: SECURITY_HEADERS }
    );
  }

  return NextResponse.json(
    { ok: true, role: "organizer", collegeName, inviteCode },
    { status: 200, headers: SECURITY_HEADERS }
  );
}
