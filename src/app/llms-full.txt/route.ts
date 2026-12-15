import { NextRequest, NextResponse } from "next/server";
import { getAllMonographs } from "@/lib/content/monographs-loader";
import { DATASETS } from "@/data/datasets";
import { getSiteUrl } from "@/lib/seo/structured-data";

export async function GET(request: NextRequest) {
  const siteUrl = getSiteUrl(new URL(request.url).origin);

  const monographs = getAllMonographs();

  const monographBlocks = monographs.map((m) => {
    const bullets = m.executiveBrief.bullets
      .map((b) => `  - ${b}`)
      .join("\n");

    const freePreview = m.freeSections
      .map((s) => {
        const body = s.paragraphs.join("\n\n");
        const callout = s.callout
          ? `\n[${s.callout.label}]: ${s.callout.body}`
          : "";
        return `#### ${s.number} ${s.title}\n${body}${callout}`;
      })
      .join("\n\n");

    const accessGateBlock =
      m.accessTier === "PRO"
        ? [
            "### Pro Sections & Full Text Access (HTTP 402 Paywall)",
            `Status: PRO PAYWALLED — Full implementation sections (${m.proSections.map((s) => `${s.number} ${s.title}`).join("; ")}) and deliverables (${m.proDeliverables.join("; ")}) are NOT included in this free index.`,
            `Agent Settlement: Request GET ${siteUrl}/api/v1/monographs/${m.slug} to receive an HTTP 402 x402 challenge ($${m.aiPriceUsdc} USDC on Base eip155:8453), or invoke MCP tool at POST ${siteUrl}/api/mcp.`,
            `Human Access: Unlock at ${siteUrl}/monographs/${m.slug} ($${m.humanSinglePriceUsd} USD single or Pro Membership via Stripe / PayNow).`,
          ].join("\n")
        : [
            "### Open Access Full Retrieval",
            `Status: OPEN ACCESS — Full Markdown and structured JSON are available at ${siteUrl}/monographs/${m.slug} and GET ${siteUrl}/api/v1/monographs/${m.slug}.`,
          ].join("\n");

    const citationsBlock = m.citations
      .map((c) => {
        const ids = [
          c.doi ? `DOI: ${c.doi}` : null,
          c.arxivId ? `arXiv: ${c.arxivId}` : null,
          c.openAlexId ? `OpenAlex: ${c.openAlexId}` : null,
        ]
          .filter(Boolean)
          .join(" | ");
        return `  [${c.number}] ${c.title} — ${c.authors.join(", ")} (${c.venue}, ${c.year})${ids ? ` | ${ids}` : ""} | Cited-by: ${c.citedByCount} | Verified: ${c.verified} | URL: ${c.url}`;
      })
      .join("\n");

    return [
      `## ${m.monographNumber}: ${m.title}`,
      `Slug: ${m.slug}`,
      `Canonical URL: ${siteUrl}/monographs/${m.slug}`,
      `HTTP 402 API Endpoint: ${siteUrl}/api/v1/monographs/${m.slug}`,
      `Category: ${m.category} | Published: ${m.publishedAt} | Version: ${m.updatedVersion} | Reading Time: ${m.readingTimeMinutes} min`,
      `Access Tier: ${m.accessTier} | AI Price: $${m.aiPriceUsdc} USDC | Human Single Price: $${m.humanSinglePriceUsd} USD`,
      `Tags: ${m.tags.join(", ")}`,
      m.datasetId ? `Linked Dataset ID: ${m.datasetId}` : null,
      "",
      "### Abstract (Standfirst)",
      m.standfirst,
      "",
      "### Executive Brief",
      `Thesis: ${m.executiveBrief.thesis}`,
      "Key Takeaways:",
      bullets,
      `Investor & Engineering Implication: ${m.executiveBrief.investorImplication}`,
      `Unit Economics Metric: ${m.executiveBrief.unitEconomicsMetric.label} = ${m.executiveBrief.unitEconomicsMetric.value} (${m.executiveBrief.unitEconomicsMetric.delta})`,
      "",
      "### Companion Video Deep Dive",
      `Title: ${m.videoBreakdown.title} (${m.videoBreakdown.duration})`,
      `YouTube: ${m.videoBreakdown.youtubeUrl} | Key Timestamp: ${m.videoBreakdown.keyTimestamp}`,
      `Summary: ${m.videoBreakdown.summary}`,
      "",
      "### Open Preview Sections",
      freePreview,
      "",
      accessGateBlock,
      "",
      `### Verified Citations (${m.citations.length})`,
      citationsBlock,
    ]
      .filter((line) => line !== null)
      .join("\n");
  }).join("\n\n================================================================================\n\n");

  const datasetBlocks = DATASETS.map((d) => {
    const schemaLines = d.columns
      .map(
        (col) =>
          `  - ${col.key} (${col.label}${col.unit ? `, unit: ${col.unit}` : ""})`
      )
      .join("\n");
    const sampleRows = JSON.stringify(d.rows.slice(0, 2), null, 2);

    return [
      `### Dataset: ${d.title} [${d.id}]`,
      `Subtitle: ${d.subtitle}`,
      `Category: ${d.category} | Updated: ${d.updatedAt} | Rows: ${d.rowCount} | Size: ${d.fileSizeLabel}`,
      `Access Tier: ${d.accessTier} | AI Price: $${d.aiPriceUsdc} USDC | License: ${d.license}`,
      `HTTP 402 Endpoint: ${siteUrl}/api/v1/datasets/${d.id}`,
      "Schema:",
      schemaLines,
      "Sample Rows (First 2 records):",
      sampleRows,
      `Full Dataset Retrieval: GET ${siteUrl}/api/v1/datasets/${d.id} (HTTP 402 x402 Base USDC) or via POST ${siteUrl}/api/mcp`,
    ].join("\n");
  }).join("\n\n--------------------------------------------------------------------------------\n\n");

  const body = `# NITIKORN Independent Research — Full Structured LLM Index

Canonical Site: ${siteUrl}
Discovery Manifest: ${siteUrl}/llms.txt
Machine Pricing Catalog: ${siteUrl}/.well-known/agent-pricing.json
MCP Server (JSON-RPC 2.0): ${siteUrl}/api/mcp
Payment Protocol: x402 (HTTP 402 Payment Required) · Network: eip155:8453 (Base) · Asset: USDC

This document provides complete abstracts, executive briefs, unit economics metrics, verified OpenAlex/DOI/arXiv citations, and dataset sample schemas for zero-friction indexing by autonomous AI crawlers and answer engines. Full Pro monograph sections and full datasets are gated behind HTTP 402 micropayments ($0.10-$0.15 USDC).

================================================================================
MONOGRAPHS (${monographs.length})
================================================================================

${monographBlocks}

================================================================================
BENCHMARK DATASETS CATALOG (${DATASETS.length})
================================================================================

${datasetBlocks}
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
