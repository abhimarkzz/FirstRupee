import { NextResponse } from "next/server";
import type { MentorVerifiedProfile } from "@/types/contracts";
import { createClient } from "../../../lib/supabase/server";
import { generateMentorAdvice } from "../../../engine/mentor";
import { mentorQuestionPayloadSchema } from "../../../engine/validation";

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
} as const;

function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "local";
}

async function fetchVerifiedUserProfile(): Promise<MentorVerifiedProfile | null> {
  try {
    const supabase = await createClient();
    if (!supabase) return null;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: profileRow } = await supabase
      .from("profiles")
      .select("full_name, role, founder_stage, org_name")
      .eq("id", user.id)
      .maybeSingle();

    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const fallbackName =
      (typeof meta.full_name === "string" ? meta.full_name : null) ??
      (typeof meta.name === "string" ? meta.name : null);

    return {
      fullName: profileRow?.full_name ?? fallbackName ?? null,
      role:
        profileRow?.role === "student" || profileRow?.role === "organizer"
          ? profileRow.role
          : null,
      founderStage:
        profileRow?.founder_stage === "have_startup" ||
        profileRow?.founder_stage === "building_idea" ||
        profileRow?.founder_stage === "exploring"
          ? profileRow.founder_stage
          : null,
      orgName: profileRow?.org_name ?? null,
    };
  } catch {
    return null;
  }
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

  const parsed = mentorQuestionPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 422, headers: SECURITY_HEADERS }
    );
  }

  const clientIp = extractClientIp(request);
  const verifiedProfile = await fetchVerifiedUserProfile();

  const advice = await generateMentorAdvice(
    parsed.data.input,
    parsed.data.simulation,
    parsed.data.question,
    clientIp,
    {
      history: parsed.data.history,
      workspaceContext: parsed.data.workspaceContext,
      verifiedProfile,
    }
  );

  return NextResponse.json(advice, { status: 200, headers: SECURITY_HEADERS });
}
