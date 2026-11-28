import { z } from "zod";
import type {
  BuyerPersonaId,
  MentorFix,
  NegotiationOffer,
  NegotiationTurn,
  SimulationResult,
  SpendLogEntry,
  VentureInput,
} from "@/types/contracts";

const finiteNumber = (min = 0, max = Number.MAX_SAFE_INTEGER) =>
  z
    .number()
    .refine(Number.isFinite, { message: "Must be a finite number" })
    .min(min)
    .max(max);

export const businessModelSchema = z.enum([
  "d2c_apparel",
  "cloud_kitchen",
  "campus_saas",
  "social_thrift",
  "custom",
]);

export const salesChannelSchema = z.enum([
  "direct_upi",
  "d2c_website",
  "amazon_in",
  "instagram_dm",
  "campus_offline",
  "food_aggregator",
]);

const ventureInputObjectSchema = z.object({
  name: z.string().trim().min(1).max(120),
  model: businessModelSchema,
  channel: salesChannelSchema,
  sellingPriceINR: finiteNumber(0, 1_000_000),
  rawMaterialCostINR: finiteNumber(0, 1_000_000),
  packagingCostINR: finiteNumber(0, 100_000),
  monthlyFixedCostINR: finiteNumber(0, 10_000_000),
  marketingSpendMonthlyINR: finiteNumber(0, 10_000_000),
  expectedMonthlyUnits: finiteNumber(0, 1_000_000),
  codSharePct: finiteNumber(0, 100),
  returnRtoPct: finiteNumber(0, 100),
  wastagePct: finiteNumber(0, 100),
  founderHoursMonthly: finiteNumber(0, 744),
  founderHourlyRateINR: finiteNumber(0, 50_000),
  gstRegistered: z.boolean(),
  startingCapitalINR: finiteNumber(0, 50_000_000),
});

export const ventureInputSchema: z.ZodType<VentureInput> =
  ventureInputObjectSchema;

export const simulatePayloadSchema = z.union([
  ventureInputSchema,
  z.object({
    input: ventureInputSchema,
    completedMilestones: finiteNumber(0, 8).optional(),
  }),
]);

export const spendLogEntrySchema: z.ZodType<SpendLogEntry> = z.object({
  id: z.string().trim().min(1).max(80),
  day: z
    .number()
    .int()
    .refine(Number.isFinite, { message: "Must be a finite integer" })
    .min(1)
    .max(365),
  category: z.string().trim().min(1).max(80),
  amountINR: finiteNumber(0, 50_000_000),
  type: z.enum(["spend", "revenue"]),
  note: z.string().trim().max(400),
});

const costBreakdownItemSchema = z.object({
  key: z.string().trim().min(1).max(80),
  label: z.string().trim().min(1).max(160),
  category: z.enum(["obvious", "quiet"]),
  perUnitINR: finiteNumber(-1_000_000, 1_000_000),
  pctOfPrice: finiteNumber(-10_000, 10_000),
  sourceNote: z.string().trim().max(400),
});

const fragilityFactorSchema = z.object({
  variable: z.string().trim().min(1).max(80),
  label: z.string().trim().min(1).max(160),
  baseProfitPerUnitINR: finiteNumber(-1_000_000, 1_000_000),
  downsideProfitPerUnitINR: finiteNumber(-1_000_000, 1_000_000),
  upsideProfitPerUnitINR: finiteNumber(-1_000_000, 1_000_000),
  swingINR: finiteNumber(0, 10_000_000),
  severity: z.enum(["critical", "high", "moderate"]),
});

const monteCarloSchema = z.object({
  trials: finiteNumber(1, 50_000),
  profitProbabilityPct: finiteNumber(0, 100),
  p10MonthlyProfitINR: finiteNumber(-100_000_000, 100_000_000),
  medianMonthlyProfitINR: finiteNumber(-100_000_000, 100_000_000),
  p90MonthlyProfitINR: finiteNumber(-100_000_000, 100_000_000),
  histogram: z
    .array(
      z.object({
        bucketINR: finiteNumber(-100_000_000, 100_000_000),
        count: finiteNumber(0, 50_000),
      })
    )
    .max(50),
});

