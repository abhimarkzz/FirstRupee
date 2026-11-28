import { describe, expect, it } from "vitest";
import { VENTURE_PRESETS } from "../src/data/benchmarks-2026";
import {
  buildOfflineNegotiationReply,
  checkNegotiateRateLimit,
  evaluateOfferImpact,
  getPersonaProfile,
  resetNegotiateRateLimit,
} from "../src/engine/negotiation";
import { negotiatePayloadSchema } from "../src/engine/validation";
import { POST as negotiatePost } from "../src/app/api/negotiate/route";

describe("FirstRupee Buyer Lab Negotiation & Guardrails", () => {
  const campusApparel = VENTURE_PRESETS.find(
    (p) => p.id === "campus_apparel_d2c"
  )!.input;

  it("1. Zod rejects >300-char messages and negative prices with 422 on /api/negotiate", async () => {
    const oversized = negotiatePayloadSchema.safeParse({
      input: campusApparel,
      personaId: "hostel_peer",
      offer: { offeredPriceINR: 999, freeShipping: false, allowCod: false },
      message: "x".repeat(301),
      history: [],
    });
    expect(oversized.success).toBe(false);

    const negPrice = negotiatePayloadSchema.safeParse({
      input: campusApparel,
      personaId: "instagram_bargainer",
      offer: { offeredPriceINR: -50, freeShipping: false, allowCod: true },
      message: "Can offer discount",
      history: [],
    });
    expect(negPrice.success).toBe(false);

    const req = new Request("http://localhost/api/negotiate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        input: campusApparel,
        personaId: "hostel_peer",
        offer: { offeredPriceINR: -10, freeShipping: false, allowCod: true },
        message: "m".repeat(301),
        history: [],
      }),
    });
    const res = await negotiatePost(req);
    expect(res.status).toBe(422);
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("2. Concession math guardrail flags negative margin when Campus Apparel is discounted to ₹750 with COD", () => {
    const impact = evaluateOfferImpact(campusApparel, {
      offeredPriceINR: 750,
      freeShipping: false,
      allowCod: true,
    });

    expect(impact.trueMarginPerUnitINR).toBeLessThan(0);
    expect(impact.marginProtected).toBe(false);
  });

  it("3. Offline fallback returns valid persona reply and 3rd-turn scorecard cleanly without API key", async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    resetNegotiateRateLimit();

    try {
      const persona = getPersonaProfile("working_parent");
      const offer = {
        offeredPriceINR: 999,
        freeShipping: false,
        allowCod: false,
      };
      const impact = evaluateOfferImpact(campusApparel, offer);
      const turn3 = buildOfflineNegotiationReply(
        campusApparel,
        persona,
        offer,
        impact,
        "We share real cotton quality photos and instant replacement guarantee via UPI.",
        3
      );

      expect(turn3.mode).toBe("offline_verified");
      expect(turn3.buyerReply.length).toBeGreaterThan(15);
      expect(turn3.scorecard).not.toBeNull();
      expect(turn3.scorecard!.completed).toBe(true);
      expect(turn3.scorecard!.marginProtected).toBe(true);
      expect(turn3.scorecard!.finalTrueMarginINR).toBeGreaterThan(0);

      const req = new Request("http://localhost/api/negotiate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "198.51.100.77",
        },
        body: JSON.stringify({
          input: campusApparel,
          personaId: "instagram_bargainer",
          offer: { offeredPriceINR: 750, freeShipping: true, allowCod: true },
          message: "Fine, ₹750 with free shipping and COD!",
          history: [
            { role: "buyer", text: "Can you do ₹150 off?" },
            { role: "founder", text: "Turn 1 pitch" },
            { role: "buyer", text: "Still too high" },
            { role: "founder", text: "Turn 2 pitch" },
            { role: "buyer", text: "Throw in COD?" },
          ],
        }),
      });

      const res = await negotiatePost(req);
      expect(res.status).toBe(200);
      expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
      const json = await res.json();
      expect(json.mode).toBe("offline_verified");
      expect(json.marginProtected).toBe(false);
      expect(json.scorecard).not.toBeNull();
      expect(json.scorecard.marginProtected).toBe(false);

      // Rate limiter enforces 20 req/min cap
      const ip = "203.0.113.88";
      for (let i = 0; i < 20; i++) {
        expect(checkNegotiateRateLimit(ip, 2_000_000 + i)).toBe(true);
      }
      expect(checkNegotiateRateLimit(ip, 2_000_021)).toBe(false);
    } finally {
      if (prevKey !== undefined) {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });
});
