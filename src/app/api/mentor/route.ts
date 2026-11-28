import { NextResponse } from "next/server";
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
  const advice = await generateMentorAdvice(
    parsed.data.input,
    parsed.data.simulation,
    parsed.data.question,
    clientIp
  );

  return NextResponse.json(advice, { status: 200, headers: SECURITY_HEADERS });
}
