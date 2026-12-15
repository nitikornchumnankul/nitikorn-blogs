import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DATASETS, datasetToCsv, getDatasetById } from "@/data/datasets";
import { MONOGRAPHS, getMonographBySlug } from "@/data/monographs";
import { AUTHOR_PROFILE, TIMELINE_ENTRIES } from "@/data/profile-and-channel";
import {
  buildDatasetJsonLd,
  buildFaqAeoJsonLd,
  buildOrganizationJsonLd,
  buildScholarlyArticleJsonLd,
} from "@/lib/seo/structured-data";

const SITE_URL = "https://nitikorn.research";

describe("Monographs catalog integrity", () => {
  it("contains 3 monographs with non-empty markdownFull and lookup by slug", () => {
    expect(MONOGRAPHS).toHaveLength(3);

    for (const monograph of MONOGRAPHS) {
      expect(monograph.slug.trim().length).toBeGreaterThan(0);
      expect(monograph.markdownFull.trim().length).toBeGreaterThan(100);
      expect(getMonographBySlug(monograph.slug)).toBe(monograph);
    }

    expect(getMonographBySlug("non-existent-slug")).toBeUndefined();
  });

  it("includes OpenAlex-verified citations with valid BibTeX entries on every monograph", () => {
    for (const monograph of MONOGRAPHS) {
      expect(monograph.citations.length).toBeGreaterThan(0);

      for (const citation of monograph.citations) {
        expect(citation.verified).toBe(true);
        expect(citation.citedByCount).toBeGreaterThanOrEqual(0);
        expect(citation.url).toMatch(/^https:\/\//);
        expect(citation.openAlexId).toMatch(/^https:\/\/openalex\.org\/W\d+/);
        expect(citation.bibtex).toMatch(/^@(article|inproceedings)\{[^,\s]+,/);
        expect(citation.bibtex).toContain("title={");
        expect(citation.bibtex).toContain(`year={${citation.year}}`);
        expect(citation.bibtex.trim().endsWith("}")).toBe(true);
      }
    }
  });
});

describe("Author profile, timeline & PII hygiene", () => {
  it("contains official TTFT, TTTA, IBM Credly, LinkedIn, and GitHub URLs", () => {
    const ttftVenture = AUTHOR_PROFILE.ventures.find((v) => v.shortCode === "TTFT");
    const tttaVenture = AUTHOR_PROFILE.ventures.find((v) => v.shortCode === "TTTA");

    expect(ttftVenture?.url).toBe("https://www.tigerfoundationtech.co.th/");
    expect(tttaVenture?.url).toBe("https://www.thetigerteamacademy.net/");

    expect(AUTHOR_PROFILE.avatarUrl).toBe("/images/nitikorn-chumnankul.jpg");
    expect(
      fs.existsSync(path.join(process.cwd(), "public", "images", "nitikorn-chumnankul.jpg"))
    ).toBe(true);
    expect(AUTHOR_PROFILE.linkedinUrl).toBe(
      "https://www.linkedin.com/in/nitikorn-chumnankul-4a9479150/"
    );
    expect(AUTHOR_PROFILE.githubUrl).toBe("https://github.com/nitikornchumnankul");

    const ibmCredly = AUTHOR_PROFILE.credentials.find(
      (c) => c.id === "ibm-qiskit-fall-fest-2026"
    );
    expect(ibmCredly?.issuer).toBe("IBM");
    expect(ibmCredly?.title).toBe("2026 Qiskit Fall Fest Mentor");
    expect(ibmCredly?.publicUrl).toBe(
      "https://www.credly.com/badges/4af2a043-32da-4509-ac6b-5ccdec4c4d6e/public_url"
    );

    const timelineUrls = TIMELINE_ENTRIES.map((t) => t.organizationUrl).filter(Boolean);
    expect(timelineUrls).toContain("https://www.tigerfoundationtech.co.th/");
    expect(timelineUrls).toContain("https://www.thetigerteamacademy.net/");
  });

  it("contains zero private street address or phone PII", () => {
    const serialized = JSON.stringify({ AUTHOR_PROFILE, TIMELINE_ENTRIES });
    // Ensure no phone-number sequences or street/postal-code patterns appear in profile data
    expect(serialized).not.toMatch(/\b0\d{1,3}[\s-]?\d{3}[\s-]?\d{4}\b/);
    expect(serialized).not.toMatch(/\b00\d{2}\s*\(/);
    expect(serialized).not.toMatch(/\b\d{3}\s+[A-Za-z]+\s+[A-Za-z]+.*\b\d{5}\b/);
    expect(serialized.toLowerCase()).not.toContain("district");
  });
});

describe("Datasets & CSV serialization", () => {
  it("exposes valid datasets and accurate datasetToCsv() headers and row counts", () => {
    expect(DATASETS.length).toBe(2);

    for (const dataset of DATASETS) {
      expect(getDatasetById(dataset.id)).toBe(dataset);
      expect(dataset.rowCount).toBe(dataset.rows.length);

      const csv = datasetToCsv(dataset);
      const lines = csv.split("\n");

      expect(lines).toHaveLength(dataset.rows.length + 1);
      expect(lines[0]).toBe(dataset.columns.map((col) => col.key).join(","));

      for (const dataLine of lines.slice(1)) {
        expect(dataLine.length).toBeGreaterThan(0);
      }
    }

    expect(getDatasetById("missing-dataset")).toBeUndefined();
  });
});

describe("SEO & AEO JSON-LD structured data builders", () => {
  it("buildOrganizationJsonLd emits ResearchOrganization + Person author graph", () => {
    const org = buildOrganizationJsonLd(`${SITE_URL}/`);

    expect(org["@context"]).toBe("https://schema.org");
    expect(org["@type"]).toBe("ResearchOrganization");
    expect(org["@id"]).toBe(`${SITE_URL}/#organization`);
    expect(org.url).toBe(SITE_URL);
    expect(org.publishingPrinciples).toBe(`${SITE_URL}/llms.txt`);
    expect(org.sameAs).toEqual(
      expect.arrayContaining([
        "https://www.tigerfoundationtech.co.th/",
        "https://www.thetigerteamacademy.net/",
        "https://www.linkedin.com/in/nitikorn-chumnankul-4a9479150/",
        "https://github.com/nitikornchumnankul",
        "https://www.credly.com/badges/4af2a043-32da-4509-ac6b-5ccdec4c4d6e/public_url",
      ])
    );
    expect(org.founder["@type"]).toBe("Person");
    expect(org.founder.name).toBe("Nitikorn Chumnankul");
    expect(org.founder.image).toBe(`${SITE_URL}/images/nitikorn-chumnankul.jpg`);
    expect(org.founder.hasCredential.url).toBe(
      "https://www.credly.com/badges/4af2a043-32da-4509-ac6b-5ccdec4c4d6e/public_url"
    );
  });

  it("buildScholarlyArticleJsonLd handles both PRO paywalled and OPEN monographs", () => {
    const proMonograph = MONOGRAPHS.find((m) => m.accessTier === "PRO");
    const openMonograph = MONOGRAPHS.find((m) => m.accessTier === "OPEN");
    expect(proMonograph).toBeDefined();
    expect(openMonograph).toBeDefined();

    const proLd = buildScholarlyArticleJsonLd(proMonograph!, SITE_URL);
    expect(proLd["@context"]).toBe("https://schema.org");
    expect(proLd["@type"]).toBe("ScholarlyArticle");
    expect(proLd.headline).toBe(proMonograph!.title);
    expect(proLd.isAccessibleForFree).toBe(false);
    expect(proLd.hasPart).toHaveLength(proMonograph!.proSections.length);
    expect(proLd.citation).toHaveLength(proMonograph!.citations.length);
    expect(proLd.offers).toHaveLength(2);
    expect(proLd.offers[1].priceCurrency).toBe("USDC");

    const openLd = buildScholarlyArticleJsonLd(openMonograph!, SITE_URL);
    expect(openLd.isAccessibleForFree).toBe(true);
    expect(openLd.hasPart).toBeUndefined();
  });

  it("buildDatasetJsonLd emits Dataset schema with measured variables and USDC offer", () => {
    const dataset = DATASETS[0];
    const datasetLd = buildDatasetJsonLd(dataset, SITE_URL);

    expect(datasetLd["@context"]).toBe("https://schema.org");
    expect(datasetLd["@type"]).toBe("Dataset");
    expect(datasetLd.identifier).toBe(dataset.id);
    expect(datasetLd.name).toBe(dataset.title);
    expect(datasetLd.url).toBe(`${SITE_URL}/api/v1/datasets/${dataset.id}`);
    expect(datasetLd.isAccessibleForFree).toBe(dataset.accessTier === "OPEN");
    expect(datasetLd.variableMeasured).toHaveLength(dataset.columns.length);
    expect(datasetLd.offers).toEqual(
      expect.objectContaining({
        "@type": "Offer",
        price: dataset.aiPriceUsdc,
        priceCurrency: "USDC",
      })
    );
  });

  it("buildFaqAeoJsonLd emits FAQPage covering Stripe/PayNow, x402, MCP, and citations", () => {
    const faqLd = buildFaqAeoJsonLd();

    expect(faqLd["@context"]).toBe("https://schema.org");
    expect(faqLd["@type"]).toBe("FAQPage");
    expect(faqLd.mainEntity).toHaveLength(4);

    const serialized = JSON.stringify(faqLd.mainEntity);
    expect(serialized).toContain("Stripe");
    expect(serialized).toContain("PayNow");
    expect(serialized).toContain("eip155:8453");
    expect(serialized).toContain("/api/mcp");
    expect(serialized).toContain("OpenAlex");
  });
});
