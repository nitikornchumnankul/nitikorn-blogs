import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ExternalLink, ShieldCheck } from "lucide-react";
import { Masthead } from "@/components/Masthead";
import { Agent402Simulator, McpToolTester } from "@/components/Agent402Simulator";
import { FooterColophon } from "@/components/FooterColophon";
import { getAllMonographs } from "@/lib/content/monographs-loader";
import { USDC_GRANT_ADDRESS } from "@/lib/payments/pricing";

export const metadata: Metadata = {
  title: "For AI Agents & Developers — HTTP 402 / x402 & MCP Hub",
  description:
    "Live interactive HTTP 402 (x402 Base USDC) protocol simulator, JSON-RPC 2.0 Model Context Protocol (MCP) inspector, llms.txt discovery, and 2026 security invariants.",
};

const SECURITY_INVARIANTS = [
  {
    invariant: "Single-Use Cryptographic Nonce",
    mechanism: "128-bit random nonce with 5-minute TTL, atomically consumed on first settlement.",
    failureMode: "402 Invalid/Expired or 409 REPLAY_BLOCKED",
  },
  {
    invariant: "Cross-Resource & Content-Hash Binding",
    mechanism:
      "Every proof binds to exact URI (/api/v1/...) and SHA-256 contentHash of the delivered payload.",
    failureMode: "403 RESOURCE_MISMATCH",
  },
  {
    invariant: "Anti-Replay Retention Window",
    mechanism:
      "Consumed nonces remain indexed for 30 minutes to block duplicate settlement replays.",
    failureMode: "409 Conflict — REPLAY_BLOCKED",
  },
  {
    invariant: "Exact USDC Amount Floor",
    mechanism:
      "Verified amountUsdc must be >= max(endpoint priceUsd, challenge record.priceUsd).",
    failureMode: "402 INSUFFICIENT_AMOUNT",
  },
  {
    invariant: "Live vs. Demo Mode Isolation",
    mechanism:
      "When X402_DEMO_MODE=false, demo proofs are rejected and facilitator /verify + /settle is enforced.",
    failureMode: "403 DEMO_PROOF_REJECTED",
  },
];

export default async function AgentsPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  const { slug } = await searchParams;
  const allMonographs = getAllMonographs();

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Masthead />

      <main className="mx-auto max-w-[1360px] px-4 pt-8 pb-16 sm:px-6 lg:px-8">
        {/* Top Breadcrumb */}
        <div className="border-b border-hairline pb-4">
          <Link
            href="/"
            className="tabular-mono inline-flex items-center gap-1.5 text-xs text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Research Archive
          </Link>
        </div>

        {/* Hero Header */}
        <header className="mt-8 border-b border-hairline pb-8">
          <div className="tabular-mono inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-protocol">
            <span className="h-2 w-2 rounded-full bg-protocol" aria-hidden="true" />
            MACHINE-NATIVE RESEARCH DISTRIBUTION · x402 + MCP
          </div>
          <h1 className="font-serif mt-3 text-3xl font-medium tracking-tight text-ink sm:text-5xl">
            For AI Agents &amp; Protocol Developers
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-ink-secondary sm:text-lg">
            Inspect and execute real HTTP 402 challenges against our live backend, test single-use
            nonce replay protection, and invoke JSON-RPC 2.0 Model Context Protocol tools over{" "}
            <code className="tabular-mono text-sm text-ink">/api/mcp</code>.
          </p>

          {/* Discovery Quick Links */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <a
              href="/llms.txt"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between border border-hairline bg-surface p-3.5 hover:border-protocol"
            >
              <div>
                <div className="tabular-mono text-xs font-medium text-protocol">/llms.txt</div>
                <div className="mt-0.5 text-[11px] text-ink-muted">
                  Structured LLM catalog index
                </div>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
            </a>

            <a
              href="/llms-full.txt"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between border border-hairline bg-surface p-3.5 hover:border-protocol"
            >
              <div>
                <div className="tabular-mono text-xs font-medium text-protocol">/llms-full.txt</div>
                <div className="mt-0.5 text-[11px] text-ink-muted">
                  Full briefs, citations &amp; schemas
                </div>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
            </a>

            <a
              href="/.well-known/agent-pricing.json"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between border border-hairline bg-surface p-3.5 hover:border-protocol"
            >
              <div>
                <div className="tabular-mono text-xs font-medium text-protocol">
                  /.well-known/agent-pricing.json
                </div>
                <div className="mt-0.5 text-[11px] text-ink-muted">
                  x402 USDC schedule (eip155:8453)
                </div>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
            </a>

            <a
              href="/api/mcp"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between border border-hairline bg-surface p-3.5 hover:border-protocol"
            >
              <div>
                <div className="tabular-mono text-xs font-medium text-protocol">/api/mcp</div>
                <div className="mt-0.5 text-[11px] text-ink-muted">
                  JSON-RPC 2.0 MCP tool manifest
                </div>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
            </a>
          </div>
        </header>

        {/* Live 402 Simulator */}
        <div className="mt-10 space-y-10">
          <Agent402Simulator defaultSlug={slug} monographs={allMonographs} />

          {/* Interactive MCP JSON-RPC 2.0 Tester */}
          <McpToolTester monographs={allMonographs} />

          {/* 2026 x402 Security Invariants Table */}
          <section aria-label="2026 x402 Protocol Security Invariants">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-protocol" aria-hidden="true" />
                <h2 className="font-serif text-2xl font-medium text-ink">
                  2026 x402 Protocol Security Invariants
                </h2>
              </div>
              <span className="tabular-mono break-all text-[11px] text-ink-muted">
                TREASURY: {USDC_GRANT_ADDRESS}
              </span>
            </div>

            <div className="overflow-x-auto border border-hairline bg-surface">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="tabular-mono border-b border-hairline bg-well text-[11px] uppercase tracking-wider text-ink-muted">
                    <th className="px-4 py-3 font-medium">Invariant</th>
                    <th className="px-4 py-3 font-medium">Enforcement Mechanism</th>
                    <th className="px-4 py-3 font-medium">Rejection Code</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {SECURITY_INVARIANTS.map((row) => (
                    <tr key={row.invariant}>
                      <td className="px-4 py-3 font-medium text-ink">{row.invariant}</td>
                      <td className="px-4 py-3 text-ink-secondary">{row.mechanism}</td>
                      <td className="tabular-mono px-4 py-3 text-editorial">{row.failureMode}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      <FooterColophon />
    </div>
  );
}
