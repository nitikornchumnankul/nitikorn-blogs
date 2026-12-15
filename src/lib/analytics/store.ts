import type { AnalyticsEvent, AnalyticsEventType } from "@/types/research";

const MAX_RING_BUFFER_SIZE = 200;

export interface AnalyticsSummary {
  totalEvents: number;
  humanPageViews: number;
  modeSwitches: number;
  widgetInteractions: number;
  paywallViews: number;
  patronIntents: number;
  x402Challenges: number;
  x402Settled: number;
  x402ReplayBlocked: number;
  simulatedAiRevenueUsdc: number;
  recentEvents: AnalyticsEvent[];
}

const SEED_EVENTS: AnalyticsEvent[] = [
  {
    id: "evt-seed-001",
    type: "page_view",
    path: "/monographs/silicon-economics-disaggregated-inference",
    label: "SG/US Engineer Reader Session",
    timestamp: "2026-12-15T06:45:12.000Z",
  },
  {
    id: "evt-seed-002",
    type: "mode_switch",
    path: "/monographs/silicon-economics-disaggregated-inference",
    label: "executive -> engineering",
    timestamp: "2026-12-15T06:47:04.000Z",
  },
  {
    id: "evt-seed-003",
    type: "widget_interact",
    path: "/monographs/silicon-economics-disaggregated-inference",
    label: "inference-simulator: GB200 NVL72 1P:3D",
    timestamp: "2026-12-15T06:51:38.000Z",
  },
  {
    id: "evt-seed-004",
    type: "x402_challenge",
    path: "/api/x402/monographs/silicon-economics-disaggregated-inference",
    label: "HTTP 402 Issued (0.15 USDC Base)",
    valueUsd: 0.15,
    timestamp: "2026-12-15T07:02:19.000Z",
  },
  {
    id: "evt-seed-005",
    type: "x402_settled",
    path: "/api/x402/monographs/silicon-economics-disaggregated-inference",
    label: "EIP-3009 Settlement Verified (Agent MCP)",
    valueUsd: 0.15,
    timestamp: "2026-12-15T07:02:21.000Z",
  },
  {
    id: "evt-seed-006",
    type: "x402_replay_blocked",
    path: "/api/x402/monographs/http-402-agentic-knowledge-markets",
    label: "Duplicate Nonce Rejected (409 Replay Guard)",
    timestamp: "2026-12-15T07:14:55.000Z",
  },
];

interface AnalyticsGlobalState {
  events: AnalyticsEvent[];
  sequence: number;
}

const globalForAnalytics = globalThis as typeof globalThis & {
  __nitikornAnalyticsStore?: AnalyticsGlobalState;
};

function getStore(): AnalyticsGlobalState {
  if (!globalForAnalytics.__nitikornAnalyticsStore) {
    globalForAnalytics.__nitikornAnalyticsStore = {
      events: [...SEED_EVENTS],
      sequence: SEED_EVENTS.length + 1,
    };
  }
  return globalForAnalytics.__nitikornAnalyticsStore;
}

export function recordAnalyticsEvent(
  input: Omit<AnalyticsEvent, "id" | "timestamp">
): AnalyticsEvent {
  const store = getStore();
  const nextSeq = store.sequence++;
  const event: AnalyticsEvent = {
    id: `evt-${Date.now().toString(36)}-${nextSeq}`,
    type: input.type,
    path: input.path,
    ...(input.label !== undefined ? { label: input.label } : {}),
    ...(input.valueUsd !== undefined ? { valueUsd: input.valueUsd } : {}),
    timestamp: new Date().toISOString(),
  };

  store.events.push(event);
  if (store.events.length > MAX_RING_BUFFER_SIZE) {
    store.events.splice(0, store.events.length - MAX_RING_BUFFER_SIZE);
  }

  return event;
}

function countByType(events: AnalyticsEvent[], type: AnalyticsEventType): number {
  return events.reduce((acc, evt) => (evt.type === type ? acc + 1 : acc), 0);
}

export function getAnalyticsSummary(): AnalyticsSummary {
  const { events } = getStore();

  const simulatedAiRevenueUsdc = Number(
    events
      .filter((evt) => evt.type === "x402_settled")
      .reduce((sum, evt) => sum + (typeof evt.valueUsd === "number" ? evt.valueUsd : 0), 0)
      .toFixed(4)
  );

  return {
    totalEvents: events.length,
    humanPageViews: countByType(events, "page_view"),
    modeSwitches: countByType(events, "mode_switch"),
    widgetInteractions: countByType(events, "widget_interact"),
    paywallViews: countByType(events, "paywall_view"),
    patronIntents: countByType(events, "patron_intent"),
    x402Challenges: countByType(events, "x402_challenge"),
    x402Settled: countByType(events, "x402_settled"),
    x402ReplayBlocked: countByType(events, "x402_replay_blocked"),
    simulatedAiRevenueUsdc,
    recentEvents: [...events].reverse().slice(0, 25),
  };
}
