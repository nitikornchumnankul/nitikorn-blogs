"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Lock, RotateCcw, ShieldAlert, Terminal } from "lucide-react";
import { MONOGRAPHS } from "@/data/monographs";
import { DATASETS } from "@/data/datasets";
import type { Monograph, X402Challenge, X402PaymentProof } from "@/types/research";

interface Agent402SimulatorProps {
  defaultSlug?: string;
  className?: string;
  monographs?: Monograph[];
}

interface ResourceOption {
  key: string;
  kind: "monograph" | "dataset";
  id: string;
  label: string;
  endpoint: string;
  priceUsdc: string;
}

interface StepLog {
  step: 1 | 2 | 3;
  status: number;
  statusText: string;
  timestamp: string;
  summary: string;
}

function parseChallengeFromResponse(
  headerVal: string | null,
  bodyJson: Record<string, unknown> | null
): X402Challenge | null {
  if (headerVal) {
    try {
      const trimmed = headerVal.trim();
      const jsonStr = trimmed.startsWith("{") ? trimmed : atob(trimmed);
      return JSON.parse(jsonStr) as X402Challenge;
    } catch {
      // Fallback to JSON body
    }
  }
  if (bodyJson && typeof bodyJson === "object" && "challenge" in bodyJson) {
    return bodyJson.challenge as X402Challenge;
  }
  return null;
}

