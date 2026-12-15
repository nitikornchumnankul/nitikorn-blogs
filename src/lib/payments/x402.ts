import { createHash, randomBytes, timingSafeEqual } from "crypto";
import type { X402Challenge, X402PaymentProof } from "@/types/research";
import { USDC_GRANT_ADDRESS } from "@/lib/payments/pricing";

const CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const SETTLED_RETENTION_MS = 30 * 60 * 1000; // Retain settled nonces 30m for 409 replay detection

export interface X402NonceRecord {
  resource: string;
  contentHash: string;
  priceUsd: string;
  expiresAt: number;
  used: boolean;
  settling?: boolean;
  settledAt?: string;
  receiptId?: string;
}

declare global {
  // eslint-disable-next-line no-var
  var __nitikornX402Nonces: Map<string, X402NonceRecord> | undefined;
}

function getNonceRegistry(): Map<string, X402NonceRecord> {
  if (!globalThis.__nitikornX402Nonces) {
    globalThis.__nitikornX402Nonces = new Map<string, X402NonceRecord>();
  }
  return globalThis.__nitikornX402Nonces;
}

/**
 * Lazily evicts expired unused nonces and old settled nonces past the replay-detection window.
 */
function pruneExpiredNonces(registry: Map<string, X402NonceRecord>, now: number): void {
  if (registry.size < 256) return;
  for (const [nonce, record] of registry.entries()) {
    const retentionCutoff = record.used
      ? record.expiresAt + SETTLED_RETENTION_MS
      : record.expiresAt;
    if (now > retentionCutoff && !record.settling) {
      registry.delete(nonce);
    }
  }
}

export function isX402DemoMode(): boolean {
  return process.env.X402_DEMO_MODE !== "false";
}

/**
 * Computes a deterministic SHA-256 content binding digest for x402 resource integrity.
 */
export function computeContentHash(content: string): string {
  const hex = createHash("sha256").update(content, "utf8").digest("hex");
  return `sha256:${hex}`;
}

export interface CreateX402ChallengeInput {
  resource: string;
  priceUsd: string;
  description: string;
  contentHash: string;
}

/**
 * Issues a single-use HTTP 402 / x402 challenge bound to exact resource URI and contentHash.
 */
export function createX402Challenge({
  resource,
  priceUsd,
  description,
  contentHash,
}: CreateX402ChallengeInput): X402Challenge {
  const now = Date.now();
  const registry = getNonceRegistry();
  pruneExpiredNonces(registry, now);

  const nonce = randomBytes(16).toString("hex");
  const expiresAtMs = now + CHALLENGE_TTL_MS;
  const parsedUsd = Number(priceUsd);
  const atomicUsdc = Number.isFinite(parsedUsd) && parsedUsd >= 0
    ? BigInt(Math.round(parsedUsd * 1_000_000)).toString()
    : "0";

  registry.set(nonce, {
    resource,
    contentHash,
    priceUsd,
    expiresAt: expiresAtMs,
    used: false,
  });

  const demoMode = isX402DemoMode();

  return {
    x402Version: 1,
    scheme: "exact",
    network:
      process.env.X402_NETWORK || (demoMode ? "base-sepolia" : "base"),
    asset: "USDC",
    payTo: USDC_GRANT_ADDRESS,
    maxAmountRequired: atomicUsdc,
    priceUsd,
    resource,
    contentHash,
    nonce,
    expiresAt: new Date(expiresAtMs).toISOString(),
    description,
    facilitatorUrl:
      process.env.X402_FACILITATOR_URL || "https://x402.org/facilitator",
    demoMode,
  };
}

export interface VerifyX402Input {
  headerValue: string;
  expectedResource: string;
  expectedContentHash: string;
  expectedAmountUsd: string | number;
}

export interface X402Receipt {
  ok: true;
  receiptId: string;
  payer: string;
  settledAt: string;
  mode: "demo" | "live";
  amountUsdc: string;
  resource: string;
  contentHash: string;
  nonce: string;
}

export interface X402VerificationFailure {
  ok: false;
  status: 402 | 403 | 409 | 500;
  code?: string;
  error: string;
}

