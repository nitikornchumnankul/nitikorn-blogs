import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { recordAnalyticsEvent } from "@/lib/analytics/store";
import {
  PATRON_TIERS,
  TIER_PRICE_CATALOG,
  USDC_GRANT_ADDRESS,
} from "@/lib/payments/pricing";

const invoiceSchema = z.object({
  organization: z.string().trim().min(2).max(160),
  contactEmail: z.string().trim().email(),
  tier: z.string().trim().min(1).max(80),
  currency: z.enum(["USD", "SGD"]),
  notes: z.string().trim().max(1000).optional(),
});

function generateInvoiceReference(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `INV-NL-${y}${m}${d}-${suffix}`;
}

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  const parsed = invoiceSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { organization, contactEmail, tier, currency, notes } = parsed.data;
  const normalizedTierKey = tier.toLowerCase();
  const matchedPatron = PATRON_TIERS.find(
    (p) =>
      p.id === normalizedTierKey ||
      p.name.toLowerCase() === normalizedTierKey
  );
  const priceSpec =
    TIER_PRICE_CATALOG[matchedPatron?.id ?? normalizedTierKey];

  const amountMajor = priceSpec
    ? (currency === "SGD" ? priceSpec.sgdCents : priceSpec.usdCents) / 100
    : currency === "SGD"
      ? 6700
      : 5000;

  const invoiceId = generateInvoiceReference();
  const issuedAt = new Date();
  const dueAt = new Date(issuedAt.getTime() + 30 * 24 * 60 * 60 * 1000);

  try {
    await Promise.resolve(
      recordAnalyticsEvent({
        type: "patron_intent",
        path: "/api/patronage/invoice",
        label: `${tier}:${currency}:${organization}`,
        valueUsd: priceSpec ? priceSpec.usdCents / 100 : 5000,
      })
    );
  } catch {
    // Non-blocking analytics
  }

  const wireInstructions =
    currency === "SGD"
      ? {
          rail: "FAST / MEPS+ / Corporate PayNow (SGD)",
          beneficiary: "Nitikorn Research Lab Pte. Ltd. (Pro-Forma Desk)",
          bankName: "DBS Bank Ltd, Singapore",
          swiftBic: "DBSSSGSG",
          accountReference: "SGD-PROFORMA-8801-DEMO",
          payNowUen: "202600001N (Demo UEN — confirm on final invoice)",
          paymentTerms: "Net 30",
          usdcAlternativeAddress: USDC_GRANT_ADDRESS,
        }
      : {
          rail: "SWIFT / Fedwire / ACH (USD)",
          beneficiary: "Nitikorn Research Lab",
          bankName: "Mercury / Evolve Bank & Trust (Correspondent Demo)",
          swiftBic: "EVOLUS33",
          routingNumber: "084106768",
          accountReference: "USD-PROFORMA-4402-DEMO",
          paymentTerms: "Net 30",
          usdcAlternativeAddress: USDC_GRANT_ADDRESS,
        };

  return NextResponse.json(
    {
      invoiceId,
      status: "pro_forma_issued",
      issuedAt: issuedAt.toISOString(),
      dueAt: dueAt.toISOString(),
      organization,
      contactEmail,
      tier: matchedPatron?.name ?? tier,
      tierId: matchedPatron?.id ?? normalizedTierKey,
      currency,
      amount: amountMajor,
      formattedAmount: `${currency} ${amountMajor.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      notes: notes || null,
      wireInstructions,
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
