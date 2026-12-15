import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getAnalyticsSummary, recordAnalyticsEvent } from "@/lib/analytics/store";
import { createStripeCheckoutSession } from "@/lib/payments/stripe";

function resetAnalyticsStore() {
  delete (globalThis as Record<string, unknown>).__nitikornAnalyticsStore;
}

describe("Analytics telemetry store", () => {
  beforeEach(() => {
    resetAnalyticsStore();
  });

  afterEach(() => {
    resetAnalyticsStore();
  });

  it("tracks x402_settled, x402_replay_blocked, and accumulates simulatedAiRevenueUsdc accurately", () => {
    const baseline = getAnalyticsSummary();
    expect(baseline.totalEvents).toBe(6);
    expect(baseline.x402Settled).toBe(1);
    expect(baseline.x402ReplayBlocked).toBe(1);
    expect(baseline.simulatedAiRevenueUsdc).toBe(0.15);

    const settledEvt1 = recordAnalyticsEvent({
      type: "x402_settled",
      path: "/api/v1/monographs/http-402-agentic-knowledge-markets",
      label: "Agent settled Monograph 13",
      valueUsd: 0.1,
    });
    const settledEvt2 = recordAnalyticsEvent({
      type: "x402_settled",
      path: "/api/v1/monographs/executable-monographs-paper2agent-openalex",
      label: "Agent settled Monograph 12",
      valueUsd: 0.12,
    });
    const replayEvt = recordAnalyticsEvent({
      type: "x402_replay_blocked",
      path: "/api/v1/monographs/silicon-economics-disaggregated-inference",
      label: "Duplicate nonce blocked (409)",
    });

    expect(settledEvt1.id).toMatch(/^evt-/);
    expect(Number.isNaN(Date.parse(settledEvt1.timestamp))).toBe(false);

    const summary = getAnalyticsSummary();
    expect(summary.totalEvents).toBe(9);
    expect(summary.x402Settled).toBe(3);
    expect(summary.x402ReplayBlocked).toBe(2);
    // 0.15 (seed) + 0.10 + 0.12 = 0.37
    expect(summary.simulatedAiRevenueUsdc).toBe(0.37);
    expect(summary.recentEvents[0].id).toBe(replayEvt.id);
    expect(summary.recentEvents[1].id).toBe(settledEvt2.id);
  });
});

describe("Stripe checkout session (Demo Mode)", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.STRIPE_SECRET_KEY;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("returns a valid Demo Mode session for USD card checkout when STRIPE_SECRET_KEY is unset", async () => {
    const result = await createStripeCheckoutSession({
      mode: "subscription",
      tierId: "pro-monthly",
      currency: "usd",
      paymentMethod: "card",
      successUrl: "http://localhost:3000/pricing?checkout=success",
      cancelUrl: "http://localhost:3000/pricing?checkout=cancel",
    });

    expect(result.mode).toBe("demo");
    expect(result.sessionId).toMatch(/^cs_demo_[a-f0-9]{16}$/);
    expect(result.currency).toBe("usd");
    expect(result.paymentMethod).toBe("card");
    expect(result.checkoutUrl).toBe(
      "http://localhost:3000/pricing?checkout=success&demo_checkout=success&tier=pro-monthly"
    );
    expect(result.note).toContain("Demo Mode");
  });

  it("returns a valid Demo Mode session for SGD paynow checkout when STRIPE_SECRET_KEY is unset", async () => {
    const result = await createStripeCheckoutSession({
      mode: "payment",
      tierId: "grant-100",
      currency: "sgd",
      paymentMethod: "paynow",
      successUrl: "http://localhost:3000/pricing",
      cancelUrl: "http://localhost:3000/pricing",
      amountUsd: 100,
    });

    expect(result.mode).toBe("demo");
    expect(result.sessionId).toMatch(/^cs_demo_[a-f0-9]{16}$/);
    expect(result.currency).toBe("sgd");
    expect(result.paymentMethod).toBe("paynow");
    expect(result.checkoutUrl).toBe(
      "http://localhost:3000/pricing?demo_checkout=success&tier=grant-100"
    );
    expect(result.note).toContain("Demo Mode");
  });
});
