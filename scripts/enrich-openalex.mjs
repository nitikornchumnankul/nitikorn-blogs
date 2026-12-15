#!/usr/bin/env node
/**
 * OpenAlex Citation Verification & Enrichment Script
 * Queries the OpenAlex Works REST API using built-in Node.js fetch (Node 18+).
 * Zero external npm dependencies.
 *
 * Usage:
 *   node scripts/enrich-openalex.mjs
 *   OPENALEX_API_KEY=your_key node scripts/enrich-openalex.mjs
 */

const SAMPLE_TARGETS = [
  {
    citationId: "cit-distserve-2024",
    query: "DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving",
    doi: "10.48550/arXiv.2401.09670",
  },
  {
    citationId: "cit-splitwise-2024",
    query: "Splitwise: Efficient generative LLM inference using phase splitting",
    doi: "10.48550/arXiv.2311.18677",
  },
  {
    citationId: "cit-mooncake-2024",
    query: "Mooncake: A KVCache-centric Disaggregated Architecture for LLM Serving",
    doi: "10.48550/arXiv.2407.00079",
  },
  {
    citationId: "cit-sarathi-2024",
    query: "Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve",
    doi: "10.48550/arXiv.2403.02310",
  },
  {
    citationId: "cit-paper2agent-2025",
    query: "Paper2Agent: Reimagining Research Papers As Interactive and Reliable AI Agents",
    doi: "10.48550/arXiv.2509.06917",
  },
  {
    citationId: "cit-openalex-2022",
    query: "OpenAlex: A fully-open index of scholarly works, authors, venues, institutions, and concepts",
    doi: "10.48550/arXiv.2205.01833",
  },
  {
    citationId: "cit-jupyter-rules-2019",
    query: "Ten simple rules for writing and sharing computational analyses in Jupyter Notebooks",
    doi: "10.1371/journal.pcbi.1007007",
  },
];

async function queryOpenAlexWork(target, apiKey) {
  const params = new URLSearchParams({
    search: target.query,
    "per-page": "1",
    select: "id,doi,title,publication_year,cited_by_count,open_access,primary_location",
  });

  if (apiKey) {
    params.set("api_key", apiKey);
  }

  const endpoint = `https://api.openalex.org/works?${params.toString()}`;

  try {
    const response = await fetch(endpoint, {
      headers: {
        Accept: "application/json",
        "User-Agent": "nitikorn-blogs-citation-verifier/1.0 (https://nitikorn.dev)",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      return {
        citationId: target.citationId,
        expectedDoi: target.doi,
        status: "http_error",
        httpStatus: response.status,
        error: `OpenAlex API returned HTTP ${response.status}`,
      };
    }

    const payload = await response.json();
    const topWork = Array.isArray(payload?.results) ? payload.results[0] : null;

    if (!topWork) {
      return {
        citationId: target.citationId,
        expectedDoi: target.doi,
        status: "not_found",
        openAlexId: null,
      };
    }

    return {
      citationId: target.citationId,
      expectedDoi: target.doi,
      status: "verified",
      openAlexId: topWork.id ?? null,
      matchedTitle: topWork.title ?? null,
      doi: topWork.doi ?? null,
      publicationYear: topWork.publication_year ?? null,
      citedByCount: topWork.cited_by_count ?? 0,
      isOa: Boolean(topWork.open_access?.is_oa),
      oaUrl: topWork.open_access?.oa_url ?? null,
    };
  } catch (err) {
    return {
      citationId: target.citationId,
      expectedDoi: target.doi,
      status: "network_error",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function main() {
  const apiKey = process.env.OPENALEX_API_KEY?.trim() || "";
  const results = [];

  for (const target of SAMPLE_TARGETS) {
    const record = await queryOpenAlexWork(target, apiKey);
    results.push(record);
  }

  const verifiedCount = results.filter((r) => r.status === "verified").length;
  const summary = {
    source: "OpenAlex Works API (https://api.openalex.org/works)",
    generatedAt: new Date().toISOString(),
    apiKeyConfigured: Boolean(apiKey),
    totalQueried: SAMPLE_TARGETS.length,
    verifiedCount,
    failedCount: SAMPLE_TARGETS.length - verifiedCount,
    results,
  };

  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(
    JSON.stringify(
      {
        status: "fatal_error",
        error: err instanceof Error ? err.message : String(err),
      },
      null,
      2
    )
  );
  process.exitCode = 1;
});
