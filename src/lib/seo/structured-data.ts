import type { Dataset, Monograph } from "@/types/research";
import { MEMBERSHIP_TIERS, PATRON_TIERS } from "@/lib/payments/pricing";

const AUTHOR_NAME = "Nitikorn Chumnankul";
const ORG_NAME = "NITIKORN Independent Research";

/**
 * Resolves the canonical public site URL without a trailing slash.
 */
export function getSiteUrl(fallbackOrigin?: string): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }
  if (fallbackOrigin) {
    return fallbackOrigin.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}

function normalizeUrl(siteUrl: string): string {
  return siteUrl.replace(/\/+$/, "");
}

/**
 * Builds Schema.org ResearchOrganization + Person author JSON-LD
 * tailored for institutional trust and Answer Engine Optimization.
 */
export function buildOrganizationJsonLd(siteUrl: string) {
  const base = normalizeUrl(siteUrl);

  return {
    "@context": "https://schema.org",
    "@type": "ResearchOrganization",
    "@id": `${base}/#organization`,
    name: ORG_NAME,
    alternateName: "NITIKORN Labs",
    url: base,
    logo: {
      "@type": "ImageObject",
      url: `${base}/api/og?title=${encodeURIComponent(ORG_NAME)}&category=${encodeURIComponent("RESEARCH MONOGRAPHS")}&citations=17&price=${encodeURIComponent("HTTP 402 · $0.10")}`,
      width: 1200,
      height: 630,
    },
    description:
      "Independent quantum optimization, cloud systems, data engineering, and AI infrastructure economics research lab by Nitikorn Chumnankul, serving US & Singapore engineers, scientists, institutional investors, and autonomous AI agents.",
    areaServed: [
      { "@type": "Country", name: "United States" },
      { "@type": "Country", name: "Singapore" },
      { "@type": "Country", name: "South Korea" },
      { "@type": "Country", name: "Thailand" },
    ],
    publishingPrinciples: `${base}/llms.txt`,
    sameAs: [
      "https://www.tigerfoundationtech.co.th/",
      "https://www.thetigerteamacademy.net/",
      "https://www.linkedin.com/in/nitikorn-chumnankul-4a9479150/",
      "https://github.com/nitikornchumnankul",
      "https://www.credly.com/badges/4af2a043-32da-4509-ac6b-5ccdec4c4d6e/public_url",
    ],
    founder: {
      "@type": "Person",
      "@id": `${base}/#author`,
      name: AUTHOR_NAME,
      jobTitle: "CEO at TTFT · Quantum Algorithm Researcher & Director at The Tiger Team Academy",
      image: `${base}/images/nitikorn-chumnankul.jpg`,
      email: "mailto:nitikornchumnankul@gmail.com",
      url: base,
      worksFor: {
        "@id": `${base}/#organization`,
      },
      affiliation: [
        {
          "@type": "Organization",
          name: "TTFT — The Tiger Team Foundation Technology",
          url: "https://www.tigerfoundationtech.co.th/",
        },
        {
          "@type": "EducationalOrganization",
          name: "The Tiger Team Academy (TTTA)",
          url: "https://www.thetigerteamacademy.net/",
        },
      ],
      alumniOf: {
        "@type": "CollegeOrUniversity",
        name: "Suranaree University of Technology",
      },
      hasCredential: {
        "@type": "EducationalOccupationalCredential",
        name: "2026 Qiskit Fall Fest Mentor",
        credentialCategory: "Digital Badge",
        recognizedBy: {
          "@type": "Organization",
          name: "IBM",
        },
        url: "https://www.credly.com/badges/4af2a043-32da-4509-ac6b-5ccdec4c4d6e/public_url",
      },
      knowsAbout: [
        "Quantum Algorithms (QAOA, VQE)",
        "QUBO & Ising Formulations",
        "Smart Energy Grids & BESS Optimization",
        "Cloud Infrastructure (AWS, Azure, Kubernetes, Istio)",
        "ETL Pipelines & Data Warehousing",
        "AI Infrastructure Economics",
        "Disaggregated LLM Inference",
        "HTTP 402 / x402 Protocol",
        "Model Context Protocol (MCP)",
      ],
      sameAs: [
        "https://www.tigerfoundationtech.co.th/",
        "https://www.thetigerteamacademy.net/",
        "https://www.linkedin.com/in/nitikorn-chumnankul-4a9479150/",
        "https://github.com/nitikornchumnankul",
        "https://www.credly.com/badges/4af2a043-32da-4509-ac6b-5ccdec4c4d6e/public_url",
      ],
    },
  };
}

