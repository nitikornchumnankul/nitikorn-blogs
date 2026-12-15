import { NextRequest, NextResponse } from "next/server";
import { DATASETS, datasetToCsv, getDatasetById } from "@/data/datasets";
import { getAllMonographs, getMonographBySlugServer } from "@/lib/content/monographs-loader";
import { recordAnalyticsEvent } from "@/lib/analytics/store";
import {
  computeContentHash,
  createX402Challenge,
  isProApiKeyAuthorized,
  verifyAndConsumeX402Payment,
} from "@/lib/payments/x402";
import type {
  AnalyticsEventType,
  Citation,
  Dataset,
  McpToolDefinition,
  Monograph,
} from "@/types/research";

const PROTOCOL_VERSION = "2025-03-26";
const SERVER_NAME = "nitikorn-research-mcp";
const SERVER_VERSION = "1.0.0";

const MCP_TOOLS: McpToolDefinition[] = [
  {
    name: "search_research_index",
    description:
      "Search Nitikorn Research Lab monographs and benchmark datasets by keyword, category, or tag.",
    pricing: "FREE",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Optional search query string (matches title, category, tags, or summary).",
        },
      },
    },
  },
  {
    name: "get_monograph_abstract",
    description:
      "Retrieve the free Executive Brief, verified citation list, and x402 pricing metadata for a monograph slug.",
    pricing: "FREE",
    inputSchema: {
      type: "object",
      required: ["slug"],
      properties: {
        slug: {
          type: "string",
          description: "Monograph URL slug.",
        },
      },
    },
  },
  {
    name: "purchase_full_monograph",
    description:
      "Retrieve the complete Markdown monograph and citations via HTTP 402 / x402 USDC micro-settlement. Omit xPaymentHeader to obtain an x402 challenge.",
    pricing: "x402 USDC (per monograph, e.g. 0.50–1.50 USDC)",
    inputSchema: {
      type: "object",
      required: ["slug"],
      properties: {
        slug: {
          type: "string",
          description: "Monograph URL slug.",
        },
        xPaymentHeader: {
          type: "string",
          description:
            "Base64-encoded or raw JSON X-PAYMENT proof bound to the challenge nonce, resource, and SHA-256 contentHash.",
        },
      },
    },
  },
  {
    name: "query_benchmark_dataset",
    description:
      "Retrieve structured benchmark dataset rows (JSON or CSV) via HTTP 402 / x402 USDC micro-settlement. Omit xPaymentHeader to obtain an x402 challenge.",
    pricing: "x402 USDC (per dataset)",
    inputSchema: {
      type: "object",
      required: ["id"],
      properties: {
        id: {
          type: "string",
          description: "Dataset ID.",
        },
        format: {
          type: "string",
          enum: ["json", "csv"],
          description: "Output format (json or csv). Defaults to json.",
        },
        xPaymentHeader: {
          type: "string",
          description:
            "Base64-encoded or raw JSON X-PAYMENT proof bound to the challenge nonce, resource, and SHA-256 contentHash.",
        },
      },
    },
  },
];

async function trackEvent(
  type: AnalyticsEventType,
  path: string,
  label?: string,
  valueUsd?: number
): Promise<void> {
  try {
    await Promise.resolve(
      recordAnalyticsEvent({ type, path, label, valueUsd })
    );
  } catch {
    // Non-blocking analytics
  }
}

function jsonRpcSuccess(id: string | number | null, result: unknown) {
  return NextResponse.json(
    {
      jsonrpc: "2.0",
      id,
      result,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

function jsonRpcError(
  id: string | number | null,
  code: number,
  message: string,
  data?: unknown,
  httpStatus = 200
) {
  return NextResponse.json(
    {
      jsonrpc: "2.0",
      id,
      error: {
        code,
        message,
        ...(data !== undefined ? { data } : {}),
      },
    },
    { status: httpStatus, headers: { "Cache-Control": "no-store" } }
  );
}

function mcpToolPayload(payload: unknown, isError = false) {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(payload, null, 2),
      },
    ],
    structuredContent: payload,
    ...(isError ? { isError: true } : {}),
  };
}