export type VerifyX402Result = X402Receipt | X402VerificationFailure;

function decodePaymentHeader(rawHeader: string): X402PaymentProof | null {
  const trimmed = rawHeader.trim();
  if (!trimmed) return null;

  let jsonText = trimmed;
  if (!trimmed.startsWith("{")) {
    try {
      jsonText = Buffer.from(trimmed, "base64").toString("utf8");
    } catch {
      return null;
    }
  }

  try {
    const parsed = JSON.parse(jsonText) as Partial<X402PaymentProof>;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.nonce !== "string" ||
      typeof parsed.resource !== "string" ||
      typeof parsed.contentHash !== "string" ||
      typeof parsed.payer !== "string" ||
      typeof parsed.amountUsdc !== "string" ||
      typeof parsed.signature !== "string" ||
      (parsed.mode !== "demo" && parsed.mode !== "live")
    ) {
      return null;
    }
    return parsed as X402PaymentProof;
  } catch {
    return null;
  }
}

async function verifyWithLiveFacilitator(
  proof: X402PaymentProof,
  record: X402NonceRecord
): Promise<{ valid: boolean; error?: string }> {
  const facilitatorUrl = process.env.X402_FACILITATOR_URL;
  if (!facilitatorUrl) {
    return {
      valid: false,
      error: "Live x402 verification requires X402_FACILITATOR_URL",
    };
  }

  const normalizedBase = facilitatorUrl.replace(/\/+$/, "");
  const payload = {
    x402Version: proof.x402Version || 1,
    paymentPayload: proof,
    paymentRequirements: {
      scheme: "exact",
      network: process.env.X402_NETWORK || "base",
      asset: "USDC",
      payTo: USDC_GRANT_ADDRESS,
      maxAmountRequired: BigInt(
        Math.round(Number(record.priceUsd) * 1_000_000)
      ).toString(),
      resource: record.resource,
    },
  };

  try {
    const verifyRes = await fetch(`${normalizedBase}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!verifyRes.ok) {
      return {
        valid: false,
        error: `Facilitator rejected payment proof (${verifyRes.status})`,
      };
    }

    const verifyData = (await verifyRes.json()) as {
      isValid?: boolean;
      valid?: boolean;
      invalidReason?: string;
    };
    if (!verifyData.isValid && !verifyData.valid) {
      return {
        valid: false,
        error: verifyData.invalidReason || "Facilitator verification failed",
      };
    }

    const settleRes = await fetch(`${normalizedBase}/settle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!settleRes.ok) {
      return {
        valid: false,
        error: `Facilitator settlement failed (${settleRes.status})`,
      };
    }

    return { valid: true };
  } catch (err) {
    return {
      valid: false,
      error:
        err instanceof Error
          ? `Facilitator request error: ${err.message}`
          : "Facilitator request error",
    };
  }
}

/**
 * Verifies an X-PAYMENT header against single-use nonce, resource URI, contentHash,
 * and amount invariants before atomically consuming the nonce.
 */