export function Agent402Simulator({
  defaultSlug,
  className = "",
  monographs = MONOGRAPHS,
}: Agent402SimulatorProps) {
  const options = useMemo<ResourceOption[]>(() => {
    const mOpts: ResourceOption[] = monographs.map((m) => ({
      key: `monograph:${m.slug}`,
      kind: "monograph",
      id: m.slug,
      label: `${m.monographNumber} · ${m.title.slice(0, 48)}${m.title.length > 48 ? "…" : ""}`,
      endpoint: `/api/v1/monographs/${m.slug}`,
      priceUsdc: m.aiPriceUsdc,
    }));
    const dOpts: ResourceOption[] = DATASETS.map((d) => ({
      key: `dataset:${d.id}`,
      kind: "dataset",
      id: d.id,
      label: `DATASET · ${d.title.slice(0, 44)}${d.title.length > 44 ? "…" : ""}`,
      endpoint: `/api/v1/datasets/${d.id}`,
      priceUsdc: d.aiPriceUsdc,
    }));
    return [...mOpts, ...dOpts];
  }, [monographs]);

  const initialKey = useMemo(() => {
    if (defaultSlug) {
      const match = options.find((o) => o.kind === "monograph" && o.id === defaultSlug);
      if (match) return match.key;
    }
    const firstPro = monographs.find((m) => m.accessTier === "PRO");
    return firstPro ? `monograph:${firstPro.slug}` : options[0]?.key || "";
  }, [defaultSlug, monographs, options]);

  const [selectedKey, setSelectedKey] = useState<string>(initialKey);
  const [loadingStep, setLoadingStep] = useState<1 | 2 | 3 | null>(null);
  const [challenge, setChallenge] = useState<X402Challenge | null>(null);
  const [encodedProof, setEncodedProof] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Record<string, unknown> | null>(null);
  const [unlockedPreview, setUnlockedPreview] = useState<string | null>(null);
  const [replayResponse, setReplayResponse] = useState<{
    status: number;
    code?: string;
    error?: string;
  } | null>(null);
  const [logs, setLogs] = useState<StepLog[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedOption = options.find((o) => o.key === selectedKey) || options[0];

  const resetSession = (nextKey?: string) => {
    if (nextKey) setSelectedKey(nextKey);
    setChallenge(null);
    setEncodedProof(null);
    setReceipt(null);
    setUnlockedPreview(null);
    setReplayResponse(null);
    setLogs([]);
    setErrorMsg(null);
  };

  const handleStep1 = async () => {
    if (!selectedOption) return;
    setLoadingStep(1);
    setErrorMsg(null);
    setChallenge(null);
    setEncodedProof(null);
    setReceipt(null);
    setUnlockedPreview(null);
    setReplayResponse(null);

    try {
      const res = await fetch(selectedOption.endpoint, { cache: "no-store" });
      const rawHeader = res.headers.get("X-Payment-Required");
      const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      const parsedChallenge = parseChallengeFromResponse(rawHeader, body);

      if (!parsedChallenge) {
        setErrorMsg(`Unexpected response (${res.status}) without x402 challenge payload.`);
        return;
      }

      setChallenge(parsedChallenge);
      setLogs((prev) => [
        ...prev,
        {
          step: 1,
          status: res.status,
          statusText: res.statusText || "Payment Required",
          timestamp: new Date().toISOString(),
          summary: `Issued nonce ${parsedChallenge.nonce.slice(0, 12)}… bound to ${parsedChallenge.contentHash.slice(0, 18)}…`,
        },
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Network error during Step 1");
    } finally {
      setLoadingStep(null);
    }
  };

  const handleStep2 = async () => {
    if (!selectedOption || !challenge) return;
    setLoadingStep(2);
    setErrorMsg(null);

    try {
      const proof: X402PaymentProof = {
        x402Version: challenge.x402Version || 1,
        scheme: "exact",
        network: challenge.network,
        nonce: challenge.nonce,
        resource: challenge.resource,
        contentHash: challenge.contentHash,
        payer: "0xDemoAgent84530000000000000000000000000402",
        amountUsdc: challenge.priceUsd,
        signature: `0xdemo_eip712_sig_${challenge.nonce.slice(0, 16)}`,
        mode: "demo",
      };

      const base64Proof = btoa(JSON.stringify(proof));
      setEncodedProof(base64Proof);

      const res = await fetch(selectedOption.endpoint, {
        cache: "no-store",
        headers: {
          "X-PAYMENT": base64Proof,
        },
      });

      const receiptHeader = res.headers.get("X-Payment-Receipt");
      const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;

      if (!res.ok) {
        setErrorMsg(
          `Settlement failed (${res.status}): ${
            (body?.error as string) || "Verification rejected"
          }`
        );
        return;
      }

      const parsedReceipt = receiptHeader
        ? (JSON.parse(receiptHeader) as Record<string, unknown>)
        : ((body?.receipt as Record<string, unknown>) ?? null);
      setReceipt(parsedReceipt);

      if (selectedOption.kind === "monograph" && typeof body?.markdown === "string") {
        setUnlockedPreview(body.markdown);
      } else if (selectedOption.kind === "dataset" && body) {
        const rows = Array.isArray(body.rows) ? body.rows.slice(0, 4) : [];
        setUnlockedPreview(
          JSON.stringify(
            {
              id: body.id,
              rowCount: body.rowCount,
              contentHash: body.contentHash,
              sampleRows: rows,
            },
            null,
            2
          )
        );
      }

      setLogs((prev) => [
        ...prev,
        {
          step: 2,
          status: res.status,
          statusText: "OK · Settled",
          timestamp: new Date().toISOString(),
          summary: `Settled $${challenge.priceUsd} USDC · Receipt ${(parsedReceipt?.receiptId as string) || "verified"}`,
        },
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Network error during Step 2");
    } finally {
      setLoadingStep(null);
    }
  };

  const handleStep3Replay = async () => {
    if (!selectedOption || !encodedProof) return;
    setLoadingStep(3);
    setErrorMsg(null);

    try {
      const res = await fetch(selectedOption.endpoint, {
        cache: "no-store",
        headers: {
          "X-PAYMENT": encodedProof,
        },
      });

      const body = (await res.json().catch(() => null)) as {
        code?: string;
        error?: string;
      } | null;

      setReplayResponse({
        status: res.status,
        code: body?.code || (res.status === 409 ? "REPLAY_BLOCKED" : undefined),
        error: body?.error || res.statusText,
      });

      setLogs((prev) => [
        ...prev,
        {
          step: 3,
          status: res.status,
          statusText: body?.code || "Conflict",
          timestamp: new Date().toISOString(),
          summary: body?.error || "Duplicate nonce settlement blocked",
        },
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Network error during Step 3");
    } finally {
      setLoadingStep(null);
    }
  };

  return (
    <section
      aria-label="Live HTTP 402 / x402 Protocol Simulator"
      className={`border border-hairline bg-surface ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-well px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-protocol" aria-hidden="true" />
          <span className="tabular-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink">
            LIVE HTTP 402 / x402 PROTOCOL CONSOLE
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="tabular-mono text-[11px] text-ink-muted">
            LIVE BACKEND · NONCE + SHA-256 BOUND
          </span>
          <button
            type="button"
            onClick={() => resetSession()}
            className="tabular-mono inline-flex items-center gap-1 border border-hairline bg-surface px-2.5 py-1 text-[11px] text-ink-secondary hover:border-ink hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {/* Resource Selector + 3-Step Controls */}
      <div className="border-b border-hairline p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <div className="flex-1">
            <label
              htmlFor="x402-resource-select"
              className="tabular-mono mb-1.5 block text-[11px] uppercase tracking-wider text-ink-muted"
            >
              Target Resource Endpoint
            </label>
            <select
              id="x402-resource-select"
              value={selectedKey}
              onChange={(e) => resetSession(e.target.value)}
              className="tabular-mono w-full border border-hairline bg-canvas px-3 py-2 text-xs text-ink focus:border-protocol focus:outline-none"
            >
              {options.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label} (${opt.priceUsdc} USDC)
                </option>
              ))}
            </select>
          </div>
          {selectedOption && (
            <div className="tabular-mono border border-hairline bg-well px-3 py-2 text-xs text-ink-secondary">
              GET {selectedOption.endpoint} ·{" "}
              <span className="font-medium text-protocol">${selectedOption.priceUsdc} USDC</span>
            </div>
          )}
        </div>

        {/* 3 Step Buttons */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-3">
          <button
            type="button"
            onClick={handleStep1}
            disabled={loadingStep !== null}
            className="tabular-mono flex items-center justify-between border border-ink bg-surface px-3.5 py-2.5 text-left text-xs font-medium text-ink transition-colors hover:bg-well disabled:opacity-50"
          >
            <span>1. Request Without Payment (GET)</span>
            <Lock className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleStep2}
            disabled={!challenge || Boolean(receipt) || loadingStep !== null}
            className="tabular-mono flex items-center justify-between border border-protocol bg-protocol px-3.5 py-2.5 text-left text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>2. Sign &amp; Pay x402 Demo</span>
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleStep3Replay}
            disabled={!encodedProof || loadingStep !== null}
            className="tabular-mono flex items-center justify-between border border-editorial bg-surface px-3.5 py-2.5 text-left text-xs font-medium text-editorial transition-colors hover:bg-editorial/5 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>3. Replay Same Nonce (Security Test)</span>
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {errorMsg && (
          <div className="tabular-mono mt-3 border border-editorial bg-editorial/5 px-3 py-2 text-xs text-editorial">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Live Response Inspector */}
      <div className="grid grid-cols-1 divide-y divide-hairline lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {/* Left: Challenge & Replay Status */}
        <div className="p-4">
          <div className="tabular-mono mb-2 flex items-center justify-between text-[11px] uppercase tracking-wider text-ink-muted">
            <span>X-Payment-Required &amp; Guard Trace</span>
            {logs.length > 0 && (
              <span>{logs.length} HTTP call{logs.length > 1 ? "s" : ""}</span>
            )}
          </div>

          {!challenge ? (
            <div className="border border-dashed border-hairline bg-well/60 p-4 text-xs text-ink-muted">
              Click <span className="tabular-mono text-ink">1. Request Without Payment</span> to
              receive a cryptographic single-use HTTP 402 challenge from the backend.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="border border-hairline bg-well p-3">
                <div className="tabular-mono mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-ink">402 PAYMENT REQUIRED</span>
                  <span className="text-protocol">{challenge.network} · USDC</span>
                </div>
                <pre className="tabular-mono overflow-x-auto text-[11px] leading-relaxed text-ink-secondary">
                  {JSON.stringify(
                    {
                      network: challenge.network,
                      asset: challenge.asset,
                      priceUsd: challenge.priceUsd,
                      maxAmountRequired: challenge.maxAmountRequired,
                      nonce: challenge.nonce,
                      contentHash: challenge.contentHash,
                      payTo: challenge.payTo,
                      expiresAt: challenge.expiresAt,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>

              {replayResponse && (
                <div className="border border-editorial bg-editorial/5 p-3">
                  <div className="tabular-mono flex items-center justify-between text-xs font-medium text-editorial">
                    <span>
                      {replayResponse.status} CONFLICT — {replayResponse.code || "REPLAY_BLOCKED"}
                    </span>
                    <span>ANTI-REPLAY PASSED</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">{replayResponse.error}</p>
                </div>
              )}

              {logs.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {logs.map((entry, idx) => (
                    <div
                      key={`${entry.step}-${idx}`}
                      className="tabular-mono flex items-start justify-between gap-2 border-t border-hairline pt-1.5 text-[11px]"
                    >
                      <span
                        className={
                          entry.status === 200
                            ? "text-protocol"
                            : entry.status === 409
                              ? "text-editorial"
                              : "text-ink"
                        }
                      >
                        [{entry.status}] Step {entry.step}
                      </span>
                      <span className="flex-1 text-ink-secondary">{entry.summary}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Receipt & Unlocked Payload */}
        <div className="p-4">
          <div className="tabular-mono mb-2 flex items-center justify-between text-[11px] uppercase tracking-wider text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Terminal className="h-3 w-3" aria-hidden="true" />
              X-Payment-Receipt &amp; Unlocked Payload
            </span>
            {receipt && <span className="text-protocol">200 OK · VERIFIED</span>}
          </div>

          {!receipt ? (
            <div className="border border-dashed border-hairline bg-well/60 p-4 text-xs text-ink-muted">
              Once Step 2 settles the single-use proof, the server returns{" "}
              <span className="tabular-mono text-ink">X-Payment-Receipt</span> and delivers the
              full Markdown monograph or structured JSON dataset.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="border border-protocol/40 bg-protocol/5 p-3">
                <pre className="tabular-mono overflow-x-auto text-[11px] leading-relaxed text-ink">
                  {JSON.stringify(receipt, null, 2)}
                </pre>
              </div>

              {unlockedPreview && (
                <div className="border border-hairline bg-well p-3">
                  <div className="tabular-mono mb-1.5 text-[10px] uppercase tracking-wider text-ink-muted">
                    Unlocked Content Preview (First 1,100 chars)
                  </div>
                  <pre className="tabular-mono max-h-56 overflow-auto whitespace-pre-wrap text-[11px] leading-relaxed text-ink-secondary">
                    {unlockedPreview.slice(0, 1100)}
                    {unlockedPreview.length > 1100 ? "\n\n... [truncated in console preview]" : ""}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function McpToolTester({ monographs = MONOGRAPHS }: { monographs?: Monograph[] }) {
  const [method, setMethod] = useState<"tools/list" | "tools/call">("tools/list");
  const [toolName, setToolName] = useState<
    | "search_research_index"
    | "get_monograph_abstract"
    | "purchase_full_monograph"
    | "query_benchmark_dataset"
  >("search_research_index");
  const [argInput, setArgInput] = useState<string>("disaggregated");
  const [loading, setLoading] = useState(false);
  const [responseJson, setResponseJson] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const firstSlug = monographs[0]?.slug || "silicon-economics-disaggregated-inference";
  const firstDatasetId = DATASETS[0]?.id || "inference-cluster-tco-2026";

  const handleInvoke = async () => {
    setLoading(true);
    setErrorMsg(null);

    let rpcBody: Record<string, unknown>;
    if (method === "tools/list") {
      rpcBody = { jsonrpc: "2.0", id: 1, method: "tools/list" };
    } else {
      let args: Record<string, unknown> = {};
      if (toolName === "search_research_index") {
        args = { query: argInput.trim() };
      } else if (
        toolName === "get_monograph_abstract" ||
        toolName === "purchase_full_monograph"
      ) {
        args = { slug: argInput.trim() || firstSlug };
      } else if (toolName === "query_benchmark_dataset") {
        args = { id: argInput.trim() || firstDatasetId, format: "json" };
      }

      rpcBody = {
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: { name: toolName, arguments: args },
      };
    }

    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rpcBody),
      });
      const data = await res.json();
      setResponseJson(JSON.stringify(data, null, 2));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to invoke /api/mcp");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="Interactive MCP JSON-RPC 2.0 Tool Tester"
      className="border border-hairline bg-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-well px-4 py-3">
        <div className="flex items-center gap-2">
          <Terminal className="h-3.5 w-3.5 text-protocol" aria-hidden="true" />
          <span className="tabular-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink">
            MODEL CONTEXT PROTOCOL (MCP) · JSON-RPC 2.0 INSPECTOR
          </span>
        </div>
        <span className="tabular-mono text-[11px] text-ink-muted">POST /api/mcp</span>
      </div>

      <div className="grid grid-cols-1 gap-4 border-b border-hairline p-4 md:grid-cols-12">
        <div className="md:col-span-3">
          <label
            htmlFor="mcp-method"
            className="tabular-mono mb-1.5 block text-[11px] uppercase tracking-wider text-ink-muted"
          >
            JSON-RPC Method
          </label>
          <select
            id="mcp-method"
            value={method}
            onChange={(e) => setMethod(e.target.value as "tools/list" | "tools/call")}
            className="tabular-mono w-full border border-hairline bg-canvas px-3 py-2 text-xs text-ink"
          >
            <option value="tools/list">tools/list</option>
            <option value="tools/call">tools/call</option>
          </select>
        </div>

        <div className="md:col-span-4">
          <label
            htmlFor="mcp-tool"
            className="tabular-mono mb-1.5 block text-[11px] uppercase tracking-wider text-ink-muted"
          >
            MCP Tool Name
          </label>
          <select
            id="mcp-tool"
            disabled={method === "tools/list"}
            value={toolName}
            onChange={(e) => {
              const next = e.target.value as typeof toolName;
              setToolName(next);
              if (next === "search_research_index") setArgInput("disaggregated");
              else if (next === "query_benchmark_dataset") setArgInput(firstDatasetId);
              else setArgInput(firstSlug);
            }}
            className="tabular-mono w-full border border-hairline bg-canvas px-3 py-2 text-xs text-ink disabled:opacity-45"
          >
            <option value="search_research_index">search_research_index (FREE)</option>
            <option value="get_monograph_abstract">get_monograph_abstract (FREE)</option>
            <option value="purchase_full_monograph">purchase_full_monograph (x402)</option>
            <option value="query_benchmark_dataset">query_benchmark_dataset (x402)</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <label
            htmlFor="mcp-arg"
            className="tabular-mono mb-1.5 block text-[11px] uppercase tracking-wider text-ink-muted"
          >
            {toolName === "search_research_index"
              ? "Query String"
              : toolName === "query_benchmark_dataset"
                ? "Dataset ID"
                : "Monograph Slug"}
          </label>
          <input
            id="mcp-arg"
            disabled={method === "tools/list"}
            value={argInput}
            onChange={(e) => setArgInput(e.target.value)}
            className="tabular-mono w-full border border-hairline bg-canvas px-3 py-2 text-xs text-ink disabled:opacity-45"
          />
        </div>

        <div className="flex items-end md:col-span-2">
          <button
            type="button"
            onClick={handleInvoke}
            disabled={loading}
            className="tabular-mono w-full border border-protocol bg-protocol px-3 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Calling…" : "Send RPC"}
          </button>
        </div>
      </div>

      <div className="p-4">
        {errorMsg && (
          <div className="tabular-mono mb-3 border border-editorial bg-editorial/5 px-3 py-2 text-xs text-editorial">
            {errorMsg}
          </div>
        )}
        <pre className="tabular-mono max-h-72 overflow-auto border border-hairline bg-well p-3 text-[11px] leading-relaxed text-ink-secondary">
          {responseJson ||
            "// Click \"Send RPC\" to inspect live JSON-RPC 2.0 tool schemas or invoke an MCP tool against /api/mcp."}
        </pre>
      </div>
    </section>
  );
}

