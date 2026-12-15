"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { SlidersHorizontal } from "lucide-react";

interface InteractiveInferenceChartProps {
  compact?: boolean;
  sourcePath?: string;
  className?: string;
}

interface PointMetrics {
  batch: number;
  h100DecodeUsdPerM: number;
  b200DecodeUsdPerM: number;
  h100PrefillUsdPerM: number;
  b200PrefillUsdPerM: number;
}

const BATCH_STEPS = [1, 2, 4, 8, 16, 32, 64, 96, 128];

/**
 * First-principles roofline approximation for 8xH100 SXM vs 8xB200 HGX
 * serving a 70B-class FP8 model with disaggregated prefill/decode pools.
 */
function computeEconomics(
  batchSize: number,
  contextLength: number,
  hbmUtilPct: number
): Omit<PointMetrics, "batch"> {
  const util = Math.max(0.25, Math.min(0.95, hbmUtilPct / 100));
  const ctxFactor = contextLength / 8192; // Normalized to 8k context

  // Cluster hourly rental rates (USD/hr)
  const h100Hourly = 24.0;
  const b200Hourly = 36.0;

  // Effective aggregate bandwidth & compute scaling
  const h100DecodeTokPerSec =
    (1280 * util * Math.pow(batchSize, 0.72)) / (1 + 0.34 * Math.log2(Math.max(1, ctxFactor)));
  const b200DecodeTokPerSec =
    (3150 * util * Math.pow(batchSize, 0.76)) / (1 + 0.24 * Math.log2(Math.max(1, ctxFactor)));

  // Prefill is largely compute-bound until very long contexts
  const h100PrefillTokPerSec =
    (14500 * (0.65 + 0.35 * util) * Math.pow(batchSize, 0.42)) /
    (1 + 0.14 * Math.max(0, ctxFactor - 1));
  const b200PrefillTokPerSec =
    (34000 * (0.65 + 0.35 * util) * Math.pow(batchSize, 0.45)) /
    (1 + 0.10 * Math.max(0, ctxFactor - 1));

  const toUsdPerMillion = (hourly: number, tokPerSec: number) =>
    (hourly / 3600 / Math.max(1, tokPerSec)) * 1_000_000;

  return {
    h100DecodeUsdPerM: toUsdPerMillion(h100Hourly, h100DecodeTokPerSec),
    b200DecodeUsdPerM: toUsdPerMillion(b200Hourly, b200DecodeTokPerSec),
    h100PrefillUsdPerM: toUsdPerMillion(h100Hourly, h100PrefillTokPerSec),
    b200PrefillUsdPerM: toUsdPerMillion(b200Hourly, b200PrefillTokPerSec),
  };
}

function buildSvgPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  return points
    .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");
}

