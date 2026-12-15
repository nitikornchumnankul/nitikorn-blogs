import { NextRequest, NextResponse } from "next/server";
import { getAllMonographs } from "@/lib/content/monographs-loader";
import { getSiteUrl } from "@/lib/seo/structured-data";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET(request: NextRequest) {
  const siteUrl = getSiteUrl(new URL(request.url).origin);

  const sortedMonographs = [...getAllMonographs()].sort(
    (a, b) =>
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  const lastBuildDate =
    sortedMonographs.length > 0
      ? new Date(sortedMonographs[0].publishedAt).toUTCString()
      : new Date().toUTCString();

  const itemsXml = sortedMonographs
    .map((m) => {
      const link = `${siteUrl}/monographs/${m.slug}`;
      const title = escapeXml(`${m.monographNumber}: ${m.title}`);
      const summary = escapeXml(
        `${m.standfirst} Executive Thesis: ${m.executiveBrief.thesis} [${m.accessTier} | AI HTTP 402: $${m.aiPriceUsdc} USDC | ${m.citations.length} verified citations]`
      );
      const category = escapeXml(m.category);
      const pubDate = new Date(m.publishedAt).toUTCString();

      return [
        "    <item>",
        `      <title>${title}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <category>${category}</category>`,
        `      <author>research@nitikorn.dev (Nitikorn Chumnankul)</author>`,
        `      <description>${summary}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml("NITIKORN Independent Research — Frontier Systems & AI Economics")}</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>${escapeXml("Technical monographs, reproducible datasets, and HTTP 402 / MCP machine-native research for US & Singapore engineers, scientists, and investors.")}</description>
    <language>en-us</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(`${siteUrl}/feed.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
