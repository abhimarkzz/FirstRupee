import { NextResponse } from "next/server";
import { runSimulation } from "../../../engine/simulator";
import {
  simulatePayloadSchema,
  ventureInputSchema,
} from "../../../engine/validation";

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
} as const;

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

  const parsed = simulatePayloadSchema.safeParse(body);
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

  const directInput = ventureInputSchema.safeParse(parsed.data);
  if (directInput.success) {
    const result = runSimulation(directInput.data);
    return NextResponse.json(result, { status: 200, headers: SECURITY_HEADERS });
  }

  const wrapped = parsed.data as {
    input: ReturnType<typeof ventureInputSchema.parse>;
    completedMilestones?: number;
  };
  const result = runSimulation(
    wrapped.input,
    wrapped.completedMilestones ?? 0
  );
  return NextResponse.json(result, { status: 200, headers: SECURITY_HEADERS });
}
