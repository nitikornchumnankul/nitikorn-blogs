"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowUpRight, Play } from "lucide-react";
import { MONOGRAPHS } from "@/data/monographs";
import { CHANNEL_VIDEOS } from "@/data/profile-and-channel";
import type { Monograph } from "@/types/research";

interface HeroCardFanProps {
  onSelectTab?: (tab: "monographs" | "labs" | "manifesto" | "track-record") => void;
  monographs?: Monograph[];
}

const FAN_TRANSITION = {
  type: "spring" as const,
  stiffness: 300,
  damping: 26,
};

export function HeroCardFan({ onSelectTab, monographs = MONOGRAPHS }: HeroCardFanProps) {
  const router = useRouter();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [fanHovered, setFanHovered] = useState(false);

  const flagship = monographs[0] || MONOGRAPHS[0];
  const featuredVideo = CHANNEL_VIDEOS[0];

  const handleCard2Click = () => {
    if (onSelectTab) {
      onSelectTab("labs");
      document.getElementById("recto-tabs-hub")?.scrollIntoView({ behavior: "smooth" });
    } else {
      router.push("/?tab=labs");
    }
  };

  const handleCard3Click = () => {
    if (onSelectTab) {
      onSelectTab("labs");
      window.setTimeout(() => {
        document.getElementById("labs-simulator")?.scrollIntoView({ behavior: "smooth" });
      }, 120);
    } else {
      router.push("/?tab=labs#labs-simulator");
    }
  };

  const restRotations = [-4.2, -1.4, 1.6, 4.4];
  const spreadOffsets = [-22, -7, 7, 22];

  const getMotionStyle = (idx: number) => {
    const isHovered = hoveredIdx === idx;
    const baseRotate = restRotations[idx];
    const spreadX = fanHovered ? spreadOffsets[idx] : 0;

    return {
      rotate: isHovered ? 0 : fanHovered ? baseRotate * 1.15 : baseRotate,
      x: spreadX,
      y: isHovered ? -14 : 0,
      scale: isHovered ? 1.025 : 1,
    };
  };

  return (
    <div
      className="relative py-4"
      onMouseEnter={() => setFanHovered(true)}
      onMouseLeave={() => {
        setFanHovered(false);
        setHoveredIdx(null);
      }}
    >
      {/* Desktop Fan / Mobile Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:flex lg:items-stretch lg:justify-center lg:gap-0">
        {/* Card 1: Flagship Monograph */}
        <motion.button
          type="button"
          onClick={() => router.push(`/monographs/${flagship?.slug || ""}`)}
          onMouseEnter={() => setHoveredIdx(0)}
          onMouseLeave={() => setHoveredIdx(null)}
          animate={getMotionStyle(0)}
          transition={FAN_TRANSITION}
          style={{ zIndex: hoveredIdx === 0 ? 30 : 10 }}
          className="group relative flex w-full flex-col justify-between border border-hairline border-t-2 border-t-editorial bg-surface p-4 text-left transition-colors hover:border-ink lg:w-[270px] lg:-mr-5"
        >
          <div>
            <div className="tabular-mono flex items-center justify-between text-[10px] uppercase tracking-[0.12em]">
              <span className="font-medium text-editorial">
                {flagship?.monographNumber || "MONOGRAPH 14"}
              </span>
              <span className="text-ink-muted">{flagship?.accessTier || "PRO"}</span>
            </div>
            <h3 className="font-serif mt-2 text-base font-medium leading-snug text-ink group-hover:underline decoration-editorial underline-offset-4">
              {flagship?.title || "Silicon Economics of Disaggregated Inference"}
            </h3>
          </div>

          {/* Architectural SVG Cluster Diagram */}
          <div className="my-3 border border-hairline bg-well p-2.5">
            <svg
              viewBox="0 0 220 74"
              className="h-auto w-full"
              role="img"
              aria-label="Disaggregated prefill and decode cluster architecture"
            >
              <rect
                x="6"
                y="12"
                width="60"
                height="48"
                fill="var(--bg-surface)"
                stroke="var(--accent-protocol)"
                strokeWidth="1.2"
              />
              <text
                x="36"
                y="32"
                textAnchor="middle"
                className="tabular-mono fill-[var(--ink-primary)] text-[8px]"
              >
                1P PREFILL
              </text>
              <text
                x="36"
                y="45"
                textAnchor="middle"
                className="tabular-mono fill-[var(--ink-muted)] text-[7px]"
              >
                Compute-Bound
              </text>

              {/* RDMA Fabric Bridge */}
              <line
                x1="66"
                y1="36"
                x2="132"
                y2="36"
                stroke="var(--accent-editorial)"
                strokeWidth="1.4"
                strokeDasharray="3 2"
              />
              <rect
                x="76"
                y="24"
                width="46"
                height="13"
                fill="var(--bg-canvas)"
                stroke="var(--border-hairline)"
              />
              <text
                x="99"
                y="33"
                textAnchor="middle"
                className="tabular-mono fill-[var(--accent-editorial)] text-[6.5px]"
              >
                KV RDMA
              </text>

              <rect
                x="132"
                y="8"
                width="82"
                height="56"
                fill="var(--bg-surface)"
                stroke="var(--ink-primary)"
                strokeWidth="1.2"
              />
              <text
                x="173"
                y="31"
                textAnchor="middle"
                className="tabular-mono fill-[var(--ink-primary)] text-[8px]"
              >
                3D DECODE
              </text>
              <text
                x="173"
                y="44"
                textAnchor="middle"
                className="tabular-mono fill-[var(--ink-muted)] text-[7px]"
              >
                HBM BW-Bound
              </text>
            </svg>
          </div>

          <div className="tabular-mono flex items-center justify-between text-[11px] text-ink-muted">
            <span>{flagship?.citations.length ?? 6} Verified Citations</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
          </div>
        </motion.button>

        {/* Card 2: Channel Breakdown */}
        <motion.button
          type="button"
          onClick={handleCard2Click}
          onMouseEnter={() => setHoveredIdx(1)}
          onMouseLeave={() => setHoveredIdx(null)}
          animate={getMotionStyle(1)}
          transition={FAN_TRANSITION}
          style={{ zIndex: hoveredIdx === 1 ? 30 : 12 }}
          className="group relative flex w-full flex-col justify-between border border-hairline border-t-2 border-t-ink bg-surface p-4 text-left transition-colors hover:border-ink lg:w-[270px] lg:-mr-5"
        >
          <div>
            <div className="tabular-mono flex items-center justify-between text-[10px] uppercase tracking-[0.12em]">
              <span className="inline-flex items-center gap-1 font-medium text-ink">
                <Play className="h-2.5 w-2.5 fill-current text-editorial" aria-hidden="true" />
                {featuredVideo?.duration || "14:20"}
              </span>
              <span className="text-ink-muted">VIDEO ESSAY</span>
            </div>
            <h3 className="font-serif mt-2 text-base font-medium leading-snug text-ink group-hover:underline underline-offset-4">
              {featuredVideo?.title || "Disaggregating Prefill & Decode on H100 vs GB200"}
            </h3>
          </div>

          {/* Typographic Video Plate (No clickbait) */}
          <div className="my-3 border border-hairline bg-well p-3">
            <div className="tabular-mono text-[10px] uppercase tracking-wider text-ink-muted">
              {featuredVideo?.category || "AI INFRASTRUCTURE"}
            </div>
            <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-ink-secondary">
              {featuredVideo?.thesisLine ||
                "Roofline arithmetic proving why mixing prefill and decode degrades P95 goodput."}
            </p>
          </div>

          <div className="tabular-mono flex items-center justify-between text-[11px] text-ink-muted">
            <span>{featuredVideo?.viewsLabel || "41.8K views"}</span>
            <span className="text-ink">Open Labs Tab →</span>
          </div>
        </motion.button>

        {/* Card 3: Interactive Benchmark */}
        <motion.button
          type="button"
          onClick={handleCard3Click}
          onMouseEnter={() => setHoveredIdx(2)}
          onMouseLeave={() => setHoveredIdx(null)}
          animate={getMotionStyle(2)}
          transition={FAN_TRANSITION}
          style={{ zIndex: hoveredIdx === 2 ? 30 : 14 }}
          className="group relative flex w-full flex-col justify-between border border-hairline border-t-2 border-t-protocol bg-surface p-4 text-left transition-colors hover:border-ink lg:w-[270px] lg:-mr-5"
        >
          <div>
            <div className="tabular-mono flex items-center justify-between text-[10px] uppercase tracking-[0.12em]">
              <span className="font-medium text-protocol">EXPLORABLE WIDGET</span>
              <span className="text-ink-muted">LIVE SVG</span>
            </div>
            <h3 className="font-serif mt-2 text-base font-medium leading-snug text-ink group-hover:underline decoration-protocol underline-offset-4">
              H100 vs B200 Prefill–Decode Simulator
            </h3>
          </div>

          {/* Minimalist SVG Roofline Spark */}
          <div className="my-3 border border-hairline bg-well p-2.5">
            <svg
              viewBox="0 0 220 74"
              className="h-auto w-full"
              role="img"
              aria-label="H100 versus B200 cost curve preview"
            >
              <line x1="16" y1="60" x2="206" y2="60" stroke="var(--border-hairline)" />
              <line x1="16" y1="36" x2="206" y2="36" stroke="var(--border-hairline)" strokeDasharray="2 2" />
              <path
                d="M 18 14 Q 72 22, 120 34 T 204 45"
                fill="none"
                stroke="var(--ink-muted)"
                strokeWidth="1.5"
                strokeDasharray="4 2"
              />
              <path
                d="M 18 24 Q 74 36, 124 47 T 204 54"
                fill="none"
                stroke="var(--accent-editorial)"
                strokeWidth="2"
              />
              <path
                d="M 18 42 Q 80 51, 134 55 T 204 58"
                fill="none"
                stroke="var(--accent-protocol)"
                strokeWidth="2"
              />
              <circle cx="124" cy="47" r="3" fill="var(--accent-editorial)" />
              <circle cx="124" cy="54" r="3" fill="var(--accent-protocol)" />
            </svg>
          </div>

          <div className="tabular-mono flex items-center justify-between text-[11px] text-ink-muted">
            <span>Batch · Context · HBM %</span>
            <span className="text-protocol">Launch Model →</span>
          </div>
        </motion.button>

        {/* Card 4: Machine Commerce */}
        <motion.button
          type="button"
          onClick={() => router.push("/agents")}
          onMouseEnter={() => setHoveredIdx(3)}
          onMouseLeave={() => setHoveredIdx(null)}
          animate={getMotionStyle(3)}
          transition={FAN_TRANSITION}
          style={{ zIndex: hoveredIdx === 3 ? 30 : 16 }}
          className="group relative flex w-full flex-col justify-between border border-hairline border-t-2 border-t-protocol bg-surface p-4 text-left transition-colors hover:border-ink lg:w-[270px]"
        >
          <div>
            <div className="tabular-mono flex items-center justify-between text-[10px] uppercase tracking-[0.12em]">
              <span className="inline-flex items-center gap-1.5 font-medium text-protocol">
                <span className="h-1.5 w-1.5 rounded-full bg-protocol" aria-hidden="true" />
                HTTP 402 / x402
              </span>
              <span className="text-ink-muted">$0.10–$0.15 USDC</span>
            </div>
            <h3 className="font-serif mt-2 text-base font-medium leading-snug text-ink group-hover:underline decoration-protocol underline-offset-4">
              Agentic Commerce &amp; MCP Research Endpoint
            </h3>
          </div>

          {/* Crisp SVG Protocol Handshake */}
          <div className="my-3 border border-hairline bg-well p-2.5">
            <svg
              viewBox="0 0 220 74"
              className="h-auto w-full"
              role="img"
              aria-label="HTTP 402 single-use nonce handshake"
            >
              <rect x="8" y="10" width="204" height="16" fill="var(--bg-surface)" stroke="var(--border-hairline)" />
              <text x="16" y="21" className="tabular-mono fill-[var(--ink-secondary)] text-[7.5px]">
                1. GET /api/v1/monographs/... → 402
              </text>

              <rect x="8" y="30" width="204" height="16" fill="var(--bg-surface)" stroke="var(--accent-protocol)" />
              <text x="16" y="41" className="tabular-mono fill-[var(--accent-protocol)] text-[7.5px]">
                2. X-PAYMENT (Base USDC + Nonce) → 200
              </text>

              <rect x="8" y="50" width="204" height="16" fill="var(--bg-surface)" stroke="var(--accent-editorial)" />
              <text x="16" y="61" className="tabular-mono fill-[var(--accent-editorial)] text-[7.5px]">
                3. Replay Same Nonce → 409 REPLAY_BLOCKED
              </text>
            </svg>
          </div>

          <div className="tabular-mono flex items-center justify-between text-[11px] text-ink-muted">
            <span>Base eip155:8453 · MCP</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-protocol" aria-hidden="true" />
          </div>
        </motion.button>
      </div>
    </div>
  );
}
