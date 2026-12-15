import React from "react";
import Link from "next/link";
import { Masthead } from "@/components/Masthead";
import { FooterColophon } from "@/components/FooterColophon";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <Masthead />

      <main className="mx-auto flex w-full max-w-[1360px] flex-1 items-center justify-center px-4 py-20 sm:px-6 lg:px-8">
        <div className="w-full max-w-xl border border-hairline border-t-2 border-t-editorial bg-surface p-8 text-center">
          <div className="tabular-mono text-xs uppercase tracking-[0.16em] text-editorial">
            HTTP 404 · ARCHIVAL RECORD NOT FOUND
          </div>
          <h1 className="font-serif mt-3 text-3xl font-medium text-ink sm:text-4xl">
            Monograph or Endpoint Unavailable
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
            The requested monograph slug or archive route does not exist in the current NITIKORN
            index. Consult the editorial ledger or machine-readable{" "}
            <code className="tabular-mono text-protocol">/llms.txt</code> directory.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="tabular-mono border border-ink bg-ink px-4 py-2 text-xs font-medium text-canvas hover:opacity-90"
            >
              Return to Archive
            </Link>
            <Link
              href="/agents"
              className="tabular-mono border border-protocol bg-surface px-4 py-2 text-xs font-medium text-protocol hover:bg-protocol hover:text-white transition-colors"
            >
              Open 402 / MCP Hub
            </Link>
          </div>
        </div>
      </main>

      <FooterColophon />
    </div>
  );
}
