import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";

function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string,
  webhookSecret: string
): boolean {
  const parts = signatureHeader.split(",").reduce<Record<string, string[]>>(
    (acc, part) => {
      const [key, value] = part.split("=", 2);
      if (key && value) {
        const k = key.trim();
        acc[k] = acc[k] || [];
        acc[k].push(value.trim());
      }
      return acc;
    },
    {}
  );

  const timestamp = parts["t"]?.[0];
  const signatures = parts["v1"] || [];
  if (!timestamp || signatures.length === 0) {
    return false;
  }

  const expectedHex = createHmac("sha256", webhookSecret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest("hex");
  const expectedBuf = Buffer.from(expectedHex, "utf8");

  return signatures.some((sig) => {
    const sigBuf = Buffer.from(sig, "utf8");
    if (sigBuf.length !== expectedBuf.length) return false;
    return timingSafeEqual(sigBuf, expectedBuf);
  });
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const signatureHeader = req.headers.get("stripe-signature");

  if (webhookSecret) {
    if (!signatureHeader) {
      return NextResponse.json(
        { error: "Missing stripe-signature header" },
        { status: 400 }
      );
    }

    const isValid = verifyStripeWebhookSignature(
      rawBody,
      signatureHeader,
      webhookSecret
    );
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid stripe-signature" },
        { status: 400 }
      );
    }
  }

  let eventType = "unknown";
  try {
    if (rawBody.trim()) {
      const parsed = JSON.parse(rawBody) as { type?: unknown };
      if (typeof parsed.type === "string") {
        eventType = parsed.type;
      }
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid webhook JSON payload" },
      { status: 400 }
    );
  }

  return NextResponse.json(
    {
      received: true,
      eventType,
      mode: webhookSecret ? "verified" : "demo",
    },
    { status: 200 }
  );
}
