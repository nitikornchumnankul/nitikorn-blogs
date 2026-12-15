import { NextRequest, NextResponse } from "next/server";
import { getAllMonographs } from "@/lib/content/monographs-loader";
import { DATASETS } from "@/data/datasets";
import { getSiteUrl } from "@/lib/seo/structured-data";

export async function GET(request: NextRequest) {
  const siteUrl = getSiteUrl(new URL(request.url).origin);
  const network = process.env.X402_NETWORK || "eip155:8453";
  const facilitatorUrl =
    process.env.X402_FACILITATOR_URL || "https://x402.org/facilitator";
  const demoMode = process.env.X402_DEMO_MODE !== "false";

  const monographs = getAllMonographs();

  const catalog = {
    version: "1.0",
    publisher: "NITIKORN Independent Research",
    protocol: "x402",
    network,
    asset: "USDC",
    facilitatorUrl,
    demoMode,
    mcpEndpoint: `${siteUrl}/api/mcp`,
    discovery: {
      llmsTxt: `${siteUrl}/llms.txt`,
      llmsFullTxt: `${siteUrl}/llms-full.txt`,
      agentConsole: `${siteUrl}/agents`,
    },
    monographs: monographs.map((m) => ({
      slug: m.slug,
      monographNumber: m.monographNumber,
      title: m.title,
      category: m.category,
      accessTier: m.accessTier,
      endpoint: `${siteUrl}/api/v1/monographs/${m.slug}`,
      webUrl: `${siteUrl}/monographs/${m.slug}`,
      priceUsdc: m.aiPriceUsdc,
      humanPriceUsd: m.humanSinglePriceUsd,
      citationsCount: m.citations.length,
      updatedVersion: m.updatedVersion,
      publishedAt: m.publishedAt,
      datasetId: m.datasetId ?? null,
    })),
    datasets: DATASETS.map((d) => {
      const linkedMonograph = monographs.find((m) => m.datasetId === d.id);
      return {
        id: d.id,
        title: d.title,
        category: d.category,
        accessTier: d.accessTier,
        endpoint: `${siteUrl}/api/v1/datasets/${d.id}`,
        priceUsdc: d.aiPriceUsdc,
        rowCount: d.rowCount,
        fileSizeLabel: d.fileSizeLabel,
        license: d.license,
        citationsCount: linkedMonograph ? linkedMonograph.citations.length : 0,
        updatedAt: d.updatedAt,
      };
    }),
  };

  return NextResponse.json(catalog, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
    },
  });
}
