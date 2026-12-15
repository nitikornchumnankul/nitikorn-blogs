"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useSpring } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Database,
  ExternalLink,
  Lock,
  Play,
  Unlock,
} from "lucide-react";
import type { Citation, Monograph, MonographSection, ReadingMode } from "@/types/research";
import { InteractiveInferenceChart } from "@/components/InteractiveInferenceChart";
import { PatronageModal } from "@/components/PatronageModal";

interface MonographReaderProps {
  monograph: Monograph;
}

function X402AnatomyDiagram() {
  return (
    <div className="my-8 border border-hairline bg-surface">
      <div className="flex items-center justify-between border-b border-hairline bg-well px-4 py-2.5">
        <span className="tabular-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink">
          FIG. 2 · HTTP 402 / x402 SINGLE-USE NONCE &amp; CONTENT-HASH BINDING
        </span>
        <span className="tabular-mono text-[10px] text-protocol">
          ANTI-REPLAY &amp; ANTI-SUBSTITUTION
        </span>
      </div>
      <div className="p-4">
        <svg
          viewBox="0 0 640 210"
          className="h-auto w-full"
          role="img"
          aria-label="x402 protocol four-step handshake and 409 anti-replay guard"
        >
          {/* Actor Columns */}
          <rect x="20" y="12" width="140" height="32" fill="var(--bg-well)" stroke="var(--ink-primary)" />
          <text x="90" y="32" textAnchor="middle" className="tabular-mono fill-[var(--ink-primary)] text-[11px] font-medium">
            AI AGENT / CLIENT
          </text>

          <rect x="250" y="12" width="140" height="32" fill="var(--bg-well)" stroke="var(--accent-protocol)" />
          <text x="320" y="32" textAnchor="middle" className="tabular-mono fill-[var(--accent-protocol)] text-[11px] font-medium">
            NITIKORN API GATE
          </text>

          <rect x="480" y="12" width="140" height="32" fill="var(--bg-well)" stroke="var(--ink-muted)" />
          <text x="550" y="32" textAnchor="middle" className="tabular-mono fill-[var(--ink-secondary)] text-[11px] font-medium">
            BASE USDC / NONCE DB
          </text>

          {/* Lifelines */}
          <line x1="90" y1="44" x2="90" y2="196" stroke="var(--border-hairline)" strokeDasharray="3 3" />
          <line x1="320" y1="44" x2="320" y2="196" stroke="var(--border-hairline)" strokeDasharray="3 3" />
          <line x1="550" y1="44" x2="550" y2="196" stroke="var(--border-hairline)" strokeDasharray="3 3" />

          {/* Step 1 */}
          <line x1="90" y1="70" x2="314" y2="70" stroke="var(--ink-primary)" strokeWidth="1.4" />
          <polygon points="314,66 320,70 314,74" fill="var(--ink-primary)" />
          <text x="205" y="64" textAnchor="middle" className="tabular-mono fill-[var(--ink-primary)] text-[10px]">
            1. GET /api/v1/monographs/[slug]
          </text>

          {/* Step 2 */}
          <line x1="320" y1="102" x2="96" y2="102" stroke="var(--accent-protocol)" strokeWidth="1.4" />
          <polygon points="96,98 90,102 96,106" fill="var(--accent-protocol)" />
          <text x="205" y="95" textAnchor="middle" className="tabular-mono fill-[var(--accent-protocol)] text-[10px]">
            2. 402 + Nonce + SHA-256 ContentHash
          </text>

          {/* Step 3 */}
          <line x1="90" y1="136" x2="314" y2="136" stroke="var(--ink-primary)" strokeWidth="1.4" />
          <polygon points="314,132 320,136 314,140" fill="var(--ink-primary)" />
          <text x="205" y="129" textAnchor="middle" className="tabular-mono fill-[var(--ink-primary)] text-[10px]">
            3. Retry w/ X-PAYMENT (Signed Proof)
          </text>

          <line x1="320" y1="136" x2="544" y2="136" stroke="var(--accent-protocol)" strokeWidth="1.2" strokeDasharray="4 2" />
          <polygon points="544,132 550,136 544,140" fill="var(--accent-protocol)" />
          <text x="435" y="129" textAnchor="middle" className="tabular-mono fill-[var(--ink-secondary)] text-[9.5px]">
            Verify + Consume Nonce
          </text>

          {/* Step 4 */}
          <line x1="320" y1="170" x2="96" y2="170" stroke="var(--accent-editorial)" strokeWidth="1.4" />
          <polygon points="96,166 90,170 96,174" fill="var(--accent-editorial)" />
          <text x="205" y="163" textAnchor="middle" className="tabular-mono fill-[var(--ink-primary)] text-[10px]">
            4. 200 OK (1st) · 409 REPLAY_BLOCKED (2nd)
          </text>
        </svg>
      </div>
    </div>
  );
}

