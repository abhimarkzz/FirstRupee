import { z } from "zod";
import type {
  MentorFix,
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