export function InteractiveInferenceChart({
  compact = false,
  sourcePath = "/",
  className = "",
}: InteractiveInferenceChartProps) {
  const [batchSize, setBatchSize] = useState<number>(32);
  const [contextLength, setContextLength] = useState<number>(16384);
  const [hbmUtil, setHbmUtil] = useState<number>(68);
  const hasInteracted = useRef(false);

  // Debounced analytics event on user slider interaction
  useEffect(() => {
    if (!hasInteracted.current) return;
    const timer = window.setTimeout(() => {
      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "widget_interact",
          path: sourcePath,
          label: `inference-sim:b=${batchSize},ctx=${contextLength},hbm=${hbmUtil}`,
        }),
      }).catch(() => {
        // Non-blocking telemetry
      });
    }, 650);

    return () => window.clearTimeout(timer);
  }, [batchSize, contextLength, hbmUtil, sourcePath]);

  const series = useMemo<PointMetrics[]>(() => {
    return BATCH_STEPS.map((b) => ({
      batch: b,
      ...computeEconomics(b, contextLength, hbmUtil),
    }));
  }, [contextLength, hbmUtil]);

  const current = useMemo(
    () => computeEconomics(batchSize, contextLength, hbmUtil),
    [batchSize, contextLength, hbmUtil]
  );

  // Compute blended savings (disaggregated 4:1 input:output ratio on B200 vs unified H100 baseline)
  const unifiedH100Blended = 0.8 * current.h100PrefillUsdPerM + 0.2 * current.h100DecodeUsdPerM;
  const disaggB200Blended = 0.8 * current.b200PrefillUsdPerM + 0.2 * current.b200DecodeUsdPerM;
  const savingsPct = Math.max(
    0,
    ((unifiedH100Blended - disaggB200Blended) / Math.max(0.001, unifiedH100Blended)) * 100
  );

  // Approximate KV cache footprint per request for 70B GQA FP8 (~0.32 MB/token)
  const kvPerReqGb = ((contextLength * 0.32) / 1024).toFixed(2);

  // SVG dimensions
  const width = 680;
  const height = compact ? 225 : 265;
  const pad = { top: 20, right: 24, bottom: 36, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  // Log scale for X (batch 1..128)
  const xScale = (b: number) => {
    const t = Math.log2(Math.max(1, b)) / Math.log2(128);
    return pad.left + t * plotW;
  };

  // Max Y capped cleanly for readability
  const rawMaxY = Math.max(...series.map((s) => s.h100DecodeUsdPerM));
  const maxY = Math.max(0.5, Math.ceil(rawMaxY * 2) / 2);

  const yScale = (val: number) => {
    const clamped = Math.min(maxY, Math.max(0, val));
    return pad.top + plotH - (clamped / maxY) * plotH;
  };

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Number((f * maxY).toFixed(2)));
  const activeX = xScale(batchSize);

  const h100DecodePath = buildSvgPath(
    series.map((s) => ({ x: xScale(s.batch), y: yScale(s.h100DecodeUsdPerM) }))
  );
  const b200DecodePath = buildSvgPath(
    series.map((s) => ({ x: xScale(s.batch), y: yScale(s.b200DecodeUsdPerM) }))
  );
  const h100PrefillPath = buildSvgPath(
    series.map((s) => ({ x: xScale(s.batch), y: yScale(s.h100PrefillUsdPerM) }))
  );
  const b200PrefillPath = buildSvgPath(
    series.map((s) => ({ x: xScale(s.batch), y: yScale(s.b200PrefillUsdPerM) }))
  );

  return (
    <section
      aria-label="Interactive H100 vs B200 Prefill-Decode Economics Simulator"
      className={`border border-hairline bg-surface ${className}`}
    >
      {/* Header strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-well px-4 py-2.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-protocol" aria-hidden="true" />
          <span className="tabular-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink">
            FIG. 1 · H100 SXM5 vs. B200 HGX — DISAGGREGATED ROOFLINE SIMULATOR
          </span>
        </div>
        <span className="tabular-mono text-[11px] text-ink-muted">
          70B FP8 · $/M TOKENS (LOWER IS BETTER)
        </span>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-4 border-b border-hairline px-4 py-3.5 sm:grid-cols-3">
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <label htmlFor="sim-batch" className="tabular-mono text-[11px] uppercase tracking-wider text-ink-secondary">
              Batch Size
            </label>
            <span className="tabular-mono text-xs font-medium text-ink">{batchSize} seqs</span>
          </div>
          <input
            id="sim-batch"
            type="range"
            min={1}
            max={128}
            step={1}
            value={batchSize}
            onChange={(e) => {
              hasInteracted.current = true;
              setBatchSize(Number(e.target.value));
            }}
            className="h-1.5 w-full cursor-pointer appearance-none bg-hairline accent-[var(--accent-protocol)]"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <label htmlFor="sim-ctx" className="tabular-mono text-[11px] uppercase tracking-wider text-ink-secondary">
              Context Length
            </label>
            <span className="tabular-mono text-xs font-medium text-ink">
              {(contextLength / 1024).toFixed(0)}k tok
            </span>
          </div>
          <input
            id="sim-ctx"
            type="range"
            min={2048}
            max={131072}
            step={2048}
            value={contextLength}
            onChange={(e) => {
              hasInteracted.current = true;
              setContextLength(Number(e.target.value));
            }}
            className="h-1.5 w-full cursor-pointer appearance-none bg-hairline accent-[var(--accent-editorial)]"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <label htmlFor="sim-hbm" className="tabular-mono text-[11px] uppercase tracking-wider text-ink-secondary">
              HBM Utilization
            </label>
            <span className="tabular-mono text-xs font-medium text-ink">{hbmUtil}%</span>
          </div>
          <input
            id="sim-hbm"
            type="range"
            min={35}
            max={92}
            step={1}
            value={hbmUtil}
            onChange={(e) => {
              hasInteracted.current = true;
              setHbmUtil(Number(e.target.value));
            }}
            className="h-1.5 w-full cursor-pointer appearance-none bg-hairline accent-[var(--accent-protocol)]"
          />
        </div>
      </div>

      {/* Tufte-style SVG Plot */}
      <div className="px-3 pt-3 pb-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full select-none overflow-hidden"
          role="img"
          aria-label="Prefill and decode token cost curves comparing H100 and B200"
        >
          {/* Horizontal hairline grid ticks */}
          {yTicks.map((tick) => {
            const y = yScale(tick);
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="var(--border-hairline)"
                  strokeWidth={1}
                  strokeDasharray={tick === 0 ? undefined : "2 3"}
                />
                <text
                  x={pad.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="tabular-mono fill-[var(--ink-muted)] text-[10px]"
                >
                  ${tick.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* X-axis labels */}
          {[1, 4, 16, 32, 64, 128].map((b) => {
            const x = xScale(b);
            return (
              <g key={b}>
                <line
                  x1={x}
                  y1={pad.top + plotH}
                  x2={x}
                  y2={pad.top + plotH + 4}
                  stroke="var(--ink-muted)"
                  strokeWidth={1}
                />
                <text
                  x={x}
                  y={pad.top + plotH + 17}
                  textAnchor="middle"
                  className="tabular-mono fill-[var(--ink-muted)] text-[10px]"
                >
                  B={b}
                </text>
              </g>
            );
          })}

          {/* Active Batch vertical guide */}
          <line
            x1={activeX}
            y1={pad.top}
            x2={activeX}
            y2={pad.top + plotH}
            stroke="var(--ink-primary)"
            strokeWidth={1}
            strokeOpacity={0.35}
          />

          {/* Curves */}
          <path
            d={h100DecodePath}
            fill="none"
            stroke="var(--ink-muted)"
            strokeWidth={1.6}
            strokeDasharray="4 3"
          />
          <path
            d={b200DecodePath}
            fill="none"
            stroke="var(--accent-editorial)"
            strokeWidth={2}
          />
          <path
            d={h100PrefillPath}
            fill="none"
            stroke="var(--ink-secondary)"
            strokeWidth={1.4}
            strokeDasharray="2 2"
          />
          <path
            d={b200PrefillPath}
            fill="none"
            stroke="var(--accent-protocol)"
            strokeWidth={2}
          />

          {/* Active Operating Points */}
          <circle
            cx={activeX}
            cy={yScale(current.h100DecodeUsdPerM)}
            r={3.5}
            fill="var(--bg-surface)"
            stroke="var(--ink-muted)"
            strokeWidth={1.75}
          />
          <circle
            cx={activeX}
            cy={yScale(current.b200DecodeUsdPerM)}
            r={4}
            fill="var(--accent-editorial)"
          />
          <circle
            cx={activeX}
            cy={yScale(current.b200PrefillUsdPerM)}
            r={4}
            fill="var(--accent-protocol)"
          />
        </svg>

        {/* Legend */}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-2 pt-2.5 pb-1">
          <div className="flex flex-wrap items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1.5 text-ink-muted">
              <span className="inline-block h-[2px] w-4 border-t-2 border-dashed border-ink-muted" />
              <span className="tabular-mono">H100 Decode</span>
            </span>
            <span className="flex items-center gap-1.5 text-ink">
              <span className="inline-block h-[2px] w-4 bg-editorial" />
              <span className="tabular-mono">B200 Decode</span>
            </span>
            <span className="flex items-center gap-1.5 text-ink-secondary">
              <span className="inline-block h-[2px] w-4 border-t-2 border-dotted border-ink-secondary" />
              <span className="tabular-mono">H100 Prefill</span>
            </span>
            <span className="flex items-center gap-1.5 text-ink">
              <span className="inline-block h-[2px] w-4 bg-protocol" />
              <span className="tabular-mono">B200 Prefill</span>
            </span>
          </div>
          <span className="tabular-mono text-[10px] text-ink-muted">
            Log₂ Batch Axis · 8×GPU Node
          </span>
        </div>
      </div>

      {/* Tabular-mono readout strip */}
      <div className="grid grid-cols-2 border-t border-hairline bg-well sm:grid-cols-5">
        <div className="border-r border-b border-hairline px-3.5 py-2.5 sm:border-b-0">
          <div className="tabular-mono text-[10px] uppercase tracking-wider text-ink-muted">
            H100 Decode
          </div>
          <div className="tabular-mono mt-0.5 text-sm font-medium text-ink">
            ${current.h100DecodeUsdPerM.toFixed(3)}
            <span className="text-[11px] text-ink-muted">/M</span>
          </div>
        </div>

        <div className="border-b border-hairline px-3.5 py-2.5 sm:border-r sm:border-b-0">
          <div className="tabular-mono text-[10px] uppercase tracking-wider text-editorial">
            B200 Decode
          </div>
          <div className="tabular-mono mt-0.5 text-sm font-medium text-ink">
            ${current.b200DecodeUsdPerM.toFixed(3)}
            <span className="text-[11px] text-ink-muted">/M</span>
          </div>
        </div>

        <div className="border-r border-hairline px-3.5 py-2.5">
          <div className="tabular-mono text-[10px] uppercase tracking-wider text-protocol">
            B200 Prefill
          </div>
          <div className="tabular-mono mt-0.5 text-sm font-medium text-ink">
            ${current.b200PrefillUsdPerM.toFixed(4)}
            <span className="text-[11px] text-ink-muted">/M</span>
          </div>
        </div>

        <div className="border-r border-hairline px-3.5 py-2.5">
          <div className="tabular-mono text-[10px] uppercase tracking-wider text-ink-muted">
            KV / Request
          </div>
          <div className="tabular-mono mt-0.5 text-sm font-medium text-ink">
            {kvPerReqGb} <span className="text-[11px] text-ink-muted">GB</span>
          </div>
        </div>

        <div className="col-span-2 border-t border-hairline px-3.5 py-2.5 sm:col-span-1 sm:border-t-0">
          <div className="tabular-mono text-[10px] uppercase tracking-wider text-ink-muted">
            Disagg. Gain
          </div>
          <div className="tabular-mono mt-0.5 text-sm font-medium text-protocol">
            -{savingsPct.toFixed(1)}%{" "}
            <span className="text-[11px] text-ink-muted">cost</span>
          </div>
        </div>
      </div>
    </section>
  );
}
