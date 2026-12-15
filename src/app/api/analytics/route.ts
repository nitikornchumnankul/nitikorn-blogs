import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getAnalyticsSummary,
  recordAnalyticsEvent,
} from "@/lib/analytics/store";

const AnalyticsEventSchema = z.object({
  type: z.enum([
    "page_view",
    "mode_switch",
    "scroll_depth",
    "widget_interact",
    "paywall_view",
    "patron_intent",
    "x402_challenge",
    "x402_settled",
    "x402_replay_blocked",
  ]),
  path: z.string().trim().min(1).max(256),
  label: z.string().trim().min(1).max(240).optional(),
  valueUsd: z.number().finite().min(0).max(100000).optional(),
});

export async function GET() {
  const summary = getAnalyticsSummary();
  return NextResponse.json(summary, {
    status: 200,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  const parsed = AnalyticsEventSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Validation failed",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const event = recordAnalyticsEvent(parsed.data);
  return NextResponse.json(
    { ok: true, event },
    {
      status: 201,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
