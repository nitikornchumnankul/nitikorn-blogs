import type { MembershipTier, PatronTier } from "@/types/research";

/**
 * Treasury USDC receiving address for x402 machine payments and direct grants.
 * Uses a valid-format 42-char EVM address as a demo default when X402_PAY_TO_ADDRESS is unset.
 */
export const DEMO_USDC_GRANT_ADDRESS =
  "0x71C95911E9a5D330f4D621842EC243EE1343292e";

export const IS_DEMO_USDC_ADDRESS = !process.env.X402_PAY_TO_ADDRESS;

export const USDC_GRANT_ADDRESS: string =
  process.env.X402_PAY_TO_ADDRESS || DEMO_USDC_GRANT_ADDRESS;

export const ONE_TIME_GRANT_AMOUNTS = [25, 100, 500] as const;

export const MEMBERSHIP_TIERS: MembershipTier[] = [
  {
    id: "free",
    name: "Free",
    priceLabel: "$0",
    billingCycle: "forever",
    audience: "Builders, engineers, and casual readers",
    features: [
      "Full access to all OPEN research monographs",
      "Executive Briefs & thesis summaries on every release",
      "YouTube deep-dive walkthroughs & annotated timestamps",
      "Read-only access to public MCP discovery tools",
    ],
  },
  {
    id: "pro-monthly",
    name: "Pro Insight",
    priceLabel: "$29",
    billingCycle: "per month",
    audience: "AI infrastructure leads, founders, and researchers",
    highlighted: true,
    features: [
      "Full access to all PRO monographs & implementation specs",
      "Interactive token economics & x402 protocol simulators",
      "Downloadable CSV/JSON benchmark datasets & BibTeX packs",
      "Personal PRO_API_KEY for programmatic Markdown & MCP access",
    ],
  },
  {
    id: "pro-annual",
    name: "Pro Insight (Annual)",
    priceLabel: "$290",
    billingCycle: "per year (2 months free)",
    audience: "Committed operators & independent analysts",
    features: [
      "Everything in Pro Insight Monthly at a 17% annual discount",
      "Priority access to quarterly AI unit-economics datasets",
      "Early drafts & reproducibility code repositories",
      "Personal PRO_API_KEY with higher MCP query allowance",
    ],
  },
  {
    id: "institutional",
    name: "Institutional / VC Team",
    priceLabel: "$149",
    billingCycle: "per month (up to 10 seats)",
    audience: "Venture funds, R&D labs, and enterprise strategy teams",
    features: [
      "Team-wide license for up to 10 analysts or engineers",
      "Commercial redistribution rights for internal memos",
      "Bulk CSV/JSON dataset exports & dedicated MCP endpoint key",
      "Quarterly private briefing & custom benchmark Q&A",
    ],
  },
];

export const PATRON_TIERS: PatronTier[] = [
  {
    id: "fellow",
    name: "Reader Fellow",
    amountLabel: "$250",
    periodLabel: "per year",
    description:
      "Supports independent benchmark replication, cloud GPU verification runs, and open-access citation enrichment.",
    perks: [
      "Annual Pro Insight membership included",
      "Recognition in quarterly research acknowledgments",
      "Access to raw benchmark run logs and evaluation scripts",
    ],
  },
  {
    id: "patron",
    name: "Research Patron",
    amountLabel: "$1,500",
    periodLabel: "per year",
    description:
      "Funds deep empirical studies into Southeast Asian AI infrastructure, sovereign compute economics, and agentic commerce.",
    perks: [
      "Up to 5 Pro Insight team seats",
      "Direct input on upcoming research roadmap & benchmark topics",
      "Two 45-minute architecture or market thesis review sessions/yr",
    ],
  },
  {
    id: "institutional-grant",
    name: "Institutional Grant",
    amountLabel: "$5,000+",
    periodLabel: "per year",
    description:
      "Underwrites open-access monographs and public benchmark datasets with formal Net-30 pro-forma invoicing.",
    perks: [
      "Organization-wide access & commercial internal memo license",
      "Formal Net-30 USD/SGD pro-forma invoice & wire settlement",
      "Named Open-Access Monograph Sponsor credit (optional)",
    ],
  },
];

export interface TierPriceSpec {
  id: string;
  name: string;
  usdCents: number;
  sgdCents: number;
  interval?: "month" | "year";
}

/**
 * Canonical price catalog for Stripe Checkout sessions (USD & SGD).
 */
export const TIER_PRICE_CATALOG: Record<string, TierPriceSpec> = {
  "pro-monthly": {
    id: "pro-monthly",
    name: "Pro Insight (Monthly)",
    usdCents: 2900,
    sgdCents: 3900,
    interval: "month",
  },
  "pro-annual": {
    id: "pro-annual",
    name: "Pro Insight (Annual)",
    usdCents: 29000,
    sgdCents: 39000,
    interval: "year",
  },
  institutional: {
    id: "institutional",
    name: "Institutional / VC Team",
    usdCents: 14900,
    sgdCents: 19900,
    interval: "month",
  },
  fellow: {
    id: "fellow",
    name: "Reader Fellow Patronage",
    usdCents: 25000,
    sgdCents: 33500,
    interval: "year",
  },
  patron: {
    id: "patron",
    name: "Research Patronage",
    usdCents: 150000,
    sgdCents: 201000,
    interval: "year",
  },
  "institutional-grant": {
    id: "institutional-grant",
    name: "Institutional Research Grant",
    usdCents: 500000,
    sgdCents: 670000,
    interval: "year",
  },
};
