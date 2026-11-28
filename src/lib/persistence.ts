import type {
  ECellCohortRow,
  SimulationResult,
  SpendLogEntry,
  VentureInput,
} from "@/types/contracts";
import { createClient } from "@/lib/supabase/client";
import {
  normalizeLegacyVentureInput,
  sanitizeUntrustedText,
  validateProofFileMeta,
} from "@/engine/validation";
import type { VentureListItem } from "@/components/route-helpers";

export const KEY_MILESTONES = "firstrupee.milestones.v2";
export const KEY_MILESTONE_PROOFS = "firstrupee.milestoneProofs.v1";
export const KEY_SPEND_LOG = "firstrupee.log.v2";
export const KEY_CUSTOM_VENTURES = "firstrupee.customVentures.v1";

const LEGACY_KEYS: Record<string, string> = {
  [KEY_MILESTONES]: "pehlarupee.milestones.v2",
  [KEY_MILESTONE_PROOFS]: "pehlarupee.milestoneProofs.v1",
  [KEY_SPEND_LOG]: "pehlarupee.log.v2",
  [KEY_CUSTOM_VENTURES]: "pehlarupee.customVentures.v1",
};

export interface ProfileRowSummary {
  fullName: string | null;
  email: string | null;
  role: "student" | "organizer" | null;
  founderStage: "have_startup" | "building_idea" | "exploring" | null;
  orgName: string | null;
  onboardingCompleted: boolean;
}

export interface UserProfileSummary {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  role: "student" | "organizer" | null;
  founderStage: "have_startup" | "building_idea" | "exploring" | null;
  orgName: string | null;
  onboardingCompleted: boolean;
}

export function mergeUserAndProfile(
  user: UserProfileSummary,
  profile: ProfileRowSummary | null
): UserProfileSummary {
  if (!profile) return user;
  return {
    ...user,
    email: user.email ?? profile.email,
    fullName: profile.fullName ?? user.fullName,
    role: profile.role ?? user.role,
    founderStage: profile.founderStage ?? user.founderStage,
    orgName: profile.orgName ?? user.orgName,
    onboardingCompleted: profile.onboardingCompleted || user.onboardingCompleted,
  };
}

export interface MilestoneProofRecord {
  completed: boolean;
  proofUrl?: string;
  proofNote?: string;
}

export interface CohortSummary {
  id: string;
  collegeName: string;
  inviteCode: string;
}

export interface HydratedWorkspace {
  mode: "cloud" | "guest";
  user: UserProfileSummary | null;
  activeVentureId: string | null;
  activeInput: VentureInput | null;
  customVentures: VentureListItem[];
  proofs: Record<string, MilestoneProofRecord>;
  spendLogs: SpendLogEntry[] | null;
  cohort: CohortSummary | null;
  organizerVentures: ECellCohortRow[];
}

