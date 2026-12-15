import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { USDC_GRANT_ADDRESS } from "@/lib/payments/pricing";
import {
  computeContentHash,
  createX402Challenge,
  isProApiKeyAuthorized,
  verifyAndConsumeX402Payment,
} from "@/lib/payments/x402";
import type { X402PaymentProof } from "@/types/research";

function encodeBase64Proof(proof: X402PaymentProof): string {
  return Buffer.from(JSON.stringify(proof), "utf8").toString("base64");
}

function resetX402Globals() {
  delete (globalThis as Record<string, unknown>).__nitikornX402Nonces;
}

describe("x402 payment protocol & verification", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetX402Globals();
    process.env = { ...originalEnv };
    delete process.env.X402_DEMO_MODE;
    delete process.env.X402_NETWORK;
    delete process.env.X402_FACILITATOR_URL;
    delete process.env.PRO_API_KEY;
  });

  afterEach(() => {
    vi.useRealTimers();
    process.env = { ...originalEnv };
    resetX402Globals();
  });

  describe("computeContentHash", () => {
    it("produces a deterministic sha256:<hex> digest matching UTF-8 SHA-256", () => {
      const payload = "# MONOGRAPH 14\nDisaggregated inference economics.";
      const expectedHex = createHash("sha256").update(payload, "utf8").digest("hex");

      const first = computeContentHash(payload);
      const second = computeContentHash(payload);
      const different = computeContentHash(`${payload}\n`);

      expect(first).toBe(`sha256:${expectedHex}`);
      expect(first).toMatch(/^sha256:[a-f0-9]{64}$/);
      expect(second).toBe(first);
      expect(different).not.toBe(first);
    });
  });

  describe("createX402Challenge", () => {
    it("generates a valid x402 v1 challenge with eip155:8453, USDC, 32-char hex nonce, and 5-min expiry", () => {
      vi.useFakeTimers();
      const fixedNow = new Date("2026-12-15T08:00:00.000Z");
      vi.setSystemTime(fixedNow);
      process.env.X402_NETWORK = "eip155:8453";

      const resource = "/api/v1/monographs/silicon-economics-disaggregated-inference";
      const contentHash = computeContentHash("monograph-14-content");
      const challenge = createX402Challenge({
        resource,
        priceUsd: "0.15",
        description: "Unlock Monograph 14",
        contentHash,
      });

      expect(challenge.x402Version).toBe(1);
      expect(challenge.scheme).toBe("exact");
      expect(challenge.network).toBe("eip155:8453");
      expect(challenge.asset).toBe("USDC");
      expect(challenge.payTo).toBe(USDC_GRANT_ADDRESS);
      expect(challenge.maxAmountRequired).toBe("150000");
      expect(challenge.priceUsd).toBe("0.15");
      expect(challenge.resource).toBe(resource);
      expect(challenge.contentHash).toBe(contentHash);
      expect(challenge.nonce).toMatch(/^[a-f0-9]{32}$/);
      expect(challenge.expiresAt).toBe("2026-12-15T08:05:00.000Z");
      expect(Date.parse(challenge.expiresAt) - fixedNow.getTime()).toBe(5 * 60 * 1000);
      expect(challenge.demoMode).toBe(true);
    });

    it("falls back to base-sepolia in demo mode when X402_NETWORK is unset", () => {
      const challenge = createX402Challenge({
        resource: "/api/v1/datasets/inference-cluster-tco-2026",
        priceUsd: "0.08",
        description: "Dataset access",
        contentHash: computeContentHash("dataset"),
      });

      expect(challenge.network).toBe("base-sepolia");
      expect(challenge.maxAmountRequired).toBe("80000");
    });
  });

  describe("verifyAndConsumeX402Payment", () => {
    const resource = "/api/v1/monographs/silicon-economics-disaggregated-inference";
    const contentHash = computeContentHash("monograph-14-markdown");
    const priceUsd = "0.15";

    function issueValidChallenge() {
      process.env.X402_NETWORK = "eip155:8453";
      return createX402Challenge({
        resource,
        priceUsd,
        description: "Monograph 14 x402 access",
        contentHash,
      });
    }

    function buildProof(
      nonce: string,
      overrides: Partial<X402PaymentProof> = {}
    ): X402PaymentProof {
      return {
        x402Version: 1,
        scheme: "exact",
        network: "eip155:8453",
        nonce,
        resource,
        contentHash,
        payer: "0x1111111111111111111111111111111111111111",
        amountUsdc: priceUsd,
        signature: "0xdemo_eip3009_signature",
        mode: "demo",
        ...overrides,
      };
    }

    it("settles a valid base64 demo proof and returns a rcpt_x402_ receipt", async () => {
      const challenge = issueValidChallenge();
      const headerValue = encodeBase64Proof(buildProof(challenge.nonce));

      const result = await verifyAndConsumeX402Payment({
        headerValue,
        expectedResource: resource,
        expectedContentHash: contentHash,
        expectedAmountUsd: priceUsd,
      });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.receiptId).toMatch(/^rcpt_x402_[a-f0-9]{16}$/);
        expect(result.payer).toBe("0x1111111111111111111111111111111111111111");
        expect(result.mode).toBe("demo");
        expect(result.amountUsdc).toBe(priceUsd);
        expect(result.resource).toBe(resource);
        expect(result.contentHash).toBe(contentHash);
        expect(result.nonce).toBe(challenge.nonce);
        expect(Number.isNaN(Date.parse(result.settledAt))).toBe(false);
      }
    });

    it("blocks re-submission of an already settled nonce with 409 REPLAY_BLOCKED", async () => {
      const challenge = issueValidChallenge();
      const headerValue = encodeBase64Proof(buildProof(challenge.nonce));

      const first = await verifyAndConsumeX402Payment({
        headerValue,
        expectedResource: resource,
        expectedContentHash: contentHash,
        expectedAmountUsd: priceUsd,
      });
      expect(first.ok).toBe(true);

      const replay = await verifyAndConsumeX402Payment({
        headerValue,
        expectedResource: resource,
        expectedContentHash: contentHash,
        expectedAmountUsd: priceUsd,
      });

      expect(replay).toEqual(
        expect.objectContaining({
          ok: false,
          status: 409,
          code: "REPLAY_BLOCKED",
        })
      );
    });

    it("rejects tampered expectedResource with 403 RESOURCE_MISMATCH", async () => {
      const challenge = issueValidChallenge();
      const headerValue = encodeBase64Proof(buildProof(challenge.nonce));

      const result = await verifyAndConsumeX402Payment({
        headerValue,
        expectedResource: "/api/v1/monographs/executable-monographs-paper2agent-openalex",
        expectedContentHash: contentHash,
        expectedAmountUsd: priceUsd,
      });

      expect(result).toEqual(
        expect.objectContaining({
          ok: false,
          status: 403,
          code: "RESOURCE_MISMATCH",
        })
      );
    });

    it("rejects tampered expectedContentHash with 403 RESOURCE_MISMATCH", async () => {
      const challenge = issueValidChallenge();
      const headerValue = encodeBase64Proof(buildProof(challenge.nonce));

      const result = await verifyAndConsumeX402Payment({
        headerValue,
        expectedResource: resource,
        expectedContentHash: computeContentHash("tampered-content"),
        expectedAmountUsd: priceUsd,
      });

      expect(result).toEqual(
        expect.objectContaining({
          ok: false,
          status: 403,
          code: "RESOURCE_MISMATCH",
        })
      );
    });

    it("rejects underpayment (amountUsdc < expectedAmountUsd) with 402", async () => {
      const challenge = issueValidChallenge();
      const headerValue = encodeBase64Proof(
        buildProof(challenge.nonce, { amountUsdc: "0.05" })
      );

      const result = await verifyAndConsumeX402Payment({
        headerValue,
        expectedResource: resource,
        expectedContentHash: contentHash,
        expectedAmountUsd: priceUsd,
      });

      expect(result).toEqual(
        expect.objectContaining({
          ok: false,
          status: 402,
          code: "INSUFFICIENT_AMOUNT",
        })
      );
    });

    it("rejects invalid base64 header with 402", async () => {
      const result = await verifyAndConsumeX402Payment({
        headerValue: "!!!not-valid-base64-or-json!!!",
        expectedResource: resource,
        expectedContentHash: contentHash,
        expectedAmountUsd: priceUsd,
      });

      expect(result).toEqual(
        expect.objectContaining({
          ok: false,
          status: 402,
          code: "MALFORMED_PAYMENT",
        })
      );
    });

    it("rejects unknown nonce with 402", async () => {
      const headerValue = encodeBase64Proof(
        buildProof("deadbeefdeadbeefdeadbeefdeadbeef")
      );

      const result = await verifyAndConsumeX402Payment({
        headerValue,
        expectedResource: resource,
        expectedContentHash: contentHash,
        expectedAmountUsd: priceUsd,
      });

      expect(result).toEqual(
        expect.objectContaining({
          ok: false,
          status: 402,
        })
      );
    });

    it("rejects expired nonce with 402", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-15T08:00:00.000Z"));
      const challenge = issueValidChallenge();
      const headerValue = encodeBase64Proof(buildProof(challenge.nonce));

      // Advance past the 5-minute TTL
      vi.setSystemTime(new Date("2026-12-15T08:05:01.000Z"));

      const result = await verifyAndConsumeX402Payment({
        headerValue,
        expectedResource: resource,
        expectedContentHash: contentHash,
        expectedAmountUsd: priceUsd,
      });

      expect(result).toEqual(
        expect.objectContaining({
          ok: false,
          status: 402,
        })
      );
    });
  });

  describe("isProApiKeyAuthorized", () => {
    it("returns false when PRO_API_KEY is unset", () => {
      delete process.env.PRO_API_KEY;
      expect(isProApiKeyAuthorized("Bearer any-key")).toBe(false);
      expect(isProApiKeyAuthorized(null)).toBe(false);
    });

    it("validates matching Bearer token in constant time when PRO_API_KEY is set", () => {
      process.env.PRO_API_KEY = "nitikorn-pro-secret-key";

      expect(isProApiKeyAuthorized("Bearer nitikorn-pro-secret-key")).toBe(true);
      expect(isProApiKeyAuthorized("bearer nitikorn-pro-secret-key")).toBe(true);
      expect(isProApiKeyAuthorized("Bearer wrong-secret-key-val")).toBe(false);
      expect(isProApiKeyAuthorized("Bearer short")).toBe(false);
      expect(isProApiKeyAuthorized("Basic nitikorn-pro-secret-key")).toBe(false);
      expect(isProApiKeyAuthorized(null)).toBe(false);
    });
  });
});
