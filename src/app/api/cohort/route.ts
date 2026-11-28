import { NextResponse } from "next/server";
import type { ECellCohortRow, VentureInput } from "@/types/contracts";
import { createClient } from "../../../lib/supabase/server";
import { joinCohortSchema } from "../../../engine/validation";

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
} as const;

const MODEL_LABELS: Record<string, string> = {
  d2c_apparel: "Clothing & Apparel",
  food_kitchen: "Food & Cloud Kitchen",
  homemade_artisan: "Homemade & Artisan Goods",
  thrift_resale: "Thrift & Reselling",
  micro_saas: "Software / App / AI Tool",
  digital_products: "Notes, Courses & Digital Goods",
  freelance_agency: "Freelance, Design & Agency",
  campus_service: "Local / Campus Service",
  event_merch: "College Events & Fest Merch",
  fmcg_snacks: "Packaged Snacks & Beverages",
  rental_sharing: "Rentals & Peer Sharing",
  custom_other: "Other / Custom Business",
  cloud_kitchen: "Food & Cloud Kitchen",
  campus_saas: "Software / App / AI Tool",
  social_thrift: "Thrift & Reselling",
  custom: "Other / Custom Business",
};

function mapStage(raw: string | null | undefined): ECellCohortRow["stage"] {
  if (raw === "simulated" || raw === "margin_positive" || raw === "first_sale") {
    return raw;
  }
  return "idea";
}

export async function GET(): Promise<NextResponse> {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { mode: "guest", cohort: null, ventures: [] },
      { status: 200, headers: SECURITY_HEADERS }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { mode: "guest", cohort: null, ventures: [] },
      { status: 200, headers: SECURITY_HEADERS }
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, org_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role === "organizer") {
    const { data: cohort } = await supabase
      .from("ecell_cohorts")
      .select("id, college_name, invite_code")
      .eq("organizer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!cohort) {
      return NextResponse.json(
        { mode: "organizer", cohort: null, ventures: [] },
        { status: 200, headers: SECURITY_HEADERS }
      );
    }

    const { data: rawVentures } = await supabase
      .from("ventures")
      .select("id, input_json, readiness_score, true_margin_pct, stage, first_sale_inr")
      .eq("cohort_id", cohort.id)
      .order("updated_at", { ascending: false });

    const ventures: ECellCohortRow[] = (rawVentures ?? []).map((row) => {
      const inp = row.input_json as Partial<VentureInput> | null;
      const model = inp?.model ?? "custom";
      return {
        id: String(row.id),
        ventureName: inp?.name?.trim() || "Student Venture",
        domain: MODEL_LABELS[model] ?? "Custom Venture",
        stage: mapStage(row.stage),
        readinessScore: Number(row.readiness_score ?? 0),
        trueMarginPct: Number(row.true_margin_pct ?? 0),
        firstSaleINR: Number(row.first_sale_inr ?? 0),
      };
    });

    return NextResponse.json(
      {
        mode: "organizer",
        cohort: {
          id: cohort.id,
          collegeName: cohort.college_name,
          inviteCode: cohort.invite_code,
        },
        ventures,
      },
      { status: 200, headers: SECURITY_HEADERS }
    );
  }

  // Student view: return their joined cohort if any
  const { data: studentVenture } = await supabase
    .from("ventures")
    .select("cohort_id")
    .eq("user_id", user.id)
    .not("cohort_id", "is", null)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let joinedCohort: { id: string; collegeName: string; inviteCode: string } | null = null;
  if (studentVenture?.cohort_id) {
    const { data: c } = await supabase
      .from("ecell_cohorts")
      .select("id, college_name, invite_code")
      .eq("id", studentVenture.cohort_id)
      .maybeSingle();
    if (c) {
      joinedCohort = {
        id: c.id,
        collegeName: c.college_name,
        inviteCode: c.invite_code,
      };
    }
  }

  return NextResponse.json(
    { mode: "student", cohort: joinedCohort, ventures: [] },
    { status: 200, headers: SECURITY_HEADERS }
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 422, headers: SECURITY_HEADERS }
    );
  }

  const parsed = joinCohortSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid invite code." },
      { status: 422, headers: SECURITY_HEADERS }
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Cloud cohorts require Supabase sign-in." },
      { status: 503, headers: SECURITY_HEADERS }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sign in to join a college E-Cell cohort." },
      { status: 401, headers: SECURITY_HEADERS }
    );
  }

  const { data: cohort } = await supabase
    .from("ecell_cohorts")
    .select("id, college_name, invite_code")
    .eq("invite_code", parsed.data.inviteCode)
    .maybeSingle();

  if (!cohort) {
    return NextResponse.json(
      { error: "No E-Cell cohort matches that 6-character invite code." },
      { status: 404, headers: SECURITY_HEADERS }
    );
  }

  // Update authenticated student's profile & ventures only (RLS + explicit user.id filter)
  await supabase
    .from("profiles")
    .update({ org_name: cohort.college_name })
    .eq("id", user.id);

  await supabase
    .from("ventures")
    .update({ cohort_id: cohort.id })
    .eq("user_id", user.id);

  return NextResponse.json(
    {
      ok: true,
      cohort: {
        id: cohort.id,
        collegeName: cohort.college_name,
        inviteCode: cohort.invite_code,
      },
    },
    { status: 200, headers: SECURITY_HEADERS }
  );
}
