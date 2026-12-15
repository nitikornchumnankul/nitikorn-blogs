import type { MetadataRoute } from "next";
import { getAllMonographs } from "@/lib/content/monographs-loader";
import { getSiteUrl } from "@/lib/seo/structured-data";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();

  const monographs = getAllMonographs();

  const latestDate =
    monographs.length > 0
      ? new Date(
          Math.max(...monographs.map((m) => new Date(m.publishedAt).getTime()))
        )
      : new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: latestDate,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/agents`,
      lastModified: latestDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];

  const monographRoutes: MetadataRoute.Sitemap = monographs.map((m) => ({
    url: `${siteUrl}/monographs/${m.slug}`,
    lastModified: new Date(m.publishedAt),
    changeFrequency: "monthly",
    priority: 0.95,
  }));

  return [...staticRoutes, ...monographRoutes];
}
