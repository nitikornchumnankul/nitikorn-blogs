import React from "react";
import Link from "next/link";

export function FooterColophon() {
  return (
    <footer className="mt-20 border-t border-hairline bg-well/60">
      <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Editorial Identity */}
          <div className="md:col-span-5">
            <div className="flex items-baseline gap-3">
              <span className="font-serif text-base font-semibold tracking-[0.22em] text-ink uppercase">
                NITIKORN
              </span>
              <span className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
                INDEPENDENT RESEARCH
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-secondary">
              Independent research by Nitikorn Chumnankul—Quantum Algorithm Researcher, Cloud
              Systems Architect, and Data Specialist. Spanning QUBO/QAOA energy optimization,
              cloud/data pipelines, AI economics, and HTTP 402 / MCP distribution.
            </p>
            <p className="tabular-mono mt-4 text-[11px] uppercase tracking-[0.12em] text-ink-muted">
              THAILAND · REMOTE SEOUL · SERVING US &amp; SINGAPORE
            </p>
            <div className="tabular-mono mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
              <a
                href="https://www.tigerfoundationtech.co.th/"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-ink hover:underline underline-offset-4"
              >
                TTFT (CEO) ↗
              </a>
              <span className="text-ink-muted">·</span>
              <a
                href="https://www.thetigerteamacademy.net/"
                target="_blank"
                rel="noreferrer"
                className="text-ink-secondary hover:text-ink hover:underline underline-offset-4"
              >
                The Tiger Team Academy ↗
              </a>
              <span className="text-ink-muted">·</span>
              <a
                href="https://www.linkedin.com/in/nitikorn-chumnankul-4a9479150/"
                target="_blank"
                rel="noreferrer"
                className="text-ink-secondary hover:text-ink hover:underline underline-offset-4"
              >
                LinkedIn ↗
              </a>
              <span className="text-ink-muted">·</span>
              <a
                href="https://www.credly.com/badges/4af2a043-32da-4509-ac6b-5ccdec4c4d6e/public_url"
                target="_blank"
                rel="noreferrer"
                className="text-protocol hover:underline underline-offset-4"
              >
                IBM Qiskit Mentor (Credly ↗)
              </a>
              <span className="text-ink-muted">·</span>
              <a
                href="https://github.com/nitikornchumnankul"
                target="_blank"
                rel="noreferrer"
                className="text-ink-secondary hover:text-ink hover:underline underline-offset-4"
              >
                GitHub ↗
              </a>
              <span className="text-ink-muted">·</span>
              <a
                href="mailto:nitikornchumnankul@gmail.com"
                className="text-ink-secondary hover:text-ink hover:underline underline-offset-4"
              >
                nitikornchumnankul@gmail.com
              </a>
            </div>
          </div>

          {/* Human Navigation */}
          <div className="md:col-span-3">
            <h2 className="tabular-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">
              Archive & Editions
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
              <li>
                <Link href="/?tab=monographs" className="hover:text-ink hover:underline underline-offset-4">
                  Monograph Ledger
                </Link>
              </li>
              <li>
                <Link href="/?tab=labs" className="hover:text-ink hover:underline underline-offset-4">
                  Video Essays & Benchmarks
                </Link>
              </li>
              <li>
                <Link href="/?tab=manifesto" className="hover:text-ink hover:underline underline-offset-4">
                  Manifesto & Patronage
                </Link>
              </li>
              <li>
                <Link href="/?tab=track-record" className="hover:text-ink hover:underline underline-offset-4">
                  Track Record & Telemetry
                </Link>
              </li>
              <li>
                <Link href="/agents" className="text-protocol hover:underline underline-offset-4">
                  402 / MCP Agent Hub ↗
                </Link>
              </li>
            </ul>
          </div>

          {/* Machine-Native Discovery Endpoints */}
          <div className="md:col-span-4">
            <h2 className="tabular-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">
              Machine-Readable Endpoints (AEO / x402 / MCP)
            </h2>
            <ul className="tabular-mono mt-3 space-y-2 text-xs text-ink-secondary">
              <li>
                <a
                  href="/llms.txt"
                  className="inline-flex items-center gap-2 hover:text-protocol hover:underline underline-offset-4"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-protocol" aria-hidden="true" />
                  /llms.txt
                </a>
                <span className="ml-2 text-ink-muted">— LLM index</span>
              </li>
              <li>
                <a
                  href="/llms-full.txt"
                  className="inline-flex items-center gap-2 hover:text-protocol hover:underline underline-offset-4"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-protocol" aria-hidden="true" />
                  /llms-full.txt
                </a>
                <span className="ml-2 text-ink-muted">— Full research corpus</span>
              </li>
              <li>
                <a
                  href="/.well-known/agent-pricing.json"
                  className="inline-flex items-center gap-2 hover:text-protocol hover:underline underline-offset-4"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-protocol" aria-hidden="true" />
                  /.well-known/agent-pricing.json
                </a>
                <span className="ml-2 text-ink-muted">— x402 schedule</span>
              </li>
              <li>
                <a
                  href="/api/mcp"
                  className="inline-flex items-center gap-2 hover:text-protocol hover:underline underline-offset-4"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-protocol" aria-hidden="true" />
                  /api/mcp
                </a>
                <span className="ml-2 text-ink-muted">— JSON-RPC 2.0 MCP server</span>
              </li>
              <li>
                <a
                  href="/feed.xml"
                  className="inline-flex items-center gap-2 hover:text-ink hover:underline underline-offset-4"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-ink-muted" aria-hidden="true" />
                  /feed.xml
                </a>
                <span className="ml-2 text-ink-muted">— Atom / RSS syndicate</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-hairline pt-6 text-xs text-ink-muted sm:flex-row sm:items-center">
          <p className="tabular-mono">
            © {new Date().getFullYear()} NITIKORN CHUMNANKUL · INDEPENDENT RESEARCH MONOGRAPHS
          </p>
          <p className="tabular-mono">
            NO ADTECH · NO TRACKING PIXELS · OPENALEX VERIFIED CITATIONS
          </p>
        </div>
      </div>
    </footer>
  );
}
