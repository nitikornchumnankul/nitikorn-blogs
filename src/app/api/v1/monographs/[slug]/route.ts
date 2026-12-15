import { NextRequest, NextResponse } from "next/server";
import { getMonographBySlugServer } from "@/lib/content/monographs-loader";
import { recordAnalyticsEvent } from "@/lib/analytics/store";
import {
  computeContentHash,
  createX402Challenge,
  isProApiKeyAuthorized,
  verifyAndConsumeX402Payment,
} from "@/lib/payments/x402";
import type { AnalyticsEventType } from "@/types/research";

async function trackEvent(
  type: AnalyticsEventType,
  path: string,
  label?: string,
  valueUsd?: number
): Promise<void> {
  try {
    await Promise.resolve(
      recordAnalyticsEvent({ type, path, label, valueUsd })
    );
  } catch {
    // Analytics must not block payment settlement or monograph delivery
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const monograph = getMonographBySlugServer(slug);

  if (!monograph) {
    return NextResponse.json(
      { error: "Monograph not found", slug },
      { status: 404 }
    );
  }

  const resource = `/api/v1/monographs/${monograph.slug}`;
  const contentHash = computeContentHash(monograph.markdownFull);
  const acceptHeader = req.headers.get("accept") || "";
  const wantsMarkdown = acceptHeader.includes("text/markdown");

  // 1. Check PRO_API_KEY Bearer authorization
  if (isProApiKeyAuthorized(req.headers.get("authorization"))) {
    if (wantsMarkdown) {
      return new NextResponse(monograph.markdownFull, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "X-Content-Hash": contentHash,
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json(
      {
        slug: monograph.slug,
        title: monograph.title,
        contentHash,
        receipt: {
          mode: "pro_api_key",
          settledAt: new Date().toISOString(),
        },
        markdown: monograph.markdownFull,
        citations: monograph.citations,
      },
      {
        status: 200,
        headers: {
          "X-Content-Hash": contentHash,
          "Cache-Control": "no-store",
        },
      }
    );
  }

  // 2. Check X-PAYMENT header for x402 settlement
  const xPaymentHeader = req.headers.get("x-payment");

  if (!xPaymentHeader) {
    const challenge = createX402Challenge({
      resource,
      priceUsd: monograph.aiPriceUsdc,
      description: `AI / programmatic license for monograph ${monograph.monographNumber}: ${monograph.title}`,
      contentHash,
    });

    await trackEvent(
      "x402_challenge",
      resource,
      monograph.slug,
      Number(monograph.aiPriceUsdc)
    );

    return NextResponse.json(
      {
        error: "Payment Required",
        protocol: "x402",
        challenge,
      },
      {
        status: 402,
        headers: {
          "X-Payment-Required": JSON.stringify(challenge),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  // 3. Verify and atomically consume single-use x402 nonce
  const verification = await verifyAndConsumeX402Payment({
    headerValue: xPaymentHeader,
    expectedResource: resource,
    expectedContentHash: contentHash,
    expectedAmountUsd: monograph.aiPriceUsdc,
  });

  if (!verification.ok) {
    if (verification.status === 409) {
      await trackEvent("x402_replay_blocked", resource, monograph.slug);
    }
    return NextResponse.json(
      {
        error: verification.error,
        code: verification.code,
        protocol: "x402",
      },
      {
        status: verification.status,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  await trackEvent(
    "x402_settled",
    resource,
    monograph.slug,
    Number(monograph.aiPriceUsdc)
  );

  const receiptHeader = JSON.stringify(verification);

  if (wantsMarkdown) {
    return new NextResponse(monograph.markdownFull, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "X-Payment-Receipt": receiptHeader,
        "X-Content-Hash": contentHash,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json(
    {
      slug: monograph.slug,
      title: monograph.title,
      contentHash,
      receipt: verification,
      markdown: monograph.markdownFull,
      citations: monograph.citations,
    },
    {
      status: 200,
      headers: {
        "X-Payment-Receipt": receiptHeader,
        "X-Content-Hash": contentHash,
        "Cache-Control": "no-store",
      },
    }
  );
}
