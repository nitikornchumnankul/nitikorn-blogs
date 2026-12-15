import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo/structured-data";

const ALLOWED_AGENT_PATHS = [
  "/",
  "/monographs/",
  "/agents",
  "/llms.txt",
  "/llms-full.txt",
  "/.well-known/agent-pricing.json",
  "/feed.xml",
];

const DISALLOWED_PATHS = ["/api/webhooks/", "/api/checkout/"];

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ALLOWED_AGENT_PATHS,
        disallow: DISALLOWED_PATHS,
      },
      {
        userAgent: "GPTBot",
        allow: ALLOWED_AGENT_PATHS,
        disallow: DISALLOWED_PATHS,
      },
      {
        userAgent: "ClaudeBot",
        allow: ALLOWED_AGENT_PATHS,
        disallow: DISALLOWED_PATHS,
      },
      {
        userAgent: "PerplexityBot",
        allow: ALLOWED_AGENT_PATHS,
        disallow: DISALLOWED_PATHS,
      },
      {
        userAgent: "OAI-SearchBot",
        allow: ALLOWED_AGENT_PATHS,
        disallow: DISALLOWED_PATHS,
      },
      {
        userAgent: "Google-Extended",
        allow: ALLOWED_AGENT_PATHS,
        disallow: DISALLOWED_PATHS,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