const priceCliffSchema = z.object({
  triggered: z.boolean(),
  title: z.string().trim().max(200),
  explanation: z.string().trim().max(400),
  suggestedPriceINR: finiteNumber(0, 1_000_000),
  netGainPerUnitINR: finiteNumber(-1_000_000, 1_000_000),
});

const mentorFixSchema: z.ZodType<MentorFix> = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(200),
  action: z.string().trim().min(1).max(400),
  patchedFields: ventureInputObjectSchema.partial(),
  projectedMarginGainINR: finiteNumber(-1_000_000, 1_000_000),
  projectedSurvivalGainPct: finiteNumber(-100, 100),
});

const readinessBreakdownSchema = z.object({
  totalScore: finiteNumber(0, 100),
  marginScore: finiteNumber(0, 30),
  resilienceScore: finiteNumber(0, 25),
  runwayScore: finiteNumber(0, 20),
  validationScore: finiteNumber(0, 25),
  grade: z.enum(["Ready to Spend", "Fix Fragilities", "Do Not Spend Yet"]),
});

export const simulationResultSchema: z.ZodType<SimulationResult> = z.object({
  naiveMarginPerUnitINR: finiteNumber(-1_000_000, 1_000_000),
  trueMarginPerUnitINR: finiteNumber(-1_000_000, 1_000_000),
  trueMarginPct: finiteNumber(-10_000, 10_000),
  breakEvenUnits: finiteNumber(0, 10_000_000).nullable(),
  monthsToBreakEven: finiteNumber(0, 10_000),
  totalHiddenCostPerUnitINR: finiteNumber(0, 10_000_000),
  cashLockupPerUnitINR: finiteNumber(0, 10_000_000),
  breakdown: z.array(costBreakdownItemSchema).max(30),
  fragility: z.array(fragilityFactorSchema).max(20),
  monteCarlo: monteCarloSchema,
  priceCliff: priceCliffSchema,
  mentorFixes: z.array(mentorFixSchema).max(10),
  readiness: readinessBreakdownSchema,
});

export const mentorQuestionPayloadSchema = z.object({
  input: ventureInputSchema,
  simulation: simulationResultSchema,
  question: z.string().trim().min(1).max(400),
});

export type MentorQuestionPayload = z.infer<typeof mentorQuestionPayloadSchema>;

/**
 * Strips ASCII control characters and angle brackets from untrusted user text
 * and caps output length at 400 characters.
 */
export function sanitizeUntrustedText(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 400);
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export type CsvImportResult =
  | { ok: true; entries: Omit<SpendLogEntry, "id">[] }
  | { ok: false; error: string };

/**
 * Strictly parses and Zod-validates CSV rows formatted as:
 * day,category,type,amountINR,note
 */
export function parseSpendLogCsv(csvText: string): CsvImportResult {
  const rawLines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (rawLines.length === 0) {
    return { ok: false, error: "CSV file is empty." };
  }

  let startIdx = 0;
  const firstCols = splitCsvLine(rawLines[0]).map((c) => c.toLowerCase());
  if (
    firstCols.length >= 4 &&
    firstCols[0] === "day" &&
    firstCols[1] === "category" &&
    firstCols[2] === "type"
  ) {
    startIdx = 1;
  }

  const dataLines = rawLines.slice(startIdx);
  if (dataLines.length === 0) {
    return { ok: false, error: "CSV contains header only and no data rows." };
  }
  if (dataLines.length > 200) {
    return { ok: false, error: "CSV exceeds maximum of 200 rows per import." };
  }

  const entries: Omit<SpendLogEntry, "id">[] = [];
  for (let i = 0; i < dataLines.length; i++) {
    const rowNum = startIdx + i + 1;
    const cols = splitCsvLine(dataLines[i]);
    if (cols.length < 4 || cols.length > 5) {
      return {
        ok: false,
        error: `Row ${rowNum}: expected 4 or 5 columns (day,category,type,amountINR,note), got ${cols.length}.`,
      };
    }

    const [dayRaw, catRaw, typeRaw, amtRaw, noteRaw = ""] = cols;
    const dayNum = Number(dayRaw);
    const amountNum = Number(amtRaw);
    const normalizedType = typeRaw.toLowerCase();

    const candidate = {
      id: `csv-${rowNum}`,
      day: dayNum,
      category: sanitizeUntrustedText(catRaw),
      type: normalizedType,
      amountINR: amountNum,
      note: sanitizeUntrustedText(noteRaw),
    };

    const parsed = spendLogEntrySchema.safeParse(candidate);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path.join(".") || "row";
      return {
        ok: false,
        error: `Row ${rowNum} (${field}): ${issue?.message ?? "invalid value"}.`,
      };
    }

    if (parsed.data.amountINR <= 0) {
      return {
        ok: false,
        error: `Row ${rowNum} (amountINR): must be greater than 0.`,
      };
    }

    entries.push({
      day: parsed.data.day,
      category: parsed.data.category,
      type: parsed.data.type,
      amountINR: parsed.data.amountINR,
      note: parsed.data.note,
    });
  }

  return { ok: true, entries };
}