/**
 * Builds Schema.org ScholarlyArticle JSON-LD for a technical monograph,
 * including verified citations and paywalled Pro section declarations.
 */
export function buildScholarlyArticleJsonLd(
  monograph: Monograph,
  siteUrl: string
) {
  const base = normalizeUrl(siteUrl);
  const articleUrl = `${base}/monographs/${monograph.slug}`;
  const isOpen = monograph.accessTier === "OPEN";
  const ogImageUrl = `${base}/api/og?title=${encodeURIComponent(monograph.title)}&category=${encodeURIComponent(monograph.category)}&citations=${monograph.citations.length}&price=${encodeURIComponent(`HTTP 402 · $${monograph.aiPriceUsdc}`)}`;

  const citationEntries = monograph.citations.map((citation) => {
    const identifiers: Array<Record<string, string>> = [];
    if (citation.doi) {
      identifiers.push({
        "@type": "PropertyValue",
        propertyID: "DOI",
        value: citation.doi,
      });
    }
    if (citation.arxivId) {
      identifiers.push({
        "@type": "PropertyValue",
        propertyID: "arXiv",
        value: citation.arxivId,
      });
    }
    if (citation.openAlexId) {
      identifiers.push({
        "@type": "PropertyValue",
        propertyID: "OpenAlex",
        value: citation.openAlexId,
      });
    }

    return {
      "@type": "ScholarlyArticle",
      name: citation.title,
      author: citation.authors.map((author) => ({
        "@type": "Person",
        name: author,
      })),
      datePublished: String(citation.year),
      isPartOf: {
        "@type": "Periodical",
        name: citation.venue,
      },
      url: citation.url,
      ...(identifiers.length > 0 ? { identifier: identifiers } : {}),
    };
  });

  const paywalledParts =
    !isOpen && monograph.proSections.length > 0
      ? monograph.proSections.map((section) => ({
          "@type": "WebPageElement",
          isAccessibleForFree: false,
          cssSelector: `#section-${section.id}`,
          name: `${section.number} ${section.title}`,
        }))
      : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "ScholarlyArticle",
    "@id": `${articleUrl}#article`,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
    url: articleUrl,
    headline: monograph.title,
    name: monograph.title,
    alternativeHeadline: `${monograph.monographNumber} — ${monograph.category}`,
    description: monograph.standfirst,
    abstract: monograph.executiveBrief.thesis,
    articleSection: monograph.category,
    keywords: monograph.tags.join(", "),
    datePublished: monograph.publishedAt,
    dateModified: monograph.publishedAt,
    version: monograph.updatedVersion,
    inLanguage: "en-US",
    isAccessibleForFree: isOpen,
    image: {
      "@type": "ImageObject",
      url: ogImageUrl,
      width: 1200,
      height: 630,
    },
    author: {
      "@type": "Person",
      "@id": `${base}/#author`,
      name: AUTHOR_NAME,
      url: base,
    },
    publisher: {
      "@type": "ResearchOrganization",
      "@id": `${base}/#organization`,
      name: ORG_NAME,
      url: base,
    },
    citation: citationEntries,
    ...(paywalledParts ? { hasPart: paywalledParts } : {}),
    offers: [
      {
        "@type": "Offer",
        name: "Human Single Monograph / Pro Access",
        price: monograph.humanSinglePriceUsd,
        priceCurrency: "USD",
        availability: "https://schema.org/InStock",
        url: articleUrl,
      },
      {
        "@type": "Offer",
        name: "AI Agent HTTP 402 (x402 Base USDC) Access",
        price: monograph.aiPriceUsdc,
        priceCurrency: "USDC",
        availability: "https://schema.org/InStock",
        url: `${base}/api/v1/monographs/${monograph.slug}`,
      },
    ],
  };
}

/**
 * Builds Schema.org Dataset JSON-LD for reproducible benchmark datasets.
 */