export function readLocalStorage<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw !== null) {
      return JSON.parse(raw) as T;
    }
    const legacyKey = LEGACY_KEYS[key];
    if (legacyKey) {
      const legacyRaw = window.localStorage.getItem(legacyKey);
      if (legacyRaw !== null) {
        return JSON.parse(legacyRaw) as T;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function writeLocalStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

export function clearLocalStorage(): void {
  try {
    for (const key of [KEY_MILESTONES, KEY_MILESTONE_PROOFS, KEY_SPEND_LOG]) {
      window.localStorage.removeItem(key);
      const legacyKey = LEGACY_KEYS[key];
      if (legacyKey) window.localStorage.removeItem(legacyKey);
    }
  } catch {
    /* storage unavailable */
  }
}

export function computeVentureStage(
  result: SimulationResult,
  completedCount: number,
  firstSaleINR: number
): ECellCohortRow["stage"] {
  if (firstSaleINR > 0) return "first_sale";
  if (result.trueMarginPct > 0) return "margin_positive";
  if (completedCount > 0) return "simulated";
  return "idea";
}

function loadGuestWorkspace(): HydratedWorkspace {
  const doneIds = readLocalStorage<string[]>(KEY_MILESTONES) ?? [];
  const savedProofs =
    readLocalStorage<Record<string, MilestoneProofRecord>>(KEY_MILESTONE_PROOFS) ?? {};

  const proofs: Record<string, MilestoneProofRecord> = { ...savedProofs };
  for (const id of doneIds) {
    proofs[id] = { ...(proofs[id] ?? {}), completed: true };
  }

  const savedCustom = readLocalStorage<VentureListItem[]>(KEY_CUSTOM_VENTURES);
  const customVentures: VentureListItem[] = Array.isArray(savedCustom)
    ? savedCustom
        .map((v): VentureListItem | null => {
          const normalized = normalizeLegacyVentureInput(v?.input);
          return normalized ? { ...v, input: normalized, isCustom: true } : null;
        })
        .filter((v): v is VentureListItem => v !== null)
    : [];

  const spendLogs = readLocalStorage<SpendLogEntry[]>(KEY_SPEND_LOG);

  return {
    mode: "guest",
    user: null,
    activeVentureId: null,
    activeInput: null,
    customVentures,
    proofs,
    spendLogs: Array.isArray(spendLogs) ? spendLogs : null,
    cohort: null,
    organizerVentures: [],
  };
}

export async function loadWorkspace(
  defaultInput: VentureInput,
  defaultResult: SimulationResult,
  defaultLogs: SpendLogEntry[]
): Promise<HydratedWorkspace> {
  const supabase = createClient();
  if (!supabase) {
    return loadGuestWorkspace();
  }

  let verifiedUser: { id: string; email?: string | null; user_metadata?: Record<string, unknown> } | null = null;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    verifiedUser = user;
  } catch {
    return loadGuestWorkspace();
  }

  if (!verifiedUser) {
    return loadGuestWorkspace();
  }

  const meta = (verifiedUser.user_metadata ?? {}) as Record<string, unknown>;
  let userSummary: UserProfileSummary = {
    id: verifiedUser.id,
    email: verifiedUser.email ?? null,
    fullName:
      (typeof meta.full_name === "string" ? meta.full_name : null) ??
      (typeof meta.name === "string" ? meta.name : null),
    avatarUrl: typeof meta.avatar_url === "string" ? meta.avatar_url : null,
    role: null,
    founderStage: null,
    orgName: null,
    onboardingCompleted: false,
  };

  let activeVentureId: string | null = null;
  let activeInput: VentureInput | null = null;
  const customVentures: VentureListItem[] = [];
  const proofs: Record<string, MilestoneProofRecord> = {};
  let spendLogs: SpendLogEntry[] | null = null;
  let cohort: CohortSummary | null = null;
  let organizerVentures: ECellCohortRow[] = [];

  try {
    const { data: profileRow } = await supabase
      .from("profiles")
      .select("id, full_name, email, role, founder_stage, org_name, onboarding_completed")
      .eq("id", verifiedUser.id)
      .maybeSingle();

    if (profileRow) {
      userSummary = mergeUserAndProfile(userSummary, {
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
      });
    }

    const { data: ventureRows } = await supabase
      .from("ventures")
      .select("id, cohort_id, input_json")
      .eq("user_id", verifiedUser.id)
      .order("updated_at", { ascending: false });

    if (ventureRows && ventureRows.length > 0) {
      activeVentureId = String(ventureRows[0].id);
      activeInput =
        normalizeLegacyVentureInput(ventureRows[0].input_json) ??
        (ventureRows[0].input_json as VentureInput);

      for (const row of ventureRows) {
        const inp =
          normalizeLegacyVentureInput(row.input_json) ??
          (row.input_json as VentureInput | null);
        if (inp && inp.name) {
          customVentures.push({
            id: String(row.id),
            label: inp.name,
            tagline: `₹${inp.sellingPriceINR} · ${inp.channel} · ₹${inp.startingCapitalINR.toLocaleString("en-IN")} capital`,
            input: inp,
            isCustom: true,
          });
        }
      }
    } else {
      let matchedCohortId: string | null = null;
      if (userSummary.orgName) {
        const { data: orgCohort } = await supabase
          .from("ecell_cohorts")
          .select("id")
          .eq("college_name", userSummary.orgName)
          .limit(1)
          .maybeSingle();
        if (orgCohort) matchedCohortId = String(orgCohort.id);
      }

      const firstSaleINR = defaultLogs
        .filter((l) => l.type === "revenue")
        .reduce((s, l) => s + l.amountINR, 0);

      const { data: inserted } = await supabase
        .from("ventures")
        .insert({
          user_id: verifiedUser.id,
          cohort_id: matchedCohortId,
          input_json: defaultInput,
          readiness_score: defaultResult.readiness.totalScore,
          true_margin_pct: defaultResult.trueMarginPct,
          stage: computeVentureStage(defaultResult, 0, firstSaleINR),
          first_sale_inr: firstSaleINR,
        })
        .select("id")
        .single();

      if (inserted?.id) {
        activeVentureId = String(inserted.id);
        activeInput = defaultInput;
        if (defaultLogs.length > 0) {
          await supabase.from("spend_logs").insert(
            defaultLogs.map((l) => ({
              venture_id: activeVentureId,
              day: l.day,
              category: l.category,
              entry_type: l.type,
              amount_inr: l.amountINR,
              note: l.note,
            }))
          );
        }
      }
    }

    if (activeVentureId) {
      const [{ data: msRows }, { data: logRows }] = await Promise.all([
        supabase
          .from("milestone_progress")
          .select("milestone_id, completed, proof_url, proof_note")
          .eq("venture_id", activeVentureId),
        supabase
          .from("spend_logs")
          .select("id, day, category, entry_type, amount_inr, note")
          .eq("venture_id", activeVentureId)
          .order("day", { ascending: true }),
      ]);

      for (const m of msRows ?? []) {
        proofs[String(m.milestone_id)] = {
          completed: Boolean(m.completed),
          proofUrl: m.proof_url ?? undefined,
          proofNote: m.proof_note ?? undefined,
        };
      }

      if (logRows && logRows.length > 0) {
        spendLogs = logRows.map((l) => ({
          id: String(l.id),
          day: Number(l.day),
          category: String(l.category),
          type: l.entry_type === "revenue" ? "revenue" : "spend",
          amountINR: Number(l.amount_inr),
          note: String(l.note ?? ""),
        }));
      }
    }

    const res = await fetch("/api/cohort", { cache: "no-store" });
    if (res.ok) {
      const cohortData = (await res.json()) as {
        cohort: CohortSummary | null;
        ventures: ECellCohortRow[];
      };
      cohort = cohortData.cohort;
      organizerVentures = cohortData.ventures ?? [];
    }
  } catch {
    /* keep authenticated userSummary even if optional table reads fail */
  }

  return {
    mode: "cloud",
    user: userSummary,
    activeVentureId,
    activeInput,
    customVentures,
    proofs,
    spendLogs,
    cohort,
    organizerVentures,
  };
}

export async function syncCloudVenture(params: {
  ventureId: string;
  input: VentureInput;
  result: SimulationResult;
  completedCount: number;
  firstSaleINR: number;
}): Promise<void> {
  const supabase = createClient();
  if (!supabase) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("ventures")
    .update({
      input_json: params.input,
      readiness_score: params.result.readiness.totalScore,
      true_margin_pct: params.result.trueMarginPct,
      stage: computeVentureStage(
        params.result,
        params.completedCount,
        params.firstSaleINR
      ),
      first_sale_inr: params.firstSaleINR,
      updated_at: new Date().toISOString(),
    })
    .eq("id", params.ventureId)
    .eq("user_id", user.id);
}

export async function createCloudVenture(params: {
  input: VentureInput;
  result: SimulationResult;
  cohortId: string | null;
}): Promise<string | null> {
  const supabase = createClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("ventures")
    .insert({
      user_id: user.id,
      cohort_id: params.cohortId,
      input_json: params.input,
      readiness_score: params.result.readiness.totalScore,
      true_margin_pct: params.result.trueMarginPct,
      stage: computeVentureStage(params.result, 0, 0),
      first_sale_inr: 0,
    })
    .select("id")
    .single();

  return data?.id ? String(data.id) : null;
}

export async function deleteCloudVenture(ventureId: string): Promise<void> {
  const supabase = createClient();
  if (!supabase) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("ventures")
    .delete()
    .eq("id", ventureId)
    .eq("user_id", user.id);
}

export async function saveMilestoneProof(params: {
  ventureId: string | null;
  milestoneId: string;
  completed: boolean;
  proofUrl?: string;
  proofNote?: string;
}): Promise<void> {
  const supabase = createClient();
  if (!supabase || !params.ventureId) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("milestone_progress").upsert(
    {
      venture_id: params.ventureId,
      milestone_id: params.milestoneId,
      completed: params.completed,
      proof_url: params.proofUrl ?? null,
      proof_note: params.proofNote ? sanitizeUntrustedText(params.proofNote).slice(0, 240) : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "venture_id,milestone_id" }
  );
}

export async function uploadMilestoneProofFile(params: {
  ventureId: string | null;
  milestoneId: string;
  file: File;
}): Promise<{ ok: true; proofUrl: string } | { ok: false; error: string }> {
  const check = validateProofFileMeta({
    type: params.file.type,
    size: params.file.size,
  });
  if (!check.ok) return check;

  const supabase = createClient();
  if (!supabase || !params.ventureId) {
    return {
      ok: false,
      error: "Sign in to upload proof files to cloud storage, or save a proof note locally.",
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      error: "Sign in to upload proof files to cloud storage, or save a proof note locally.",
    };
  }

  const ext =
    params.file.type === "application/pdf"
      ? "pdf"
      : params.file.type === "image/png"
        ? "png"
        : "jpg";
  const safeMilestone = params.milestoneId.replace(/[^a-zA-Z0-9_-]/g, "");
  const path = `${user.id}/${params.ventureId}/${safeMilestone}-${Date.now()}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from("milestone-proofs")
    .upload(path, params.file, {
      contentType: params.file.type,
      upsert: true,
    });

  if (uploadErr) {
    return { ok: false, error: "Could not upload proof file. Verify storage bucket configuration." };
  }

  const { data: signedData } = await supabase.storage
    .from("milestone-proofs")
    .createSignedUrl(path, 60 * 60 * 24 * 7);

  return { ok: true, proofUrl: signedData?.signedUrl ?? path };
}

export async function insertCloudSpendLogs(
  ventureId: string | null,
  entries: Omit<SpendLogEntry, "id">[]
): Promise<SpendLogEntry[] | null> {
  const supabase = createClient();
  if (!supabase || !ventureId || entries.length === 0) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("spend_logs")
    .insert(
      entries.map((e) => ({
        venture_id: ventureId,
        day: e.day,
        category: e.category,
        entry_type: e.type,
        amount_inr: e.amountINR,
        note: e.note,
      }))
    )
    .select("id, day, category, entry_type, amount_inr, note");

  if (!data) return null;
  return data.map((l) => ({
    id: String(l.id),
    day: Number(l.day),
    category: String(l.category),
    type: l.entry_type === "revenue" ? "revenue" : "spend",
    amountINR: Number(l.amount_inr),
    note: String(l.note ?? ""),
  }));
}

export async function resetCloudSpendLogs(
  ventureId: string | null,
  seedEntries: SpendLogEntry[]
): Promise<void> {
  const supabase = createClient();
  if (!supabase || !ventureId) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("spend_logs").delete().eq("venture_id", ventureId);

  if (seedEntries.length > 0) {
    await supabase.from("spend_logs").insert(
      seedEntries.map((l) => ({
        venture_id: ventureId,
        day: l.day,
        category: l.category,
        entry_type: l.type,
        amount_inr: l.amountINR,
        note: l.note,
      }))
    );
  }
}

export async function signOutUser(): Promise<void> {
  const supabase = createClient();
  if (!supabase) return;
  await supabase.auth.signOut();
}
