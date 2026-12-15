import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { recordAnalyticsEvent } from "@/lib/analytics/store";
import { TIER_PRICE_CATALOG } from "@/lib/payments/pricing";
import { createStripeCheckoutSession } from "@/lib/payments/stripe";

const checkoutSchema = z.object({
  mode: z.enum(["subscription", "payment"]).default("subscription"),
  tierId: z.string().trim().min(1),
  currency: z.enum(["usd", "sgd"]).default("usd"),
  paymentMethod: z.enum(["card", "paynow"]).default("card"),
  amountUsd: z.number().positive().max(100000).optional(),
  customerEmail: z.string().trim().email().optional(),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
});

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

  const parsed = checkoutSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const {
    mode,
    tierId,
    currency,
    paymentMethod,
    amountUsd,
    customerEmail,
    successUrl,
    cancelUrl,
  } = parsed.data;

  const origin = req.nextUrl.origin;
  const resolvedSuccessUrl =
    successUrl || `${origin}/membership?checkout=success`;
  const resolvedCancelUrl =
    cancelUrl || `${origin}/membership?checkout=cancelled`;

  try {
    const session = await createStripeCheckoutSession({
      mode,
      tierId,
      currency,
      paymentMethod,
      successUrl: resolvedSuccessUrl,
      cancelUrl: resolvedCancelUrl,
      amountUsd,
      customerEmail,
    });

    const catalogItem = TIER_PRICE_CATALOG[tierId];
    const estimatedValueUsd =
      amountUsd ?? (catalogItem ? catalogItem.usdCents / 100 : undefined);

    try {
      await Promise.resolve(
        recordAnalyticsEvent({
          type: "patron_intent",
          path: "/api/checkout",
          label: `${tierId}:${currency}:${paymentMethod}`,
          valueUsd: estimatedValueUsd,
        })
      );
    } catch {
      // Non-blocking analytics
    }

    return NextResponse.json(session, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to initialize checkout session",
      },
      { status: 502 }
    );
  }
}
