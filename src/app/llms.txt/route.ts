import { NextRequest, NextResponse } from "next/server";
import { getAllMonographs } from "@/lib/content/monographs-loader";
import { DATASETS } from "@/data/datasets";
import { getSiteUrl } from "@/lib/seo/structured-data";

export async function GET(request: NextRequest) {
  const siteUrl = getSiteUrl(new URL(request.url).origin);

  const monographs = getAllMonographs();
  const monographLines = monographs.map((m) => {
    const priceLabel =
      m.accessTier === "OPEN"
        ? "OPEN ($0.00 / $0.10-$0.15 USDC x402 optional)"
        : `$${m.aiPriceUsdc} USDC via HTTP 402`;
    return [
      `- [${m.monographNumber}: ${m.title}](${siteUrl}/monographs/${m.slug})`,
      `  - Thesis: ${m.executiveBrief.thesis}`,
      `  - Access: ${m.accessTier} | AI Price: ${priceLabel} | Citations: ${m.citations.length} | Updated: ${m.updatedVersion}`,
      `  - Machine Endpoint: ${siteUrl}/api/v1/monographs/${m.slug}`,
    ].join("\n");
  }).join("\n\n");

  const datasetLines = DATASETS.map(
    (d) =>
      `- [${d.title}](${siteUrl}/api/v1/datasets/${d.id}): ${d.subtitle} (${d.rowCount} rows, ${d.accessTier}, $${d.aiPriceUsdc} USDC via HTTP 402)`
  ).join("\n");

  const body = `# NITIKORN Independent Research

> Independent frontier systems, AI infrastructure economics, and agentic commerce research by Nitikorn Chumnankul. Built for US & Singapore software engineers, principal researchers, institutional investors, and autonomous AI agents.

## Author & Verified Credentials
- Researcher: Nitikorn Chumnankul — CEO at TTFT (The Tiger Team Foundation Technology), Director at The Tiger Team Academy (TTTA), Quantum Algorithm Researcher & Consultant (Orientom Co., Ltd., Seoul — Smart Energy Grids, BESS, QUBO/QAOA), and former Cloud Engineer (KNACX Corp.).
- Company (CEO): TTFT — The Tiger Team Foundation Technology (AI & Quantum algorithms for energy bottlenecks & industrial complexity) — https://www.tigerfoundationtech.co.th/
- Academy & Incubator (Director): The Tiger Team Academy (TTTA — Full-Stack, AI, Data, Cloud & Digital Startup Incubation) — https://www.thetigerteamacademy.net/
- Education: M.Sc. Integrated Science and Innovation (2021–2026) & B.Eng. Computer Engineering (2020–2021), Suranaree University of Technology (SUT), Thailand.
- Verified IBM Credential: 2026 Qiskit Fall Fest Mentor — https://www.credly.com/badges/4af2a043-32da-4509-ac6b-5ccdec4c4d6e/public_url
- LinkedIn: https://www.linkedin.com/in/nitikorn-chumnankul-4a9479150/
- GitHub: https://github.com/nitikornchumnankul
- Contact: nitikornchumnankul@gmail.com

## Target Topics
- Disaggregated LLM inference economics (prefill/decode disaggregation, KV-cache bandwidth, HBM utilization)
- Agentic micropayments and HTTP 402 (x402 protocol on Base eip155:8453 with USDC)
- Model Context Protocol (MCP) server architecture & deterministic tool commerce
- Frontier compute unit economics, benchmark datasets, and reproducible systems engineering

## Monographs
${monographLines}

## Machine-Native Endpoints (HTTP 402 / x402 & MCP)
- Full LLM Index (abstracts, executive briefs, unit economics, DOIs, dataset schemas): ${siteUrl}/llms-full.txt
- Machine-Readable Pricing Catalog (x402 / eip155:8453 / USDC): ${siteUrl}/.well-known/agent-pricing.json
- Agent Monograph Retrieval (HTTP 402 Payment Required for PRO, $0.10-$0.15 USDC): ${siteUrl}/api/v1/monographs/{slug}
- Agent Dataset Retrieval (HTTP 402 Payment Required for PRO): ${siteUrl}/api/v1/datasets/{id}
- Model Context Protocol (MCP JSON-RPC 2.0): ${siteUrl}/api/mcp
- Agent Integration Guide & Sandbox: ${siteUrl}/agents
- RSS 2.0 Feed: ${siteUrl}/feed.xml

## Benchmark Datasets
${datasetLines}

## Payment & Discovery Protocol Summary
1. Fetch ${siteUrl}/.well-known/agent-pricing.json or ${siteUrl}/llms-full.txt to inspect available monographs, citations, and exact USDC prices ($0.10-$0.15 USDC).
2. Request GET ${siteUrl}/api/v1/monographs/{slug}. For PRO monographs, the server returns HTTP 402 with an x402 challenge (network: eip155:8453, asset: USDC, nonce, contentHash).
3. Retry with the signed X-PAYMENT header to unlock full technical Markdown, code deliverables, and verified BibTeX citations.
4. Alternatively, invoke MCP tools directly at POST ${siteUrl}/api/mcp.
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