export async function GET() {
  return NextResponse.json(
    {
      name: SERVER_NAME,
      version: SERVER_VERSION,
      protocolVersion: PROTOCOL_VERSION,
      transport: "streamable-http-jsonrpc",
      endpoint: "/api/mcp",
      x402Enabled: true,
      tools: MCP_TOOLS,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

interface JsonRpcRequestBody {
  jsonrpc?: unknown;
  id?: string | number | null;
  method?: unknown;
  params?: Record<string, unknown>;
}

export async function POST(req: NextRequest) {
  let body: JsonRpcRequestBody;
  try {
    body = (await req.json()) as JsonRpcRequestBody;
  } catch {
    return jsonRpcError(null, -32700, "Parse error: invalid JSON payload", undefined, 400);
  }

  const id =
    typeof body.id === "string" || typeof body.id === "number"
      ? body.id
      : null;

  if (body.jsonrpc !== "2.0" || typeof body.method !== "string") {
    return jsonRpcError(
      id,
      -32600,
      "Invalid Request: expected JSON-RPC 2.0 object with method",
      undefined,
      400
    );
  }

  const params =
    body.params && typeof body.params === "object" ? body.params : {};

  switch (body.method) {
    case "initialize": {
      return jsonRpcSuccess(id, {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: {
          tools: { listChanged: false },
        },
        serverInfo: {
          name: SERVER_NAME,
          version: SERVER_VERSION,
        },
        instructions:
          "Use search_research_index and get_monograph_abstract freely. Paid tools (purchase_full_monograph, query_benchmark_dataset) return an HTTP 402 / x402 challenge when called without xPaymentHeader.",
      });
    }

    case "notifications/initialized":
    case "ping": {
      return jsonRpcSuccess(id, {});
    }

    case "tools/list": {
      return jsonRpcSuccess(id, {
        tools: MCP_TOOLS.map((tool) => ({
          name: tool.name,
          description: `${tool.description} [Pricing: ${tool.pricing}]`,
          inputSchema: tool.inputSchema,
          annotations: {
            pricing: tool.pricing,
            x402: tool.pricing !== "FREE",
          },
        })),
      });
    }

    case "tools/call": {
      const toolName =
        typeof params.name === "string" ? params.name : "";
      const args =
        params.arguments && typeof params.arguments === "object"
          ? (params.arguments as Record<string, unknown>)
          : {};

      if (!toolName) {
        return jsonRpcError(id, -32602, "Invalid params: missing tool name");
      }

      if (toolName === "search_research_index") {
        const query =
          typeof args.query === "string" ? args.query.trim().toLowerCase() : "";

        const matchedMonographs = getAllMonographs().filter((m: Monograph) => {
          if (!query) return true;
          return (
            m.title.toLowerCase().includes(query) ||
            m.category.toLowerCase().includes(query) ||
            m.standfirst.toLowerCase().includes(query) ||
            m.tags.some((t: string) => t.toLowerCase().includes(query))
          );
        }).map((m: Monograph) => ({
          slug: m.slug,
          monographNumber: m.monographNumber,
          title: m.title,
          category: m.category,
          accessTier: m.accessTier,
          aiPriceUsdc: m.aiPriceUsdc,
          publishedAt: m.publishedAt,
          tags: m.tags,
          x402Endpoint: `/api/v1/monographs/${m.slug}`,
        }));

        const matchedDatasets = DATASETS.filter((d: Dataset) => {
          if (!query) return true;
          return (
            d.title.toLowerCase().includes(query) ||
            d.subtitle.toLowerCase().includes(query) ||
            d.category.toLowerCase().includes(query)
          );
        }).map((d: Dataset) => ({
          id: d.id,
          title: d.title,
          category: d.category,
          rowCount: d.rowCount,
          aiPriceUsdc: d.aiPriceUsdc,
          updatedAt: d.updatedAt,
          x402Endpoint: `/api/v1/datasets/${d.id}`,
        }));

        return jsonRpcSuccess(
          id,
          mcpToolPayload({
            query: query || null,
            monographs: matchedMonographs,
            datasets: matchedDatasets,
          })
        );
      }

      if (toolName === "get_monograph_abstract") {
        const slug = typeof args.slug === "string" ? args.slug.trim() : "";
        if (!slug) {
          return jsonRpcSuccess(
            id,
            mcpToolPayload({ error: "Missing required argument: slug" }, true)
          );
        }

        const monograph = getMonographBySlugServer(slug);
        if (!monograph) {
          return jsonRpcSuccess(
            id,
            mcpToolPayload({ error: "Monograph not found", slug }, true)
          );
        }

        return jsonRpcSuccess(
          id,
          mcpToolPayload({
            slug: monograph.slug,
            monographNumber: monograph.monographNumber,
            title: monograph.title,
            standfirst: monograph.standfirst,
            category: monograph.category,
            publishedAt: monograph.publishedAt,
            accessTier: monograph.accessTier,
            aiPriceUsdc: monograph.aiPriceUsdc,
            x402Endpoint: `/api/v1/monographs/${monograph.slug}`,
            executiveBrief: monograph.executiveBrief,
            citations: monograph.citations.map((c: Citation) => ({
              number: c.number,
              title: c.title,
              authors: c.authors,
              venue: c.venue,
              year: c.year,
              url: c.url,
              doi: c.doi,
              arxivId: c.arxivId,
            })),
          })
        );
      }

      if (toolName === "purchase_full_monograph") {
        const slug = typeof args.slug === "string" ? args.slug.trim() : "";
        if (!slug) {
          return jsonRpcSuccess(
            id,
            mcpToolPayload({ error: "Missing required argument: slug" }, true)
          );
        }

        const monograph = getMonographBySlugServer(slug);
        if (!monograph) {
          return jsonRpcSuccess(
            id,
            mcpToolPayload({ error: "Monograph not found", slug }, true)
          );
        }

        const resource = `/api/v1/monographs/${monograph.slug}`;
        const contentHash = computeContentHash(monograph.markdownFull);

        if (isProApiKeyAuthorized(req.headers.get("authorization"))) {
          return jsonRpcSuccess(
            id,
            mcpToolPayload({
              status: 200,
              slug: monograph.slug,
              title: monograph.title,
              contentHash,
              receipt: {
                mode: "pro_api_key",
                settledAt: new Date().toISOString(),
              },
              markdown: monograph.markdownFull,
              citations: monograph.citations,
            })
          );
        }

        const xPaymentHeader =
          typeof args.xPaymentHeader === "string" && args.xPaymentHeader.trim()
            ? args.xPaymentHeader.trim()
            : req.headers.get("x-payment");

        if (!xPaymentHeader) {
          const challenge = createX402Challenge({
            resource,
            priceUsd: monograph.aiPriceUsdc,
            description: `MCP x402 purchase for monograph ${monograph.monographNumber}: ${monograph.title}`,
            contentHash,
          });

          await trackEvent(
            "x402_challenge",
            `/api/mcp#purchase_full_monograph:${monograph.slug}`,
            monograph.slug,
            Number(monograph.aiPriceUsdc)
          );

          return jsonRpcSuccess(
            id,
            mcpToolPayload(
              {
                status: 402,
                error: "Payment Required",
                protocol: "x402",
                challenge,
              },
              true
            )
          );
        }

        const verification = await verifyAndConsumeX402Payment({
          headerValue: xPaymentHeader,
          expectedResource: resource,
          expectedContentHash: contentHash,
          expectedAmountUsd: monograph.aiPriceUsdc,
        });

        if (!verification.ok) {
          if (verification.status === 409) {
            await trackEvent(
              "x402_replay_blocked",
              `/api/mcp#purchase_full_monograph:${monograph.slug}`,
              monograph.slug
            );
          }
          return jsonRpcSuccess(
            id,
            mcpToolPayload(
              {
                status: verification.status,
                code: verification.code,
                error: verification.error,
                protocol: "x402",
              },
              true
            )
          );
        }

        await trackEvent(
          "x402_settled",
          `/api/mcp#purchase_full_monograph:${monograph.slug}`,
          monograph.slug,
          Number(monograph.aiPriceUsdc)
        );

        return jsonRpcSuccess(
          id,
          mcpToolPayload({
            status: 200,
            slug: monograph.slug,
            title: monograph.title,
            contentHash,
            receipt: verification,
            markdown: monograph.markdownFull,
            citations: monograph.citations,
          })
        );
      }

      if (toolName === "query_benchmark_dataset") {
        const datasetId = typeof args.id === "string" ? args.id.trim() : "";
        const format = args.format === "csv" ? "csv" : "json";

        if (!datasetId) {
          return jsonRpcSuccess(
            id,
            mcpToolPayload({ error: "Missing required argument: id" }, true)
          );
        }

        const dataset = getDatasetById(datasetId);
        if (!dataset) {
          return jsonRpcSuccess(
            id,
            mcpToolPayload({ error: "Dataset not found", id: datasetId }, true)
          );
        }

        const resource = `/api/v1/datasets/${dataset.id}`;
        const csvPayload = datasetToCsv(dataset);
        const contentHash = computeContentHash(csvPayload);

        const buildDatasetResponse = (receipt: unknown) =>
          format === "csv"
            ? {
                status: 200,
                id: dataset.id,
                title: dataset.title,
                format: "csv",
                contentHash,
                receipt,
                csv: csvPayload,
              }
            : {
                status: 200,
                id: dataset.id,
                title: dataset.title,
                format: "json",
                rowCount: dataset.rowCount,
                license: dataset.license,
                contentHash,
                receipt,
                columns: dataset.columns,
                rows: dataset.rows,
              };

        if (isProApiKeyAuthorized(req.headers.get("authorization"))) {
          return jsonRpcSuccess(
            id,
            mcpToolPayload(
              buildDatasetResponse({
                mode: "pro_api_key",
                settledAt: new Date().toISOString(),
              })
            )
          );
        }

        const xPaymentHeader =
          typeof args.xPaymentHeader === "string" && args.xPaymentHeader.trim()
            ? args.xPaymentHeader.trim()
            : req.headers.get("x-payment");

        if (!xPaymentHeader) {
          const challenge = createX402Challenge({
            resource,
            priceUsd: dataset.aiPriceUsdc,
            description: `MCP x402 dataset access: ${dataset.title}`,
            contentHash,
          });

          await trackEvent(
            "x402_challenge",
            `/api/mcp#query_benchmark_dataset:${dataset.id}`,
            dataset.id,
            Number(dataset.aiPriceUsdc)
          );

          return jsonRpcSuccess(
            id,
            mcpToolPayload(
              {
                status: 402,
                error: "Payment Required",
                protocol: "x402",
                challenge,
              },
              true
            )
          );
        }

        const verification = await verifyAndConsumeX402Payment({
          headerValue: xPaymentHeader,
          expectedResource: resource,
          expectedContentHash: contentHash,
          expectedAmountUsd: dataset.aiPriceUsdc,
        });

        if (!verification.ok) {
          if (verification.status === 409) {
            await trackEvent(
              "x402_replay_blocked",
              `/api/mcp#query_benchmark_dataset:${dataset.id}`,
              dataset.id
            );
          }
          return jsonRpcSuccess(
            id,
            mcpToolPayload(
              {
                status: verification.status,
                code: verification.code,
                error: verification.error,
                protocol: "x402",
              },
              true
            )
          );
        }

        await trackEvent(
          "x402_settled",
          `/api/mcp#query_benchmark_dataset:${dataset.id}`,
          dataset.id,
          Number(dataset.aiPriceUsdc)
        );

        return jsonRpcSuccess(id, mcpToolPayload(buildDatasetResponse(verification)));
      }

      return jsonRpcError(id, -32601, `Unknown MCP tool: ${toolName}`);
    }

    default:
      return jsonRpcError(id, -32601, `Method not found: ${body.method}`);
  }
}
