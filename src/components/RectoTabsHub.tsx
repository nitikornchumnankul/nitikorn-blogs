"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useScroll, useSpring } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Database,
  ExternalLink,
  Play,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { MONOGRAPHS } from "@/data/monographs";
import { DATASETS } from "@/data/datasets";
import {
  AUTHOR_PROFILE,
  CHANNEL_VIDEOS,
  MANIFESTO_SLIDES,
  RESEARCH_TOOLKIT,
  TIMELINE_ENTRIES,
} from "@/data/profile-and-channel";
import { MEMBERSHIP_TIERS, PATRON_TIERS } from "@/lib/payments/pricing";
import { InteractiveInferenceChart } from "@/components/InteractiveInferenceChart";
import { PatronageModal, type PatronageTab } from "@/components/PatronageModal";
import type { AnalyticsEvent, Monograph } from "@/types/research";

export type RectoTabId = "monographs" | "labs" | "manifesto" | "track-record";

const TABS: { id: RectoTabId; label: string; sub: string }[] = [
  { id: "monographs", label: "Monographs", sub: "Editorial Ledger" },
  { id: "labs", label: "Labs & Video", sub: "Simulators & Datasets" },
  { id: "manifesto", label: "Manifesto", sub: "Principles & Endowment" },
  { id: "track-record", label: "Track Record", sub: "Timeline & Telemetry" },
];

