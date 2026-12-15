import React, { Suspense } from "react";
import Link from "next/link";
import { Masthead } from "@/components/Masthead";
import { HeroCardFan } from "@/components/HeroCardFan";
import { RectoTabsHub } from "@/components/RectoTabsHub";
import { FooterColophon } from "@/components/FooterColophon";
import { getAllMonographs } from "@/lib/content/monographs-loader";
import {
  buildFaqAeoJsonLd,
  buildOrganizationJsonLd,
  getSiteUrl,
} from "@/lib/seo/structured-data";

export default function HomePage() {
  const siteUrl = getSiteUrl();
  const orgJsonLd = buildOrganizationJsonLd(siteUrl);
  const faqJsonLd = buildFaqAeoJsonLd();
  const allMonographs = getAllMonographs();

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <Masthead />

      <main>
        {/* Editorial Hero */}
        <section className="mx-auto max-w-[1360px] px-4 pt-12 pb-6 sm:px-6 lg:px-8 lg:pt-16">
          <div className="mx-auto max-w-4xl text-center">
            <div className="tabular-mono inline-flex items-center gap-2 border border-hairline bg-surface px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-ink-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-editorial" aria-hidden="true" />
              QUANTUM OPTIMIZATION · AI INFRASTRUCTURE · CLOUD &amp; DATA SYSTEMS · HTTP 402
            </div>

            <h1 className="font-serif mt-6 text-4xl font-medium leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-[3.35rem]">
              Primary-Source Systems Research for Engineers, Capital &amp; Autonomous Agents.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
              Rigorous technical monographs, interactive roofline simulators, and OpenAlex-verified
              citation ledgers. Built on dual-rail settlement: Stripe (USD &amp; SGD PayNow) for
              humans, and HTTP 402 / Base USDC for autonomous AI agents.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/?tab=monographs"
                className="tabular-mono border border-ink bg-ink px-5 py-2.5 text-xs font-medium uppercase tracking-[0.08em] text-canvas transition-opacity hover:opacity-90"
              >
                Explore Monographs
              </Link>
              <Link
                href="/agents"
                className="tabular-mono border border-protocol bg-surface px-5 py-2.5 text-xs font-medium uppercase tracking-[0.08em] text-protocol transition-colors hover:bg-protocol hover:text-white"
              >
                Test Live 402 / MCP Console ↗
              </Link>
            </div>

            <div className="tabular-mono mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-ink-muted">
              <Link
                href="/?tab=manifesto"
                className="inline-flex items-center gap-2 font-medium text-ink hover:underline underline-offset-4"
              >
                <img
                  src="/images/nitikorn-chumnankul.jpg"
                  alt="Nitikorn Chumnankul"
                  width={36}
                  height={36}
                  className="h-9 w-9 rounded-full border border-hairline bg-well object-cover object-top"
                />
                <span>Nitikorn Chumnankul</span>
              </Link>
              <span aria-hidden="true">·</span>
              <a
                href="https://www.tigerfoundationtech.co.th/"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-ink hover:underline underline-offset-4"
              >
                CEO · TTFT ↗
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://www.thetigerteamacademy.net/"
                target="_blank"
                rel="noreferrer"
                className="hover:text-ink hover:underline underline-offset-4"
              >
                Director · The Tiger Team Academy ↗
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://www.credly.com/badges/4af2a043-32da-4509-ac6b-5ccdec4c4d6e/public_url"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-protocol hover:underline underline-offset-4"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-protocol" aria-hidden="true" />
                IBM 2026 Qiskit Fall Fest Mentor (Credly ↗)
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://www.linkedin.com/in/nitikorn-chumnankul-4a9479150/"
                target="_blank"
                rel="noreferrer"
                className="hover:text-ink hover:underline underline-offset-4"
              >
                LinkedIn ↗
              </a>
            </div>
          </div>

          {/* RECTO Interactive 4-Card Fan */}
          <div className="mt-10 lg:mt-12">
            <HeroCardFan monographs={allMonographs} />
          </div>
        </section>

        {/* RECTO 4-Tab Single-Page Hub */}
        <Suspense
          fallback={
            <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:px-8">
              <div className="tabular-mono border border-hairline bg-surface p-6 text-xs text-ink-muted">
                Loading research archive ledger…
              </div>
            </div>
          }
        >
          <RectoTabsHub monographs={allMonographs} />
        </Suspense>
      </main>

      <FooterColophon />
    </div>
  );
}