export async function verifyAndConsumeX402Payment({
  headerValue,
  expectedResource,
  expectedContentHash,
  expectedAmountUsd,
}: VerifyX402Input): Promise<VerifyX402Result> {
  const proof = decodePaymentHeader(headerValue);
  if (!proof) {
    return {
      ok: false,
      status: 402,
      code: "MALFORMED_PAYMENT",
      error: "Malformed X-PAYMENT proof header",
    };
  }

  const registry = getNonceRegistry();
  const record = registry.get(proof.nonce);

  if (!record) {
    return {
      ok: false,
      status: 402,
      error: "Invalid or expired payment nonce",
    };
  }

  // Anti-Replay Invariant: reject previously settled or in-flight duplicate nonces with 409 Conflict
  if (record.used === true || record.settling === true) {
    return {
      ok: false,
      status: 409,
      code: "REPLAY_BLOCKED",
      error: "Nonce already settled (replay/duplicate settlement blocked)",
    };
  }

  if (Date.now() > record.expiresAt) {
    registry.delete(proof.nonce);
    return {
      ok: false,
      status: 402,
      error: "Invalid or expired payment nonce",
    };
  }

  // Cross-Resource Substitution Invariant: bind both proof and stored challenge to exact URI & SHA-256
  if (
    proof.resource !== expectedResource ||
    proof.contentHash !== expectedContentHash ||
    record.resource !== expectedResource ||
    record.contentHash !== expectedContentHash
  ) {
    return {
      ok: false,
      status: 403,
      code: "RESOURCE_MISMATCH",
      error: "Payment proof bound to different resource or contentHash",
    };
  }

  const paidAmount = Number(proof.amountUsdc);
  const requiredAmount = Math.max(
    Number(expectedAmountUsd),
    Number(record.priceUsd)
  );
  if (!Number.isFinite(paidAmount) || paidAmount < requiredAmount) {
    return {
      ok: false,
      status: 402,
      code: "INSUFFICIENT_AMOUNT",
      error: `Payment amount (${proof.amountUsdc}) is below required ${requiredAmount} USDC`,
    };
  }

  const demoMode = isX402DemoMode();

  if (demoMode) {
    const hasValidDemoProof =
      proof.mode === "demo" ||
      (typeof proof.signature === "string" && proof.signature.trim().length > 0);

    if (!hasValidDemoProof) {
      return {
        ok: false,
        status: 402,
        error: "Invalid x402 demo signature",
      };
    }

    // Atomic single-use settlement in demo mode (no awaits between check and mark)
    const settledAt = new Date().toISOString();
    const receiptId = `rcpt_x402_${randomBytes(8).toString("hex")}`;
    record.used = true;
    record.settledAt = settledAt;
    record.receiptId = receiptId;

    return {
      ok: true,
      receiptId,
      payer: proof.payer,
      settledAt,
      mode: proof.mode,
      amountUsdc: proof.amountUsdc,
      resource: expectedResource,
      contentHash: expectedContentHash,
      nonce: proof.nonce,
    };
  }

  // Live facilitator verification branch (X402_DEMO_MODE === "false")
  if (proof.mode === "demo") {
    return {
      ok: false,
      status: 403,
      code: "DEMO_PROOF_REJECTED",
      error: "Demo payment proofs are disabled in live x402 mode",
    };
  }

  if (!process.env.X402_FACILITATOR_URL) {
    return {
      ok: false,
      status: 500,
      code: "FACILITATOR_UNCONFIGURED",
      error: "Live x402 verification requires X402_FACILITATOR_URL",
    };
  }

  // Lock nonce before async network call to prevent TOCTOU double-spend races
  record.settling = true;
  try {
    const liveResult = await verifyWithLiveFacilitator(proof, record);
    if (!liveResult.valid) {
      record.settling = false;
      return {
        ok: false,
        status: 402,
        code: "FACILITATOR_REJECTED",
        error: liveResult.error || "Live x402 settlement rejected",
      };
    }

    const settledAt = new Date().toISOString();
    const receiptId = `rcpt_x402_${randomBytes(8).toString("hex")}`;
    record.used = true;
    record.settling = false;
    record.settledAt = settledAt;
    record.receiptId = receiptId;

    return {
      ok: true,
      receiptId,
      payer: proof.payer,
      settledAt,
      mode: "live",
      amountUsdc: proof.amountUsdc,
      resource: expectedResource,
      contentHash: expectedContentHash,
      nonce: proof.nonce,
    };
  } catch (err) {
    record.settling = false;
    throw err;
  }
}

/**
 * Constant-time check for Authorization: Bearer <PRO_API_KEY>.
 */
export function isProApiKeyAuthorized(authHeader: string | null): boolean {
  const expectedKey = process.env.PRO_API_KEY;
  if (!expectedKey || !authHeader) return false;

  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return false;

  const provided = Buffer.from(match[1].trim(), "utf8");
  const expected = Buffer.from(expectedKey.trim(), "utf8");
  if (provided.length !== expected.length) return false;

  return timingSafeEqual(provided, expected);
}
