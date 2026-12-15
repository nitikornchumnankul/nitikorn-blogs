import { randomBytes } from "crypto";
import { TIER_PRICE_CATALOG } from "@/lib/payments/pricing";

export type StripeCheckoutMode = "subscription" | "payment";
export type StripeCurrency = "usd" | "sgd";
export type StripePaymentMethod = "card" | "paynow";

export interface CreateStripeCheckoutInput {
  mode: StripeCheckoutMode;
  tierId: string;
  currency: StripeCurrency;
  paymentMethod: StripePaymentMethod;
  successUrl: string;
  cancelUrl: string;
  amountUsd?: number;
  customerEmail?: string;
}

export interface StripeCheckoutResult {
  mode: "live" | "demo";
  sessionId: string;
  checkoutUrl: string;
  currency: StripeCurrency;
  paymentMethod: StripePaymentMethod;
  note?: string;
}

const USD_TO_SGD_RATE = 1.34;

function resolveCheckoutAmountAndTitle(
  tierId: string,
  currency: StripeCurrency,
  amountUsd?: number
): { unitAmount: number; productName: string; interval?: "month" | "year" } {
  const catalogEntry = TIER_PRICE_CATALOG[tierId];
  if (catalogEntry) {
    return {
      unitAmount:
        currency === "sgd" ? catalogEntry.sgdCents : catalogEntry.usdCents,
      productName: `Nitikorn Research Lab — ${catalogEntry.name}`,
      interval: catalogEntry.interval,
    };
  }

  const grantMatch = tierId.match(/^grant-(\d+)$/);
  const resolvedUsd =
    amountUsd && amountUsd > 0
      ? amountUsd
      : grantMatch
        ? Number(grantMatch[1])
        : 29;

  const unitAmount =
    currency === "sgd"
      ? Math.round(resolvedUsd * USD_TO_SGD_RATE * 100)
      : Math.round(resolvedUsd * 100);

  return {
    unitAmount,
    productName: `Nitikorn Research Lab — Research Grant ($${resolvedUsd} USD)`,
  };
}

/**
 * Creates a Stripe Checkout Session via the Stripe REST API when STRIPE_SECRET_KEY is configured,
 * or returns a safe local Demo Mode session when running without Stripe credentials.
 */
export async function createStripeCheckoutSession({
  mode,
  tierId,
  currency,
  paymentMethod,
  successUrl,
  cancelUrl,
  amountUsd,
  customerEmail,
}: CreateStripeCheckoutInput): Promise<StripeCheckoutResult> {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    const separator = successUrl.includes("?") ? "&" : "?";
    return {
      mode: "demo",
      sessionId: `cs_demo_${randomBytes(8).toString("hex")}`,
      checkoutUrl: `${successUrl}${separator}demo_checkout=success&tier=${encodeURIComponent(tierId)}`,
      currency,
      paymentMethod,
      note: "Running in local Stripe Demo Mode. Add STRIPE_SECRET_KEY in .env.local for live USD/SGD PayNow & Apple Pay.",
    };
  }

  const { unitAmount, productName, interval } = resolveCheckoutAmountAndTitle(
    tierId,
    currency,
    amountUsd
  );

  // Stripe PayNow only supports SGD single-payment mode (not recurring subscription mode)
  const usePayNow = currency === "sgd" && paymentMethod === "paynow";
  const effectiveStripeMode: StripeCheckoutMode =
    usePayNow || !interval ? "payment" : mode;

  const params = new URLSearchParams();
  params.set("mode", effectiveStripeMode);
  params.set("success_url", successUrl);
  params.set("cancel_url", cancelUrl);
  params.set("payment_method_types[0]", usePayNow ? "paynow" : "card");
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", currency);
  params.set("line_items[0][price_data][unit_amount]", String(unitAmount));
  params.set("line_items[0][price_data][product_data][name]", productName);
  params.set("metadata[tierId]", tierId);
  params.set("metadata[paymentMethod]", paymentMethod);

  if (effectiveStripeMode === "subscription" && interval) {
    params.set(
      "line_items[0][price_data][recurring][interval]",
      interval
    );
  }

  if (customerEmail) {
    params.set("customer_email", customerEmail);
  }

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  const payload = (await res.json()) as {
    id?: string;
    url?: string;
    error?: { message?: string };
  };

  if (!res.ok || !payload.id || !payload.url) {
    throw new Error(
      payload.error?.message ||
        `Stripe Checkout API error (${res.status})`
    );
  }

  return {
    mode: "live",
    sessionId: payload.id,
    checkoutUrl: payload.url,
    currency,
    paymentMethod,
  };
}