interface AnalyticsSnapshot {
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

function isValidTab(value: string | null): value is RectoTabId {
  return (
    value === "monographs" ||
    value === "labs" ||
    value === "manifesto" ||
    value === "track-record"
  );
}

export function RectoTabsHub({ monographs = MONOGRAPHS }: { monographs?: Monograph[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramTab = searchParams.get("tab");

  const [activeTab, setActiveTab] = useState<RectoTabId>(
    isValidTab(paramTab) ? paramTab : "monographs"
  );
  const [tierFilter, setTierFilter] = useState<"ALL" | "OPEN" | "PRO">("ALL");
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  // Patronage modal state
  const [patronModalOpen, setPatronModalOpen] = useState(false);
  const [patronModalTab, setPatronModalTab] = useState<PatronageTab>("stripe");
  const [patronModalTier, setPatronModalTier] = useState<string>("pro-monthly");

  // Live analytics snapshot for Track Record tab
  const [analytics, setAnalytics] = useState<AnalyticsSnapshot | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Scroll-filling timeline ref
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ["start 0.82", "end 0.65"],
  });
  const lineScaleY = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (isValidTab(paramTab) && paramTab !== activeTab) {
      setActiveTab(paramTab);
    }
  }, [paramTab, activeTab]);

  const selectTab = (next: RectoTabId) => {
    setActiveTab(next);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", next);
    router.replace(`/?${params.toString()}`, { scroll: false });
  };

  const openPatronage = (tab: PatronageTab, tier: string) => {
    setPatronModalTab(tab);
    setPatronModalTier(tier);
    setPatronModalOpen(true);
  };

  const fetchAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const res = await fetch("/api/analytics", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as AnalyticsSnapshot;
        setAnalytics(data);
      }
    } catch {
      // Non-blocking
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "track-record" && !analytics) {
      fetchAnalytics();
    }
  }, [activeTab, analytics, fetchAnalytics]);

  const filteredMonographs = monographs.filter((m) =>
    tierFilter === "ALL" ? true : m.accessTier === tierFilter
  );

  const currentSlide = MANIFESTO_SLIDES[activeSlideIdx] || MANIFESTO_SLIDES[0];

  return (
    <section id="recto-tabs-hub" className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-8">
      {/* Sticky 4-Tab Bar with Framer Motion layoutId */}
      <div className="sticky top-16 z-30 -mx-4 border-y border-hairline bg-canvas/95 px-4 backdrop-blur-sm sm:mx-0 sm:px-0">
        <div
          role="tablist"
          aria-label="Research Archive Sections"
          className="grid grid-cols-2 sm:grid-cols-4"
        >
          {TABS.map((tab, index) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => selectTab(tab.id)}
                className={`relative flex flex-col items-start px-4 py-3 text-left transition-colors ${
                  index < 3 ? "sm:border-r sm:border-hairline" : ""
                } ${isActive ? "text-ink" : "text-ink-muted hover:text-ink-secondary"}`}
              >
                {isActive && (
                  <motion.span
                    layoutId="recto-tab-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="absolute inset-0 border-b-2 border-b-editorial bg-surface"
                    style={{ zIndex: 0 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-2 text-xs font-semibold tracking-wide sm:text-sm">
                  <span className="tabular-mono text-[10px] text-ink-muted">
                    0{index + 1}
                  </span>
                  {tab.label}
                </span>
                <span className="tabular-mono relative z-10 mt-0.5 text-[10px] uppercase tracking-wider text-ink-muted">
                  {tab.sub}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: MONOGRAPHS LEDGER */}
      {activeTab === "monographs" && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-4">
            <div>
              <h2 className="font-serif text-2xl font-medium text-ink">
                Published Research Monographs
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Peer-grounded engineering analyses with OpenAlex citation verification and dual
                human/x402 settlement.
              </p>
            </div>

            <div className="tabular-mono flex items-center border border-hairline bg-surface text-xs">
              {(["ALL", "OPEN", "PRO"] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setTierFilter(tier)}
                  className={`px-3 py-1.5 transition-colors ${
                    tierFilter === tier
                      ? "bg-ink font-medium text-canvas"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-hairline border border-hairline bg-surface">
            {filteredMonographs.map((m) => (
              <article
                key={m.slug}
                className="group grid grid-cols-1 gap-6 p-6 transition-colors hover:bg-well/40 lg:grid-cols-12"
              >
                {/* Left Metadata Rail */}
                <div className="space-y-2 lg:col-span-3">
                  <div className="tabular-mono flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-medium text-ink">{m.monographNumber}</span>
                    <span
                      className={`border px-1.5 py-0.5 text-[10px] font-medium ${
                        m.accessTier === "OPEN"
                          ? "border-protocol/40 bg-protocol/5 text-protocol"
                          : "border-editorial/40 bg-editorial/5 text-editorial"
                      }`}
                    >
                      {m.accessTier}
                    </span>
                  </div>

                  <div className="tabular-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    {m.category}
                  </div>

                  <div className="tabular-mono text-[11px] text-ink-muted">
                    {m.publishedAt} · {m.readingTimeMinutes} min read
                  </div>

                  <div className="pt-1 space-y-1.5">
                    <div className="tabular-mono inline-flex items-center gap-1.5 border border-hairline bg-well px-2 py-0.5 text-[11px] text-protocol">
                      <span className="h-1.5 w-1.5 rounded-full bg-protocol" aria-hidden="true" />
                      HTTP 402 · ${m.aiPriceUsdc} USDC
                    </div>
                    <div className="tabular-mono flex items-center gap-1.5 text-[11px] text-ink-secondary">
                      <CheckCircle2 className="h-3.5 w-3.5 text-protocol" aria-hidden="true" />
                      {m.citations.filter((c) => c.verified).length}/{m.citations.length} Verified
                      Citations
                    </div>
                  </div>
                </div>

                {/* Center Editorial Thesis */}
                <div className="lg:col-span-6">
                  <Link href={`/monographs/${m.slug}`} className="block">
                    <h3 className="font-serif text-xl font-medium leading-snug text-ink group-hover:underline decoration-editorial underline-offset-4 sm:text-2xl">
                      {m.title}
                    </h3>
                  </Link>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {m.standfirst}
                  </p>
                  <div className="mt-4 border-l-2 border-hairline pl-3.5">
                    <div className="tabular-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      Executive Thesis
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                      {m.executiveBrief.thesis}
                    </p>
                  </div>
                </div>

                {/* Right Metric & CTA */}
                <div className="flex flex-col justify-between gap-4 border-t border-hairline pt-4 lg:col-span-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
                  <div className="border border-hairline bg-well p-3">
                    <div className="tabular-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      {m.executiveBrief.unitEconomicsMetric.label}
                    </div>
                    <div className="tabular-mono mt-1 text-lg font-medium text-ink">
                      {m.executiveBrief.unitEconomicsMetric.value}
                    </div>
                    <div className="tabular-mono mt-0.5 text-[11px] text-protocol">
                      {m.executiveBrief.unitEconomicsMetric.delta}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/monographs/${m.slug}`}
                      className="tabular-mono inline-flex items-center gap-1.5 border border-ink bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-ink hover:text-canvas"
                    >
                      Read Monograph <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <a
                      href={m.videoBreakdown.youtubeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="tabular-mono inline-flex items-center gap-1 text-[11px] text-ink-secondary hover:text-ink"
                    >
                      <Play className="h-3 w-3 text-editorial" />
                      {m.videoBreakdown.duration}
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: LABS & VIDEO BENTO GRID */}
      {activeTab === "labs" && (
        <div className="mt-8 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-4">
            <div>
              <h2 className="font-serif text-2xl font-medium text-ink">
                Explorable Labs, Video Essays &amp; Reproducible Datasets
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                First-principles hardware roofline models, technical video walkthroughs, and x402
                dataset endpoints.
              </p>
            </div>
            <Link
              href="/agents"
              className="tabular-mono inline-flex items-center gap-1.5 border border-protocol bg-protocol/5 px-3 py-1.5 text-xs font-medium text-protocol hover:bg-protocol hover:text-white transition-colors"
            >
              Launch 402 / MCP Console <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Bento Row 1: Channel Video Plates */}
          <div>
            <div className="tabular-mono mb-3 text-[11px] uppercase tracking-[0.12em] text-ink-muted">
              CHANNEL TECHNICAL BREAKDOWNS (ZERO CLICKBAIT PLATES)
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {CHANNEL_VIDEOS.map((vid) => (
                <div
                  key={vid.id}
                  className="flex flex-col justify-between border border-hairline bg-surface p-5"
                >
                  <div>
                    <div className="tabular-mono flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1.5 border border-hairline bg-well px-2 py-0.5 font-medium text-ink">
                        <Play className="h-2.5 w-2.5 fill-current text-editorial" />
                        {vid.duration}
                      </span>
                      <span className="text-ink-muted">
                        {vid.category} · {vid.viewsLabel}
                      </span>
                    </div>
                    <h3 className="font-serif mt-3 text-lg font-medium leading-snug text-ink">
                      {vid.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                      {vid.thesisLine}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3">
                    <Link
                      href={`/monographs/${vid.linkedMonographSlug}`}
                      className="tabular-mono text-[11px] font-medium text-ink hover:underline underline-offset-4"
                    >
                      Linked Monograph →
                    </Link>
                    <a
                      href={vid.youtubeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="tabular-mono inline-flex items-center gap-1 text-[11px] text-ink-secondary hover:text-editorial"
                    >
                      Watch Breakdown <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bento Row 2: Live Interactive Inference Roofline Simulator */}
          <div id="labs-simulator">
            <InteractiveInferenceChart sourcePath="/?tab=labs" />
          </div>

          {/* Bento Row 3: Datasets + Agents Quick Launch */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {DATASETS.map((ds) => (
              <div
                key={ds.id}
                className="flex flex-col justify-between border border-hairline bg-surface p-5"
              >
                <div>
                  <div className="tabular-mono flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1.5 text-protocol">
                      <Database className="h-3.5 w-3.5" />
                      {ds.category}
                    </span>
                    <span className="border border-protocol/40 bg-protocol/5 px-2 py-0.5 text-protocol">
                      HTTP 402 · ${ds.aiPriceUsdc}
                    </span>
                  </div>
                  <h3 className="font-serif mt-2.5 text-lg font-medium text-ink">{ds.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{ds.subtitle}</p>
                  <div className="tabular-mono mt-3 flex flex-wrap gap-2 text-[10px] text-ink-muted">
                    <span className="border border-hairline bg-well px-2 py-0.5">
                      {ds.rowCount} rows
                    </span>
                    <span className="border border-hairline bg-well px-2 py-0.5">
                      {ds.fileSizeLabel}
                    </span>
                    <span className="border border-hairline bg-well px-2 py-0.5">
                      {ds.license}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3">
                  <code className="tabular-mono text-[11px] text-ink-muted">
                    /api/v1/datasets/{ds.id}
                  </code>
                  <Link
                    href="/agents"
                    className="tabular-mono text-xs font-medium text-protocol hover:underline underline-offset-4"
                  >
                    Test 402 ↗
                  </Link>
                </div>
              </div>
            ))}

            {/* Quick Launch Card to /agents */}
            <div className="flex flex-col justify-between border border-hairline border-t-2 border-t-protocol bg-well p-5">
              <div>
                <div className="tabular-mono text-[11px] uppercase tracking-wider text-protocol">
                  PROGRAMMATIC ACCESS
                </div>
                <h3 className="font-serif mt-2 text-xl font-medium text-ink">
                  Test Live HTTP 402 &amp; MCP Tools
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                  Run a real unauthenticated GET challenge, sign a Base USDC demo proof bound to the
                  single-use nonce, and verify our 409 Conflict replay guard.
                </p>
              </div>
              <Link
                href="/agents"
                className="tabular-mono mt-5 inline-flex items-center justify-between border border-protocol bg-protocol px-4 py-2.5 text-xs font-medium text-white hover:opacity-90"
              >
                <span>Open /agents Protocol Hub</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MANIFESTO & LIBRARY ENDOWMENT PLAQUE */}
      {activeTab === "manifesto" && (
        <div className="mt-8 space-y-12">
          {/* Researcher Profile & Verified Credentials */}
          <div className="grid grid-cols-1 gap-6 border border-hairline bg-surface p-6 lg:grid-cols-12 lg:p-8">
            <div className="flex flex-col justify-between lg:col-span-7">
              <div>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <img
                    src={AUTHOR_PROFILE.avatarUrl}
                    alt={`${AUTHOR_PROFILE.fullName} — CEO at TTFT & Quantum Algorithm Researcher`}
                    width={112}
                    height={136}
                    className="h-32 w-28 shrink-0 border border-hairline bg-well object-cover object-top"
                  />
                  <div>
                    <div className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-protocol">
                      RESEARCHER PROFILE · {AUTHOR_PROFILE.locationLabel}
                    </div>
                    <h2 className="font-serif mt-1.5 text-2xl font-medium text-ink sm:text-3xl">
                      {AUTHOR_PROFILE.fullName}
                    </h2>
                    <div className="mt-1 text-sm font-medium text-ink-secondary">
                      {AUTHOR_PROFILE.headline}
                    </div>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                  {AUTHOR_PROFILE.bio}
                </p>

                <div className="mt-5 grid grid-cols-1 gap-3 border-t border-hairline pt-4 sm:grid-cols-2">
                  {AUTHOR_PROFILE.ventures.map((venture) => (
                    <a
                      key={venture.id}
                      href={venture.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex flex-col justify-between border border-hairline border-t-2 border-t-editorial bg-canvas p-3.5 transition-colors hover:border-ink"
                    >
                      <div>
                        <div className="tabular-mono flex items-center justify-between text-[10px] uppercase tracking-wider">
                          <span className="font-medium text-editorial">{venture.role}</span>
                          <span className="text-ink-muted">{venture.shortCode} ↗</span>
                        </div>
                        <div className="font-serif mt-1.5 text-base font-medium leading-snug text-ink group-hover:underline underline-offset-4">
                          {venture.name}
                        </div>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-ink-secondary">
                          {venture.summary}
                        </p>
                      </div>
                      <div className="tabular-mono mt-2.5 text-[10px] text-protocol">
                        {venture.focusTag}
                      </div>
                    </a>
                  ))}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-hairline pt-4 sm:grid-cols-2">
                  {AUTHOR_PROFILE.education.map((edu) => (
                    <div key={edu.degree} className="border border-hairline bg-well/60 p-3">
                      <div className="tabular-mono text-[10px] uppercase tracking-wider text-ink-muted">
                        {edu.period} · {edu.location}
                      </div>
                      <div className="mt-1 text-xs font-medium text-ink">{edu.degree}</div>
                      <div className="mt-0.5 text-[11px] text-ink-secondary">{edu.institution}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-hairline pt-4">
                <a
                  href={AUTHOR_PROFILE.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="tabular-mono inline-flex items-center gap-1.5 border border-ink bg-ink px-3 py-1.5 text-xs font-medium text-canvas hover:opacity-90"
                >
                  LinkedIn Profile <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href={AUTHOR_PROFILE.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="tabular-mono inline-flex items-center gap-1.5 border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-ink"
                >
                  GitHub <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href={`mailto:${AUTHOR_PROFILE.email}`}
                  className="tabular-mono text-xs text-ink-secondary hover:text-ink hover:underline underline-offset-4"
                >
                  {AUTHOR_PROFILE.email}
                </a>
              </div>
            </div>

            {/* Verified IBM Credly Credential Card */}
            <div className="flex flex-col justify-between border border-hairline border-t-2 border-t-protocol bg-well p-5 lg:col-span-5">
              {AUTHOR_PROFILE.credentials.map((cred) => (
                <div key={cred.id} className="flex h-full flex-col justify-between">
                  <div>
                    <div className="tabular-mono flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-protocol">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {cred.verificationLabel}
                      </span>
                      <span>ISSUED {cred.issuedYear}</span>
                    </div>

                    <div className="mt-4 flex items-start gap-4">
                      <img
                        src={cred.badgeImageUrl}
                        alt={`${cred.title} issued by ${cred.issuer}`}
                        width={76}
                        height={76}
                        className="h-[76px] w-[76px] shrink-0 border border-hairline bg-surface object-contain p-1"
                      />
                      <div>
                        <div className="tabular-mono text-[11px] uppercase tracking-wider text-ink-muted">
                          ISSUED BY {cred.issuer}
                        </div>
                        <h3 className="font-serif mt-0.5 text-xl font-medium leading-snug text-ink">
                          {cred.title}
                        </h3>
                      </div>
                    </div>

                    <p className="mt-4 text-xs leading-relaxed text-ink-secondary">
                      {cred.description}
                    </p>
                  </div>

                  <a
                    href={cred.publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="tabular-mono mt-5 inline-flex items-center justify-between border border-protocol bg-surface px-3.5 py-2 text-xs font-medium text-protocol transition-colors hover:bg-protocol hover:text-white"
                  >
                    <span>Verify Official IBM Credential on Credly</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Manifesto Switcher */}
          <div className="border border-hairline bg-surface">
            <div className="grid grid-cols-2 border-b border-hairline bg-well sm:grid-cols-4">
              {MANIFESTO_SLIDES.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveSlideIdx(idx)}
                  className={`tabular-mono border-r border-b border-hairline px-4 py-3 text-left text-xs transition-colors sm:border-b-0 ${
                    activeSlideIdx === idx
                      ? "bg-surface font-medium text-ink underline decoration-editorial decoration-2 underline-offset-4"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {slide.index} · {slide.label.split("—")[1]?.trim() || slide.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12 lg:p-8">
              <div className="lg:col-span-8">
                <div className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-editorial">
                  {currentSlide.label}
                </div>
                <h2 className="font-serif mt-2 text-2xl font-medium leading-tight text-ink sm:text-3xl">
                  {currentSlide.title}
                </h2>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-secondary">
                  {currentSlide.description}
                </p>
              </div>
              <div className="flex flex-col justify-between border border-hairline bg-well p-5 lg:col-span-4">
                <div className="tabular-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  INSTITUTIONAL INVARIANT
                </div>
                <div className="font-serif my-4 text-2xl font-medium text-ink">
                  {currentSlide.metricBadge}
                </div>
                <div className="tabular-mono flex items-center justify-between border-t border-hairline pt-3 text-[11px] text-ink-muted">
                  <span>Principle {currentSlide.index} of 04</span>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveSlideIdx((prev) => (prev + 1) % MANIFESTO_SLIDES.length)
                    }
                    className="text-ink hover:underline"
                  >
                    Next Principle →
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Library Endowment Plaque: Membership + Patron Tiers */}
          <div className="print-double-rule-top pt-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-patron">
                  THE LIBRARY ENDOWMENT PLAQUE
                </div>
                <h2 className="font-serif mt-1 text-2xl font-medium text-ink sm:text-3xl">
                  Human Memberships &amp; Research Patronage
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Settle via Stripe (USD / SGD PayNow / Apple Pay), Base USDC direct grant, or
                  Net-30 corporate wire invoice.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openPatronage("usdc", "pro-monthly")}
                  className="tabular-mono border border-protocol bg-surface px-3 py-1.5 text-xs font-medium text-protocol hover:bg-protocol hover:text-white transition-colors"
                >
                  Base USDC Grant
                </button>
                <button
                  type="button"
                  onClick={() => openPatronage("invoice", "institutional-grant")}
                  className="tabular-mono border border-patron bg-surface px-3 py-1.5 text-xs font-medium text-patron hover:bg-patron hover:text-white transition-colors"
                >
                  Request Wire Invoice
                </button>
              </div>
            </div>

            {/* Membership Grid */}
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {MEMBERSHIP_TIERS.map((tier) => (
                <div
                  key={tier.id}
                  className={`flex flex-col justify-between border bg-surface p-5 ${
                    tier.highlighted
                      ? "border-ink border-t-2 border-t-editorial"
                      : "border-hairline"
                  }`}
                >
                  <div>
                    <div className="tabular-mono flex items-center justify-between text-[11px]">
                      <span className="font-medium uppercase tracking-wider text-ink">
                        {tier.name}
                      </span>
                      {tier.highlighted && (
                        <span className="text-editorial">RECOMMENDED</span>
                      )}
                    </div>
                    <div className="mt-3 flex items-baseline gap-1.5">
                      <span className="font-serif text-3xl font-medium text-ink">
                        {tier.priceLabel}
                      </span>
                      <span className="tabular-mono text-xs text-ink-muted">
                        {tier.billingCycle}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-ink-secondary">{tier.audience}</p>
                    <ul className="mt-4 space-y-2 border-t border-hairline pt-3 text-xs text-ink-secondary">
                      {tier.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-ink-muted" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {tier.id === "free" ? (
                    <button
                      type="button"
                      onClick={() => selectTab("monographs")}
                      className="tabular-mono mt-5 w-full border border-hairline bg-well py-2 text-xs font-medium text-ink hover:border-ink"
                    >
                      Browse Open Archive
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openPatronage("stripe", tier.id)}
                      className={`tabular-mono mt-5 w-full border py-2 text-xs font-medium transition-colors ${
                        tier.highlighted
                          ? "border-editorial bg-editorial text-white hover:opacity-90"
                          : "border-ink bg-surface text-ink hover:bg-ink hover:text-canvas"
                      }`}
                    >
                      Join {tier.name}
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Patron Tiers */}
            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {PATRON_TIERS.map((patron) => (
                <div
                  key={patron.id}
                  className="flex flex-col justify-between border border-hairline border-t-2 border-t-patron bg-well/60 p-5"
                >
                  <div>
                    <div className="tabular-mono text-[10px] uppercase tracking-[0.14em] text-patron">
                      PATRON ENDOWMENT
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <h3 className="font-serif text-xl font-medium text-ink">{patron.name}</h3>
                      <span className="tabular-mono text-sm font-medium text-ink">
                        {patron.amountLabel}{" "}
                        <span className="text-xs text-ink-muted">{patron.periodLabel}</span>
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                      {patron.description}
                    </p>
                    <ul className="mt-3 space-y-1.5 text-xs text-ink-secondary">
                      {patron.perks.map((perk) => (
                        <li key={perk} className="flex items-start gap-2">
                          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-patron" />
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      openPatronage(
                        patron.id === "institutional-grant" ? "invoice" : "stripe",
                        patron.id
                      )
                    }
                    className="tabular-mono mt-5 w-full border border-patron bg-surface py-2 text-xs font-medium text-patron transition-colors hover:bg-patron hover:text-white"
                  >
                    {patron.id === "institutional-grant"
                      ? "Issue Pro-Forma Wire Invoice"
                      : `Endow as ${patron.name}`}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: TRACK RECORD, TOOLKIT & LIVE ANALYTICS */}
      {activeTab === "track-record" && (
        <div className="mt-8 space-y-12">
          {/* Scroll-Filling Interactive Timeline */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-36 space-y-5">
                <div>
                  <div className="mb-3 flex items-center gap-3">
                    <img
                      src={AUTHOR_PROFILE.avatarUrl}
                      alt={AUTHOR_PROFILE.fullName}
                      width={48}
                      height={48}
                      className="h-12 w-12 shrink-0 rounded-full border border-hairline bg-well object-cover object-top"
                    />
                    <div>
                      <div className="font-serif text-base font-medium text-ink">
                        {AUTHOR_PROFILE.fullName}
                      </div>
                      <div className="tabular-mono text-[10px] uppercase tracking-[0.14em] text-editorial">
                        PROVENANCE &amp; ENGINEERING LEDGER
                      </div>
                    </div>
                  </div>
                  <h2 className="font-serif text-2xl font-medium text-ink sm:text-3xl">
                    Quantum Optimization, Cloud Systems &amp; Industrial Data Engineering
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                    Grounded in remote smart-grid quantum consulting at Orientom (Seoul), cloud &amp;
                    service-mesh infrastructure at KNACX (Bangkok), industrial ML/ETL pipelines, and
                    graduate science at Suranaree University of Technology (SUT).
                  </p>
                </div>

                {AUTHOR_PROFILE.credentials[0] && (
                  <div className="border border-hairline border-t-2 border-t-protocol bg-surface p-4">
                    <div className="tabular-mono flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-protocol">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {AUTHOR_PROFILE.credentials[0].verificationLabel}
                    </div>
                    <div className="mt-2.5 flex items-center gap-3">
                      <img
                        src={AUTHOR_PROFILE.credentials[0].badgeImageUrl}
                        alt={AUTHOR_PROFILE.credentials[0].title}
                        width={52}
                        height={52}
                        className="h-[52px] w-[52px] shrink-0 border border-hairline bg-well object-contain p-0.5"
                      />
                      <div>
                        <div className="font-serif text-base font-medium leading-snug text-ink">
                          {AUTHOR_PROFILE.credentials[0].title}
                        </div>
                        <div className="tabular-mono text-[11px] text-ink-muted">
                          {AUTHOR_PROFILE.credentials[0].issuer} · {AUTHOR_PROFILE.credentials[0].issuedYear}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-2.5">
                      <a
                        href={AUTHOR_PROFILE.credentials[0].publicUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="tabular-mono text-[11px] font-medium text-protocol hover:underline underline-offset-4"
                      >
                        Credly Badge ↗
                      </a>
                      <a
                        href={AUTHOR_PROFILE.linkedinUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="tabular-mono text-[11px] font-medium text-ink hover:underline underline-offset-4"
                      >
                        LinkedIn ↗
                      </a>
                      <a
                        href="https://www.tigerfoundationtech.co.th/"
                        target="_blank"
                        rel="noreferrer"
                        className="tabular-mono text-[11px] font-medium text-editorial hover:underline underline-offset-4"
                      >
                        TTFT (CEO) ↗
                      </a>
                      <a
                        href="https://www.thetigerteamacademy.net/"
                        target="_blank"
                        rel="noreferrer"
                        className="tabular-mono text-[11px] font-medium text-ink-secondary hover:text-ink hover:underline underline-offset-4"
                      >
                        TTTA ↗
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div ref={timelineRef} className="relative pl-7 lg:col-span-8">
              {/* Background Track */}
              <div
                className="absolute top-2 bottom-2 left-2 w-[2px] bg-hairline"
                aria-hidden="true"
              />
              {/* Scroll-Filling Ink Rule */}
              <motion.div
                style={{ scaleY: lineScaleY }}
                className="absolute top-2 bottom-2 left-2 w-[2px] origin-top bg-editorial"
                aria-hidden="true"
              />

              <div className="space-y-6">
                {TIMELINE_ENTRIES.map((entry) => (
                  <div
                    key={entry.id}
                    className="relative border border-hairline bg-surface p-5"
                  >
                    {/* Node dot */}
                    <span
                      className="absolute top-6 -left-[25px] h-2.5 w-2.5 rounded-full border-2 border-editorial bg-canvas"
                      aria-hidden="true"
                    />
                    <div className="tabular-mono flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
                      <span className="font-medium text-ink">{entry.period}</span>
                      <span>{entry.location}</span>
                    </div>
                    <h3 className="font-serif mt-1.5 text-lg font-medium text-ink">
                      {entry.role}
                    </h3>
                    <div className="text-xs font-medium text-ink-secondary">
                      {entry.organizationUrl ? (
                        <a
                          href={entry.organizationUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 hover:text-ink hover:underline underline-offset-4"
                        >
                          {entry.organization}
                          <ExternalLink className="h-3 w-3 text-ink-muted" />
                        </a>
                      ) : (
                        entry.organization
                      )}
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                      {entry.highlight}
                    </p>
                    <div className="tabular-mono mt-3 inline-block border border-hairline bg-well px-2.5 py-1 text-[11px] font-medium text-protocol">
                      {entry.impactMetric}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Research Toolkit Grid */}
          <div className="border-t border-hairline pt-8">
            <div className="tabular-mono mb-4 text-[11px] uppercase tracking-[0.14em] text-ink-muted">
              RESEARCH &amp; ENGINEERING TOOLKIT
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {RESEARCH_TOOLKIT.map((group) => (
                <div key={group.category} className="border border-hairline bg-surface p-4">
                  <h3 className="tabular-mono border-b border-hairline pb-2 text-xs font-medium uppercase tracking-wider text-ink">
                    {group.category}
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-ink-secondary">
                    {group.items.map((item) => (
                      <li key={item} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Live Analytics Funnel Snapshot */}
          <div className="border border-hairline bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-well px-5 py-3">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-protocol" aria-hidden="true" />
                <span className="tabular-mono text-xs font-medium uppercase tracking-[0.12em] text-ink">
                  LIVE TELEMETRY &amp; DUAL-RAIL FUNNEL SNAPSHOT
                </span>
              </div>
              <button
                type="button"
                onClick={fetchAnalytics}
                disabled={analyticsLoading}
                className="tabular-mono inline-flex items-center gap-1.5 border border-hairline bg-surface px-2.5 py-1 text-[11px] text-ink hover:border-ink"
              >
                <RefreshCw className={`h-3 w-3 ${analyticsLoading ? "animate-spin" : ""}`} />
                Refresh /api/analytics
              </button>
            </div>

            {analytics ? (
              <div className="p-5 space-y-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                  <div className="border border-hairline bg-canvas p-3">
                    <div className="tabular-mono text-[10px] text-ink-muted">PAGE VIEWS</div>
                    <div className="tabular-mono mt-1 text-xl font-medium text-ink">
                      {analytics.humanPageViews}
                    </div>
                  </div>
                  <div className="border border-hairline bg-canvas p-3">
                    <div className="tabular-mono text-[10px] text-ink-muted">WIDGET INTERACTS</div>
                    <div className="tabular-mono mt-1 text-xl font-medium text-ink">
                      {analytics.widgetInteractions}
                    </div>
                  </div>
                  <div className="border border-hairline bg-canvas p-3">
                    <div className="tabular-mono text-[10px] text-ink-muted">x402 CHALLENGES</div>
                    <div className="tabular-mono mt-1 text-xl font-medium text-ink">
                      {analytics.x402Challenges}
                    </div>
                  </div>
                  <div className="border border-hairline bg-canvas p-3">
                    <div className="tabular-mono text-[10px] text-protocol">x402 SETTLED</div>
                    <div className="tabular-mono mt-1 text-xl font-medium text-protocol">
                      {analytics.x402Settled} (${analytics.simulatedAiRevenueUsdc.toFixed(2)})
                    </div>
                  </div>
                  <div className="border border-hairline bg-canvas p-3">
                    <div className="tabular-mono text-[10px] text-editorial">REPLAYS BLOCKED</div>
                    <div className="tabular-mono mt-1 text-xl font-medium text-editorial">
                      {analytics.x402ReplayBlocked}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="tabular-mono mb-2 text-[10px] uppercase tracking-wider text-ink-muted">
                    RECENT IN-MEMORY TELEMETRY LOG
                  </div>
                  <div className="max-h-48 overflow-y-auto border border-hairline bg-well">
                    {analytics.recentEvents.slice(0, 8).map((evt) => (
                      <div
                        key={evt.id}
                        className="tabular-mono flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-3 py-2 text-[11px] last:border-b-0"
                      >
                        <span className="font-medium text-ink">{evt.type}</span>
                        <span className="text-ink-secondary">{evt.path}</span>
                        <span className="text-ink-muted">
                          {new Date(evt.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="tabular-mono p-5 text-xs text-ink-muted">
                Loading live telemetry from /api/analytics…
              </div>
            )}
          </div>
        </div>
      )}

      <PatronageModal
        open={patronModalOpen}
        onClose={() => setPatronModalOpen(false)}
        initialTab={patronModalTab}
        initialTierId={patronModalTier}
      />
    </section>
  );
}