function renderParagraphWithCitations(
  text: string,
  activeCitation: number | null,
  onSelectCitation: (num: number) => void
) {
  const parts = text.split(/(\[\d+\])/g);
  return parts.map((part, idx) => {
    const match = part.match(/^\[(\d+)\]$/);
    if (!match) {
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    }
    const num = Number(match[1]);
    const isHighlighted = activeCitation === num;
    return (
      <sup key={idx} className="mx-0.5">
        <button
          type="button"
          onClick={() => onSelectCitation(num)}
          onMouseEnter={() => onSelectCitation(num)}
          aria-label={`Highlight citation ${num}`}
          className={`tabular-mono inline-flex items-center px-1 text-[11px] font-medium transition-colors ${
            isHighlighted
              ? "bg-editorial text-white"
              : "bg-well text-editorial hover:bg-editorial/15"
          }`}
        >
          [{num}]
        </button>
      </sup>
    );
  });
}

function CitationCard({
  citation,
  highlighted,
  onSelect,
}: {
  citation: Citation;
  highlighted: boolean;
  onSelect: () => void;
}) {
  const [copiedBib, setCopiedBib] = useState(false);

  const handleCopyBibtex = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(citation.bibtex);
      setCopiedBib(true);
      window.setTimeout(() => setCopiedBib(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      id={`citation-${citation.number}`}
      onClick={onSelect}
      className={`border p-3 text-xs transition-colors ${
        highlighted
          ? "border-editorial bg-editorial/5"
          : "border-hairline bg-surface hover:border-ink-muted"
      }`}
    >
      <div className="tabular-mono flex items-center justify-between gap-2 text-[10px]">
        <span className="font-semibold text-editorial">[{citation.number}]</span>
        <div className="flex items-center gap-2 text-ink-muted">
          {citation.verified && (
            <span className="inline-flex items-center gap-1 text-protocol">
              <CheckCircle2 className="h-3 w-3" /> Verified
            </span>
          )}
          <span>{citation.citedByCount.toLocaleString()} cites</span>
        </div>
      </div>

      <div className="mt-1.5 font-medium leading-snug text-ink">{citation.title}</div>
      <div className="mt-1 text-[11px] text-ink-secondary">
        {citation.authors.slice(0, 3).join(", ")}
        {citation.authors.length > 3 ? " et al." : ""} · {citation.venue} ({citation.year})
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-2">
        <div className="tabular-mono flex flex-wrap gap-1.5 text-[10px] text-ink-muted">
          {citation.arxivId && <span>arXiv:{citation.arxivId}</span>}
          {citation.doi && !citation.arxivId && <span>DOI:{citation.doi}</span>}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyBibtex}
            className="tabular-mono inline-flex items-center gap-1 border border-hairline bg-well px-1.5 py-0.5 text-[10px] text-ink hover:border-ink"
          >
            {copiedBib ? (
              <>
                <Check className="h-2.5 w-2.5 text-protocol" /> BibTeX
              </>
            ) : (
              <>
                <Copy className="h-2.5 w-2.5" /> BibTeX
              </>
            )}
          </button>
          <a
            href={citation.url}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            aria-label={`Open source paper ${citation.title}`}
            className="text-ink-muted hover:text-ink"
          >
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
}

export function MonographReader({ monograph }: MonographReaderProps) {
  const [mode, setMode] = useState<ReadingMode>("engineering");
  const [proUnlocked, setProUnlocked] = useState<boolean>(monograph.accessTier === "OPEN");
  const [activeCitation, setActiveCitation] = useState<number | null>(null);
  const [mobileCitationsOpen, setMobileCitationsOpen] = useState(false);
  const [copiedMcp, setCopiedMcp] = useState(false);
  const [copiedRawMd, setCopiedRawMd] = useState(false);
  const [patronOpen, setPatronOpen] = useState(false);

  const articleRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll();
  const progressScaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  // Track page_view & paywall_view
  useEffect(() => {
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "page_view",
        path: `/monographs/${monograph.slug}`,
        label: monograph.monographNumber,
      }),
    }).catch(() => {});

    if (monograph.accessTier === "PRO") {
      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "paywall_view",
          path: `/monographs/${monograph.slug}`,
          label: monograph.slug,
        }),
      }).catch(() => {});
    }
  }, [monograph.slug, monograph.monographNumber, monograph.accessTier]);

  const handleModeSwitch = (nextMode: ReadingMode) => {
    setMode(nextMode);
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "mode_switch",
        path: `/monographs/${monograph.slug}`,
        label: `${mode} -> ${nextMode}`,
      }),
    }).catch(() => {});
  };

  const allSections = useMemo<MonographSection[]>(() => {
    return [...monograph.freeSections, ...monograph.proSections];
  }, [monograph.freeSections, monograph.proSections]);

  const visibleSections = useMemo<MonographSection[]>(() => {
    if (proUnlocked) return allSections;
    return monograph.freeSections;
  }, [allSections, monograph.freeSections, proUnlocked]);

  const firstGatedSection = !proUnlocked ? monograph.proSections[0] : undefined;

  const mcpSnippet = JSON.stringify(
    {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "purchase_full_monograph",
        arguments: { slug: monograph.slug },
      },
    },
    null,
    2
  );

  const handleCopyMcp = async () => {
    try {
      await navigator.clipboard.writeText(mcpSnippet);
      setCopiedMcp(true);
      window.setTimeout(() => setCopiedMcp(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleCopyRawMd = async () => {
    try {
      await navigator.clipboard.writeText(monograph.markdownFull);
      setCopiedRawMd(true);
      window.setTimeout(() => setCopiedRawMd(false), 1800);
    } catch {
      // Ignore
    }
  };

  const renderSectionBlock = (section: MonographSection) => (
    <section
      key={section.id}
      id={`section-${section.id}`}
      className="scroll-mt-32 border-t border-hairline pt-8 first:border-t-0 first:pt-0"
    >
      <div className="tabular-mono text-xs font-medium uppercase tracking-[0.12em] text-editorial">
        SECTION {section.number}
      </div>
      <h2 className="font-serif mt-1.5 text-2xl font-medium leading-snug text-ink sm:text-[1.75rem]">
        {section.title}
      </h2>

      <div className="prose-editorial mt-5">
        {section.paragraphs.map((p, idx) => (
          <p key={idx}>
            {renderParagraphWithCitations(p, activeCitation, (num) => setActiveCitation(num))}
          </p>
        ))}
      </div>

      {section.callout && (
        <aside className="my-6 border-l-2 border-editorial bg-well px-5 py-4">
          <div className="tabular-mono text-[11px] font-medium uppercase tracking-wider text-editorial">
            {section.callout.label}
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
            {section.callout.body}
          </p>
        </aside>
      )}

      {section.codeBlock && (
        <div className="my-6 border border-hairline bg-well">
          <div className="tabular-mono flex items-center justify-between border-b border-hairline bg-surface px-4 py-2 text-[11px] text-ink-muted">
            <span>{section.codeBlock.filename}</span>
            <span className="uppercase">{section.codeBlock.language}</span>
          </div>
          <pre className="tabular-mono overflow-x-auto p-4 text-xs leading-relaxed text-ink">
            <code>{section.codeBlock.code}</code>
          </pre>
        </div>
      )}

      {section.hasInteractiveWidget === "inference-simulator" && (
        <div className="my-8">
          <InteractiveInferenceChart sourcePath={`/monographs/${monograph.slug}`} />
        </div>
      )}

      {section.hasInteractiveWidget === "x402-anatomy" && <X402AnatomyDiagram />}
    </section>
  );

  return (
    <div ref={articleRef} className="relative">
      {/* Top 2px Editorial Carmine Reading Progress Bar */}
      <motion.div
        style={{ scaleX: progressScaleX }}
        className="fixed top-16 right-0 left-0 z-40 h-[2px] origin-left bg-editorial"
        aria-hidden="true"
      />

      <div className="mx-auto max-w-[1360px] px-4 pt-8 pb-16 sm:px-6 lg:px-8">
        {/* Breadcrumb & Mode Switcher Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-4">
          <Link
            href="/?tab=monographs"
            className="tabular-mono inline-flex items-center gap-1.5 text-xs text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Monograph Ledger
          </Link>

          <div
            role="group"
            aria-label="Reading Mode Switcher"
            className="tabular-mono flex flex-wrap border border-hairline bg-surface text-xs"
          >
            {(
              [
                { id: "executive", label: "Executive Brief" },
                { id: "engineering", label: "Deep Engineering" },
                { id: "raw", label: "Raw MD / 402" },
              ] as const
            ).map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleModeSwitch(item.id)}
                className={`px-3 py-1.5 transition-colors ${idx > 0 ? "border-l border-hairline" : ""} ${
                  mode === item.id
                    ? "bg-ink font-medium text-canvas"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Monograph Header + Structured Metadata Ledger */}
        <header className="mt-8 border-b border-hairline pb-8">
          <div className="tabular-mono flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-semibold text-editorial">{monograph.monographNumber}</span>
            <span className="text-ink-muted">·</span>
            <span className="uppercase tracking-wider text-ink-secondary">
              {monograph.category}
            </span>
            <span
              className={`border px-2 py-0.5 text-[11px] font-medium ${
                monograph.accessTier === "OPEN"
                  ? "border-protocol/40 bg-protocol/5 text-protocol"
                  : "border-editorial/40 bg-editorial/5 text-editorial"
              }`}
            >
              {monograph.accessTier}
            </span>
          </div>

          <h1 className="font-serif mt-4 max-w-4xl text-3xl font-medium leading-[1.15] tracking-tight text-ink sm:text-5xl">
            {monograph.title}
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-ink-secondary">
            {monograph.standfirst}
          </p>

          {/* 4-Column Structured Metadata Ledger */}
          <div className="mt-8 grid grid-cols-1 border border-hairline bg-surface sm:grid-cols-2 lg:grid-cols-4">
            <div className="border-b border-hairline p-4 sm:border-r lg:border-b-0">
              <div className="tabular-mono text-[10px] uppercase tracking-wider text-ink-muted">
                PUBLISHED
              </div>
              <div className="tabular-mono mt-1 text-xs font-medium text-ink">
                {monograph.publishedAt} ({monograph.updatedVersion})
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <img
                  src="/images/nitikorn-chumnankul.jpg"
                  alt="Nitikorn Chumnankul"
                  width={22}
                  height={22}
                  className="h-5.5 w-5.5 shrink-0 rounded-full border border-hairline bg-well object-cover object-top"
                />
                <span className="tabular-mono text-[11px] text-ink-secondary">
                  {monograph.readingTimeMinutes} min read · Nitikorn Chumnankul
                </span>
              </div>
            </div>

            <div className="border-b border-hairline p-4 lg:border-r lg:border-b-0">
              <div className="tabular-mono text-[10px] uppercase tracking-wider text-ink-muted">
                FORMATS + VIDEO
              </div>
              <div className="mt-1 flex items-center gap-2">
                <a
                  href={monograph.videoBreakdown.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="tabular-mono inline-flex items-center gap-1.5 border border-hairline bg-well px-2 py-0.5 text-xs font-medium text-ink hover:border-editorial"
                >
                  <Play className="h-3 w-3 fill-current text-editorial" />
                  Watch Video ({monograph.videoBreakdown.duration})
                </a>
              </div>
              <div className="tabular-mono mt-1 text-[11px] text-ink-muted">
                {monograph.datasetId ? `Dataset: ${monograph.datasetId}` : "Interactive Spec"}
              </div>
            </div>

            <div className="border-b border-hairline p-4 sm:border-r sm:border-b-0">
              <div className="tabular-mono text-[10px] uppercase tracking-wider text-ink-muted">
                VERIFICATION
              </div>
              <div className="tabular-mono mt-1 flex items-center gap-1.5 text-xs font-medium text-protocol">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {monograph.citations.filter((c) => c.verified).length}/{monograph.citations.length}{" "}
                OpenAlex / DOI
              </div>
              <div className="tabular-mono mt-0.5 text-[11px] text-ink-muted">
                BibTeX &amp; SHA-256 pinned
              </div>
            </div>

            <div className="p-4">
              <div className="tabular-mono text-[10px] uppercase tracking-wider text-ink-muted">
                AGENT ACCESS
              </div>
              <div className="tabular-mono mt-1 text-xs font-medium text-protocol">
                HTTP 402 · ${monograph.aiPriceUsdc} USDC
              </div>
              <div className="tabular-mono mt-0.5 text-[11px] text-ink-muted">
                Base eip155:8453 · MCP Ready
              </div>
            </div>
          </div>

          {/* Recessed Monospace HTTP 402 / MCP Strip */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-hairline bg-well px-4 py-2.5">
            <div className="tabular-mono flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-protocol">
                <span className="h-2 w-2 rounded-full bg-protocol" aria-hidden="true" />
                HTTP 402 / x402
              </span>
              <code className="break-all text-ink">GET /api/v1/monographs/{monograph.slug}</code>
              <span className="text-ink-muted">·</span>
              <span className="font-medium text-ink">${monograph.aiPriceUsdc} USDC</span>
            </div>

            <div className="tabular-mono flex items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={handleCopyMcp}
                className="inline-flex items-center gap-1 border border-hairline bg-surface px-2.5 py-1 text-ink hover:border-ink"
              >
                {copiedMcp ? (
                  <>
                    <Check className="h-3 w-3 text-protocol" /> Copied MCP
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" /> Copy MCP
                  </>
                )}
              </button>
              <Link
                href={`/agents?slug=${monograph.slug}`}
                className="inline-flex items-center gap-1 border border-protocol bg-protocol/10 px-2.5 py-1 font-medium text-protocol hover:bg-protocol hover:text-white transition-colors"
              >
                Test 402 <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </header>

        {/* Responsive Sticky Section Selector for <xl viewports */}
        {mode === "engineering" && (
          <div className="sticky top-16 z-20 border-b border-hairline bg-canvas/95 py-2.5 backdrop-blur-sm xl:hidden">
            <div className="flex min-w-0 items-center justify-between gap-2 sm:gap-3">
              <select
                aria-label="Jump to section"
                onChange={(e) => {
                  if (e.target.value) {
                    document
                      .getElementById(e.target.value)
                      ?.scrollIntoView({ behavior: "smooth" });
                  }
                }}
                className="tabular-mono min-w-0 flex-1 border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink"
                defaultValue=""
              >
                <option value="" disabled>
                  Jump to section ({visibleSections.length} available)…
                </option>
                {allSections.map((sec) => (
                  <option key={sec.id} value={`section-${sec.id}`}>
                    {sec.number} · {sec.title}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setMobileCitationsOpen((v) => !v)}
                className="tabular-mono inline-flex shrink-0 items-center gap-1 border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink lg:hidden"
              >
                Citations ({monograph.citations.length})
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    mobileCitationsOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            {mobileCitationsOpen && (
              <div className="mt-3 max-h-72 space-y-2 overflow-y-auto border-t border-hairline pt-3 lg:hidden">
                {monograph.citations.map((cit) => (
                  <CitationCard
                    key={cit.id}
                    citation={cit}
                    highlighted={activeCitation === cit.number}
                    onSelect={() => setActiveCitation(cit.number)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* MODE 1: EXECUTIVE BRIEF */}
        {mode === "executive" && (
          <div className="mx-auto mt-10 max-w-3xl space-y-6">
            <div className="border border-hairline border-t-2 border-t-editorial bg-surface p-6 sm:p-8">
              <div className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-editorial">
                EXECUTIVE BRIEF &amp; INVESTMENT THESIS
              </div>
              <p className="font-serif mt-3 text-xl leading-relaxed text-ink">
                {monograph.executiveBrief.thesis}
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 border-y border-hairline py-5 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <div className="tabular-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    CORE EMPIRICAL FINDINGS
                  </div>
                  <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-ink-secondary">
                    {monograph.executiveBrief.bullets.map((b, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="tabular-mono mt-0.5 text-xs font-semibold text-editorial">
                          0{i + 1}
                        </span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border border-hairline bg-well p-4">
                  <div className="tabular-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    {monograph.executiveBrief.unitEconomicsMetric.label}
                  </div>
                  <div className="tabular-mono mt-2 text-2xl font-medium text-ink">
                    {monograph.executiveBrief.unitEconomicsMetric.value}
                  </div>
                  <div className="tabular-mono mt-1 text-xs text-protocol">
                    {monograph.executiveBrief.unitEconomicsMetric.delta}
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <div className="tabular-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  INSTITUTIONAL &amp; CAPITAL IMPLICATION
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                  {monograph.executiveBrief.investorImplication}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleModeSwitch("engineering")}
                  className="tabular-mono inline-flex items-center gap-2 border border-ink bg-ink px-4 py-2 text-xs font-medium text-canvas hover:opacity-90"
                >
                  <BookOpen className="h-3.5 w-3.5" /> Read Deep Engineering Monograph
                </button>
                <a
                  href={monograph.videoBreakdown.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="tabular-mono inline-flex items-center gap-2 border border-hairline bg-well px-4 py-2 text-xs font-medium text-ink hover:border-ink"
                >
                  <Play className="h-3.5 w-3.5 text-editorial" /> Watch Video Breakdown (
                  {monograph.videoBreakdown.duration})
                </a>
              </div>
            </div>
          </div>
        )}

        {/* MODE 2: DEEP ENGINEERING (3-COLUMN PROGRESSIVE RAIL COLLAPSE) */}
        {mode === "engineering" && (
          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,680px)_280px] lg:justify-center xl:grid-cols-[200px_minmax(0,680px)_280px]">
            {/* Left Rail (>= 1280px / xl): Sticky Table of Contents */}
            <aside className="hidden xl:block">
              <div className="sticky top-28 space-y-6">
                <div>
                  <div className="tabular-mono mb-3 text-[10px] font-medium uppercase tracking-[0.14em] text-ink-muted">
                    TABLE OF CONTENTS
                  </div>
                  <nav aria-label="Monograph sections" className="space-y-2 border-l border-hairline pl-3">
                    {monograph.freeSections.map((sec) => (
                      <a
                        key={sec.id}
                        href={`#section-${sec.id}`}
                        className="block text-xs leading-snug text-ink-secondary transition-colors hover:text-ink"
                      >
                        <span className="tabular-mono mr-1.5 text-[10px] text-ink-muted">
                          {sec.number}
                        </span>
                        {sec.title}
                      </a>
                    ))}
                    {monograph.proSections.map((sec) => (
                      <a
                        key={sec.id}
                        href={proUnlocked ? `#section-${sec.id}` : "#pro-gate-plate"}
                        className="flex items-start gap-1.5 text-xs leading-snug text-ink-muted transition-colors hover:text-ink"
                      >
                        {!proUnlocked && (
                          <Lock className="mt-0.5 h-3 w-3 shrink-0 text-editorial" />
                        )}
                        <span>
                          <span className="tabular-mono mr-1 text-[10px]">{sec.number}</span>
                          {sec.title}
                        </span>
                      </a>
                    ))}
                  </nav>
                </div>

                {monograph.datasetId && (
                  <div className="border border-hairline bg-well p-3">
                    <div className="tabular-mono flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-protocol">
                      <Database className="h-3 w-3" /> Linked Dataset
                    </div>
                    <div className="tabular-mono mt-1 text-[11px] text-ink">
                      {monograph.datasetId}
                    </div>
                    <Link
                      href="/agents"
                      className="tabular-mono mt-2 inline-block text-[11px] text-protocol hover:underline"
                    >
                      Query via x402 →
                    </Link>
                  </div>
                )}
              </div>
            </aside>

            {/* Center Column: 680px Editorial Prose */}
            <article className="min-w-0 space-y-10">
              {visibleSections.map((sec) => renderSectionBlock(sec))}

              {/* Graceful Depth Paywall for PRO Monographs */}
              {!proUnlocked && firstGatedSection && (
                <div className="mt-10">
                  {/* Unblurred partial preview + 120px linear gradient fade into bg-canvas */}
                  <div className="relative overflow-hidden border-t border-hairline pt-8">
                    <div className="tabular-mono text-xs font-medium uppercase tracking-[0.12em] text-editorial">
                      SECTION {firstGatedSection.number} · PRO CONTINUATION
                    </div>
                    <h2 className="font-serif mt-1.5 text-2xl font-medium leading-snug text-ink">
                      {firstGatedSection.title}
                    </h2>
                    <div className="prose-editorial mt-5">
                      <p>
                        {firstGatedSection.paragraphs[0]}
                      </p>
                      {firstGatedSection.paragraphs[1] && (
                        <p>{firstGatedSection.paragraphs[1].slice(0, 220)}…</p>
                      )}
                    </div>

                    {/* 120px smooth gradient fade into canvas (ZERO blur!) */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute right-0 bottom-0 left-0 h-[120px]"
                      style={{
                        background:
                          "linear-gradient(to bottom, rgba(0,0,0,0), var(--bg-canvas) 88%)",
                      }}
                    />
                  </div>

                  {/* Classic Print Double-Rule Gate Plate */}
                  <div
                    id="pro-gate-plate"
                    className="print-double-rule-top bg-surface px-6 py-8 border-x border-b border-hairline"
                  >
                    <div className="tabular-mono flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-[0.14em] text-editorial">
                      <span>PRO MONOGRAPH EDITION · CONTINUE READING</span>
                      <span>
                        HUMAN ${monograph.humanSinglePriceUsd} · AGENT ${monograph.aiPriceUsdc} USDC
                      </span>
                    </div>

                    <h3 className="font-serif mt-2 text-2xl font-medium text-ink">
                      Unlock Full Engineering Specification &amp; Reproducible Artifacts
                    </h3>
                    <p className="mt-2 text-sm text-ink-secondary">
                      Includes {monograph.proSections.length} additional deep-dive sections with
                      production cluster configs, telemetry traces, and downloadable datasets:
                    </p>

                    <ul className="mt-4 grid grid-cols-1 gap-2 border-y border-hairline py-4 text-xs text-ink-secondary sm:grid-cols-2">
                      {monograph.proDeliverables.map((item) => (
                        <li key={item} className="flex min-w-0 items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-protocol" />
                          <span className="min-w-0 break-words">{item}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setPatronOpen(true)}
                        className="tabular-mono border border-editorial bg-editorial px-4 py-2.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
                      >
                        Join Pro ($29/mo)
                      </button>

                      <button
                        type="button"
                        onClick={() => setProUnlocked(true)}
                        className="tabular-mono inline-flex items-center gap-1.5 border border-ink bg-surface px-4 py-2.5 text-xs font-medium text-ink transition-colors hover:bg-well"
                      >
                        <Unlock className="h-3.5 w-3.5 text-protocol" />
                        Demo Unlock Pro Preview
                      </button>

                      <Link
                        href={`/agents?slug=${monograph.slug}`}
                        className="tabular-mono inline-flex items-center gap-1.5 border border-protocol bg-protocol/5 px-4 py-2.5 text-xs font-medium text-protocol hover:bg-protocol hover:text-white transition-colors"
                      >
                        Unlock via HTTP 402 (${monograph.aiPriceUsdc} USDC) ↗
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </article>

            {/* Right Rail (>= lg): Tufte Margin Citations & Sidenotes */}
            <aside className="hidden lg:block">
              <div className="sticky top-28 space-y-6">
                {monograph.sidenotes.length > 0 && (
                  <div className="space-y-3">
                    <div className="tabular-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink-muted">
                      MARGIN SIDENOTES
                    </div>
                    {monograph.sidenotes.map((note) => (
                      <div
                        key={note.id}
                        className="border-l-2 border-hairline bg-well/60 px-3 py-2.5 text-xs"
                      >
                        <div className="tabular-mono text-[10px] font-medium text-ink">
                          Note {note.anchorNumber} · {note.title}
                        </div>
                        <p className="mt-1 leading-relaxed text-ink-secondary">{note.body}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="tabular-mono flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.14em] text-ink-muted">
                    <span>VERIFIED CITATIONS ({monograph.citations.length})</span>
                    {activeCitation !== null && (
                      <button
                        type="button"
                        onClick={() => setActiveCitation(null)}
                        className="text-editorial hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="max-h-[65vh] space-y-2.5 overflow-y-auto pr-1">
                    {monograph.citations.map((cit) => (
                      <CitationCard
                        key={cit.id}
                        citation={cit}
                        highlighted={activeCitation === cit.number}
                        onSelect={() => setActiveCitation(cit.number)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* MODE 3: RAW MD / 402 */}
        {mode === "raw" && (
          <div className="mx-auto mt-10 max-w-4xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border border-hairline bg-well px-4 py-3">
              <div className="tabular-mono text-xs text-ink">
                <span className="font-medium text-protocol">MACHINE-NATIVE REPRESENTATION</span> ·{" "}
                {proUnlocked
                  ? "Full Markdown Payload"
                  : "Preview Mode (Demo Unlock or settle via x402 for full raw MD)"}
              </div>
              <div className="flex items-center gap-2">
                {!proUnlocked && (
                  <button
                    type="button"
                    onClick={() => setProUnlocked(true)}
                    className="tabular-mono border border-ink bg-surface px-3 py-1.5 text-xs text-ink hover:bg-canvas"
                  >
                    Demo Unlock Full MD
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCopyRawMd}
                  className="tabular-mono inline-flex items-center gap-1.5 border border-hairline bg-surface px-3 py-1.5 text-xs text-ink hover:border-ink"
                >
                  {copiedRawMd ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-protocol" /> Copied MD
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy Markdown
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="border border-hairline bg-surface p-5">
              <pre className="tabular-mono max-h-[600px] overflow-auto whitespace-pre-wrap text-xs leading-relaxed text-ink-secondary">
                {proUnlocked
                  ? monograph.markdownFull
                  : `${monograph.markdownFull.slice(0, 1400)}\n\n<!-- [402 PAYMENT REQUIRED FOR REMAINING ${monograph.markdownFull.length - 1400} BYTES] -->\n<!-- GET /api/v1/monographs/${monograph.slug} · $${monograph.aiPriceUsdc} USDC -->`}
              </pre>
            </div>
          </div>
        )}
      </div>

      <PatronageModal
        open={patronOpen}
        onClose={() => setPatronOpen(false)}
        initialTab="stripe"
        initialTierId="pro-monthly"
      />
    </div>
  );
}