export function buildDatasetJsonLd(dataset: Dataset, siteUrl: string) {
  const base = normalizeUrl(siteUrl);
  const endpointUrl = `${base}/api/v1/datasets/${dataset.id}`;

  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    "@id": `${endpointUrl}#dataset`,
    identifier: dataset.id,
    name: dataset.title,
    description: dataset.subtitle,
    url: endpointUrl,
    keywords: [dataset.category, "AI Economics", "Benchmark Dataset", "x402"],
    dateModified: dataset.updatedAt,
    license: dataset.license,
    isAccessibleForFree: dataset.accessTier === "OPEN",
    creator: {
      "@type": "Person",
      "@id": `${base}/#author`,
      name: AUTHOR_NAME,
      url: base,
    },
    publisher: {
      "@type": "ResearchOrganization",
      "@id": `${base}/#organization`,
      name: ORG_NAME,
      url: base,
    },
    variableMeasured: dataset.columns.map((column) => ({
      "@type": "PropertyValue",
      name: column.label,
      propertyID: column.key,
      ...(column.unit ? { unitText: column.unit } : {}),
    })),
    distribution: [
      {
        "@type": "DataDownload",
        encodingFormat: "application/json",
        contentUrl: endpointUrl,
        contentSize: dataset.fileSizeLabel,
      },
    ],
    offers: {
      "@type": "Offer",
      name: "AI Agent HTTP 402 (x402 Base USDC) Dataset Access",
      price: dataset.aiPriceUsdc,
      priceCurrency: "USDC",
      availability: "https://schema.org/InStock",
      url: endpointUrl,
    },
  };
}

/**
 * Builds AEO-optimized FAQPage JSON-LD answering how humans pay via Stripe/PayNow
 * and how autonomous AI agents purchase monographs and datasets via HTTP 402 / MCP.
 */
export function buildFaqAeoJsonLd() {
  const tierSummary = MEMBERSHIP_TIERS.map(
    (t) => `${t.name} (${t.priceLabel} ${t.billingCycle})`
  ).join(", ");
  const patronSummary = PATRON_TIERS.map(
    (p) => `${p.name} (${p.amountLabel} ${p.periodLabel})`
  ).join(", ");

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "How do human readers subscribe, purchase Pro monographs, or fund patronage via Stripe and PayNow?",
        acceptedAnswer: {
          "@type": "Answer",
          text: `Human readers in the US, Singapore, and globally can subscribe or unlock Pro monographs through Stripe Checkout supporting USD and SGD cards, Apple Pay, and Singapore PayNow. Available membership tiers include ${tierSummary}. Institutional sponsors and research patrons can fund independent research via ${patronSummary} with corporate invoicing and quarterly technical briefings.`,
        },
      },
      {
        "@type": "Question",
        name: "How do autonomous AI agents purchase monographs and datasets using HTTP 402 (x402)?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "AI agents request GET /api/v1/monographs/{slug} or GET /api/v1/datasets/{id}. For Pro resources, the server responds with HTTP 402 Payment Required and an x402 payment challenge specifying exact USDC pricing ($0.10-$0.15 USDC) on Base (CAIP-2 network eip155:8453), content hash, and a single-use nonce. After signing the USDC payment proof, the agent retries the request with the X-PAYMENT header to receive the full structured Markdown or JSON payload.",
        },
      },
      {
        "@type": "Question",
        name: "Does NITIKORN Independent Research expose a Model Context Protocol (MCP) server and llms.txt catalog?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. Autonomous assistants and search agents can discover all research via /llms.txt, /llms-full.txt, and /.well-known/agent-pricing.json, and invoke JSON-RPC 2.0 tools directly at /api/mcp (including monograph listing, citation lookup, dataset inspection, and HTTP 402 payment settlement).",
        },
      },
      {
        "@type": "Question",
        name: "How are scientific citations and unit economics benchmarks verified?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Every monograph anchors its claims in primary academic literature enriched with OpenAlex identifiers, DOIs, arXiv IDs, live citation counts, and copy-ready BibTeX entries, paired with reproducible benchmark datasets and interactive unit-economics simulators.",
        },
      },
    ],
  };
}
