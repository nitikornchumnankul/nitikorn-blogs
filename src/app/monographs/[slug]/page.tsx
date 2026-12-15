import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllMonographs, getMonographBySlugServer } from "@/lib/content/monographs-loader";
import { Masthead } from "@/components/Masthead";
import { MonographReader } from "@/components/MonographReader";
import { FooterColophon } from "@/components/FooterColophon";
import { buildScholarlyArticleJsonLd, getSiteUrl } from "@/lib/seo/structured-data";

export function generateStaticParams() {
  return getAllMonographs().map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const monograph = getMonographBySlugServer(slug);

  if (!monograph) {
    return {
      title: "Monograph Not Found",
    };
  }

  const ogUrl = `/api/og?title=${encodeURIComponent(monograph.title)}&category=${encodeURIComponent(
    `${monograph.monographNumber} · ${monograph.category}`
  )}&citations=${monograph.citations.length}&price=${encodeURIComponent(
    `HTTP 402 · $${monograph.aiPriceUsdc} USDC`
  )}`;

  return {
    title: `${monograph.monographNumber}: ${monograph.title}`,
    description: monograph.standfirst,
    keywords: monograph.tags,
    openGraph: {
      type: "article",
      title: monograph.title,
      description: monograph.standfirst,
      publishedTime: monograph.publishedAt,
      authors: ["Nitikorn Chumnankul"],
      images: [
        {
          url: ogUrl,
          width: 1200,
          height: 630,
          alt: monograph.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: monograph.title,
      description: monograph.standfirst,
      images: [ogUrl],
    },
  };
}

export default async function MonographPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const monograph = getMonographBySlugServer(slug);

  if (!monograph) {
    notFound();
  }

  const siteUrl = getSiteUrl();
  const articleJsonLd = buildScholarlyArticleJsonLd(monograph, siteUrl);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      <Masthead />

      <main>
        <MonographReader monograph={monograph} />
      </main>

      <FooterColophon />
    </div>
  );
}