export const loginPayloadSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(200),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
});

export const signupPayloadSchema = loginPayloadSchema.extend({
  fullName: z.string().trim().min(1, "Enter your name.").max(120),
});

export const onboardingPayloadSchema = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("student"),
    founderStage: z.enum(["have_startup", "building_idea", "exploring"]),
    inviteCode: z
      .string()
      .trim()
      .toUpperCase()
      .refine((v) => v === "" || /^[A-Z0-9]{6}$/.test(v), {
        message: "Invite code must be 6 letters/digits.",
      })
      .optional(),
  }),
  z.object({
    role: z.literal("organizer"),
    collegeName: z
      .string()
      .trim()
      .min(2, "Enter your college or E-Cell name.")
      .max(120),
  }),
]);

export type OnboardingPayload = z.infer<typeof onboardingPayloadSchema>;

export const joinCohortSchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{6}$/, "Invite code must be 6 letters or digits."),
});

export const ALLOWED_PROOF_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "application/pdf",
] as const;

export const MAX_PROOF_BYTES = 3 * 1024 * 1024;

export function validateProofFileMeta(file: {
  type: string;
  size: number;
}): { ok: true } | { ok: false; error: string } {
  if (
    !ALLOWED_PROOF_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_PROOF_MIME_TYPES)[number]
    )
  ) {
    return {
      ok: false,
      error: "Only PNG, JPEG, or PDF files are allowed for milestone proofs.",
    };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { ok: false, error: "Selected file is empty." };
  }
  if (file.size > MAX_PROOF_BYTES) {
    return { ok: false, error: "Proof file must be 3 MB or smaller." };
  }
  return { ok: true };
}

export const buyerPersonaSchema: z.ZodType<BuyerPersonaId> = z.enum([
  "hostel_peer",
  "working_parent",
  "instagram_bargainer",
]);

export const negotiationOfferSchema: z.ZodType<NegotiationOffer> = z.object({
  offeredPriceINR: finiteNumber(1, 1_000_000),
  freeShipping: z.boolean(),
  allowCod: z.boolean(),
});

export const negotiationTurnSchema: z.ZodType<NegotiationTurn> = z.object({
  role: z.enum(["buyer", "founder"]),
  text: z.string().trim().min(1).max(300),
  offerSnapshot: negotiationOfferSchema.optional(),
  marginAfterOfferINR: finiteNumber(-1_000_000, 1_000_000).optional(),
});

export const negotiatePayloadSchema = z.object({
  input: ventureInputSchema,
  personaId: buyerPersonaSchema,
  offer: negotiationOfferSchema,
  message: z
    .string()
    .trim()
    .min(1, "Enter a pitch reply.")
    .max(300, "Message must be 300 characters or fewer."),
  history: z.array(negotiationTurnSchema).max(6),
});

export type NegotiatePayload = z.infer<typeof negotiatePayloadSchema>;
