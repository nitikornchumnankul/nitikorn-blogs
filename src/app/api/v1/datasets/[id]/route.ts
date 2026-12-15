import { NextRequest, NextResponse } from "next/server";
import { datasetToCsv, getDatasetById } from "@/data/datasets";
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
    // Analytics must not block payment settlement or dataset delivery
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const dataset = getDatasetById(id);

  if (!dataset) {
    return NextResponse.json(
      { error: "Dataset not found", id },
      { status: 404 }
    );
  }

  const resource = `/api/v1/datasets/${dataset.id}`;
  const csvPayload = datasetToCsv(dataset);
  const contentHash = computeContentHash(csvPayload);

  const formatParam = req.nextUrl.searchParams.get("format")?.toLowerCase();
  const acceptHeader = req.headers.get("accept") || "";
  const wantsCsv =
    formatParam === "csv" ||
    (formatParam !== "json" && acceptHeader.includes("text/csv"));

  // 1. Check PRO_API_KEY Bearer authorization
  if (isProApiKeyAuthorized(req.headers.get("authorization"))) {
    if (wantsCsv) {
      return new NextResponse(csvPayload, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${dataset.id}.csv"`,
          "X-Content-Hash": contentHash,
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json(
      {
        id: dataset.id,
        title: dataset.title,
        subtitle: dataset.subtitle,
        category: dataset.category,
        updatedAt: dataset.updatedAt,
        rowCount: dataset.rowCount,
        license: dataset.license,
        contentHash,
        receipt: {
          mode: "pro_api_key",
          settledAt: new Date().toISOString(),
        },
        columns: dataset.columns,
        rows: dataset.rows,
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
      priceUsd: dataset.aiPriceUsdc,
      description: `AI / programmatic dataset license: ${dataset.title} (${dataset.rowCount} rows)`,
      contentHash,
    });

    await trackEvent(
      "x402_challenge",
      resource,
      dataset.id,
      Number(dataset.aiPriceUsdc)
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
    expectedAmountUsd: dataset.aiPriceUsdc,
  });

  if (!verification.ok) {
    if (verification.status === 409) {
      await trackEvent("x402_replay_blocked", resource, dataset.id);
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
    dataset.id,
    Number(dataset.aiPriceUsdc)
  );

  const receiptHeader = JSON.stringify(verification);

  if (wantsCsv) {
    return new NextResponse(csvPayload, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${dataset.id}.csv"`,
        "X-Payment-Receipt": receiptHeader,
        "X-Content-Hash": contentHash,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json(
    {
      id: dataset.id,
      title: dataset.title,
      subtitle: dataset.subtitle,
      category: dataset.category,
      updatedAt: dataset.updatedAt,
      rowCount: dataset.rowCount,
      license: dataset.license,
      contentHash,
      receipt: verification,
      columns: dataset.columns,
      rows: dataset.rows,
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
