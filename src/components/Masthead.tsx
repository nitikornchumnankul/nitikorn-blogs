"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { PatronageModal } from "@/components/PatronageModal";

interface MastheadProps {
  onOpenPatronage?: () => void;
}

function formatZoneClock(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

export function Masthead({ onOpenPatronage }: MastheadProps) {
  const { theme, mounted, toggleTheme } = useTheme();
  const [now, setNow] = useState<Date | null>(null);
  const [tzMode, setTzMode] = useState<"SGT" | "EST">("SGT");
  const [internalModalOpen, setInternalModalOpen] = useState(false);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleSupportClick = () => {
    if (onOpenPatronage) {
      onOpenPatronage();
    } else {
      setInternalModalOpen(true);
    }
  };

  const sgtTime = now ? formatZoneClock(now, "Asia/Singapore") : "--:--:--";
  const estTime = now ? formatZoneClock(now, "America/New_York") : "--:--:--";

  return (
    <>
      <header className="sticky top-0 z-40 h-16 border-b border-hairline bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Masthead Wordmark */}
          <Link href="/" className="group flex items-baseline gap-3">
            <span className="font-serif text-lg font-semibold tracking-[0.22em] text-ink uppercase">
              NITIKORN
            </span>
            <span className="tabular-mono hidden text-[10px] uppercase tracking-[0.16em] text-ink-muted sm:inline">
              INDEPENDENT RESEARCH
            </span>
          </Link>

          {/* Center/Right: Status Pill + Live Dual Clock + Quiet Nav + Theme + Patronage */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Status Pill */}
            <div className="hidden items-center gap-2 border border-hairline bg-surface px-2.5 py-1 xl:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-patron" aria-hidden="true" />
              <span className="tabular-mono text-[11px] text-ink-secondary">
                Accepting Patrons · Q1 2027
              </span>
            </div>

            {/* Live Dual Clock (SGT / EST) */}
            <button
              type="button"
              onClick={() => setTzMode((m) => (m === "SGT" ? "EST" : "SGT"))}
              title="Click to toggle primary SGT / EST lab clock"
              className="tabular-mono hidden items-center gap-2 border border-hairline bg-well px-2.5 py-1 text-[11px] text-ink-secondary transition-colors hover:border-ink hover:text-ink lg:inline-flex"
            >
              <span className={tzMode === "SGT" ? "font-medium text-ink" : "text-ink-muted"}>
                SGT {sgtTime}
              </span>
              <span className="text-hairline">|</span>
              <span className={tzMode === "EST" ? "font-medium text-ink" : "text-ink-muted"}>
                EST {estTime}
              </span>
            </button>

            {/* Quiet Navigation Links */}
            <nav aria-label="Primary navigation" className="flex items-center gap-3 sm:gap-4">
              <Link
                href="/?tab=monographs"
                className="text-xs font-medium text-ink-secondary transition-colors hover:text-ink"
              >
                Monographs
              </Link>
              <Link
                href="/agents"
                className="tabular-mono text-xs font-medium text-protocol transition-colors hover:underline underline-offset-4"
              >
                402 / MCP
              </Link>
            </nav>

            {/* Light / Dark Archival Paper Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                mounted && theme === "dark"
                  ? "Switch to Archival Paper light mode"
                  : "Switch to Nocturnal Ink dark mode"
              }
              className="flex h-8 w-8 items-center justify-center border border-hairline bg-surface text-ink-secondary transition-colors hover:border-ink hover:text-ink"
            >
              {mounted && theme === "dark" ? (
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            {/* Support Research Hairline CTA */}
            <button
              type="button"
              onClick={handleSupportClick}
              className="tabular-mono border border-ink bg-surface px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:bg-ink hover:text-canvas"
            >
              Support Research
            </button>
          </div>
        </div>
      </header>

      {!onOpenPatronage && (
        <PatronageModal
          open={internalModalOpen}
          onClose={() => setInternalModalOpen(false)}
        />
      )}
    </>
  );
}
