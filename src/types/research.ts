export type AccessTier = "OPEN" | "PRO";

export type ReadingMode = "executive" | "engineering" | "raw";

export interface Citation {
  id: string;
  number: number;
  title: string;
  authors: string[];
  venue: string;
  year: number;
  arxivId?: string;
  doi?: string;
  openAlexId?: string;
  url: string;
  citedByCount: number;
  verified: boolean;
  bibtex: string;
}

export interface Sidenote {
  id: string;
  anchorNumber: number;
  title: string;
  body: string;
  citationId?: string;
}

export interface MonographSection {
  id: string;
  number: string;
  title: string;
  paragraphs: string[];
  codeBlock?: {
    language: string;
    filename: string;
    code: string;
  };
  callout?: {
    label: string;
    body: string;
  };
  hasInteractiveWidget?: "inference-simulator" | "x402-anatomy";
}

export interface VideoBreakdown {
  title: string;
  duration: string;
  youtubeUrl: string;
  keyTimestamp: string;
  summary: string;
}

export interface Monograph {
  slug: string;
  monographNumber: string;
  category: string;
  title: string;
  standfirst: string;
  publishedAt: string;
  updatedVersion: string;
  readingTimeMinutes: number;
  accessTier: AccessTier;
  aiPriceUsdc: string;
  humanSinglePriceUsd: string;
  datasetId?: string;
  tags: string[];
  executiveBrief: {
    thesis: string;
    bullets: string[];
    investorImplication: string;
    unitEconomicsMetric: {
      label: string;
      value: string;
      delta: string;
    };
  };
  videoBreakdown: VideoBreakdown;
  freeSections: MonographSection[];
  proSections: MonographSection[];
  proDeliverables: string[];
  sidenotes: Sidenote[];
  citations: Citation[];
  markdownFull: string;
}

export interface DatasetRow {
  [key: string]: string | number | boolean;
}

export interface Dataset {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  updatedAt: string;
  rowCount: number;
  fileSizeLabel: string;
  aiPriceUsdc: string;
  accessTier: AccessTier;
  license: string;
  columns: { key: string; label: string; unit?: string }[];
  rows: DatasetRow[];
}

export interface ChannelVideo {
  id: string;
  title: string;
  category: string;
  duration: string;
  publishedAt: string;
  viewsLabel: string;
  linkedMonographSlug: string;
  youtubeUrl: string;
  thesisLine: string;
}

export interface ManifestoSlide {
  id: string;
  index: string;
  label: string;
  title: string;
  description: string;
  metricBadge: string;
}

export interface TimelineEntry {
  id: string;
  period: string;
  role: string;
  organization: string;
  organizationUrl?: string;
  location: string;
  highlight: string;
  impactMetric: string;
}

export interface ToolkitItem {
  category: string;
  items: string[];
}

export interface AuthorCredential {
  id: string;
  title: string;
  issuer: string;
  issuedYear: string;
  publicUrl: string;
  badgeImageUrl: string;
  description: string;
  verificationLabel: string;
}

export interface AuthorEducation {
  period: string;
  degree: string;
  institution: string;
  location: string;
}

export interface AuthorVenture {
  id: string;
  name: string;
  shortCode: string;
  role: string;
  url: string;
  summary: string;
  focusTag: string;
}

export interface AuthorProfile {
  fullName: string;
  headline: string;
  bio: string;
  avatarUrl: string;
  locationLabel: string;
  email: string;
  linkedinUrl: string;
  githubUrl: string;
  ventures: AuthorVenture[];
  education: AuthorEducation[];
  credentials: AuthorCredential[];
}

export interface MembershipTier {
  id: "free" | "pro-monthly" | "pro-annual" | "institutional";
  name: string;
  priceLabel: string;
  billingCycle: string;
  audience: string;
  features: string[];
  highlighted?: boolean;
}

export interface PatronTier {
  id: "fellow" | "patron" | "institutional-grant";
  name: string;
  amountLabel: string;
  periodLabel: string;
  description: string;
  perks: string[];
}

export interface X402Challenge {
  x402Version: number;
  scheme: "exact";
  network: string;
  asset: "USDC";
  payTo: string;
  maxAmountRequired: string;
  priceUsd: string;
  resource: string;
  contentHash: string;
  nonce: string;
  expiresAt: string;
  description: string;
  facilitatorUrl: string;
  demoMode: boolean;
}

export interface X402PaymentProof {
  x402Version: number;
  scheme: "exact";
  network: string;
  nonce: string;
  resource: string;
  contentHash: string;
  payer: string;
  amountUsdc: string;
  signature: string;
  mode: "demo" | "live";
}

export type AnalyticsEventType =
  | "page_view"
  | "mode_switch"
  | "scroll_depth"
  | "widget_interact"
  | "paywall_view"
  | "patron_intent"
  | "x402_challenge"
  | "x402_settled"
  | "x402_replay_blocked";

export interface AnalyticsEvent {
  id: string;
  type: AnalyticsEventType;
  path: string;
  label?: string;
  valueUsd?: number;
  timestamp: string;
}

export interface McpToolDefinition {
  name: string;
  description: string;
  pricing: string;
  inputSchema: Record<string, unknown>;
}
