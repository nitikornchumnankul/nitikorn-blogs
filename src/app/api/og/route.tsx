import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

const DEFAULTS = {
  title: "Independent Frontier Systems & AI Economics",
  category: "MONOGRAPH SERIES",
  citations: "17",
  price: "HTTP 402 · $0.10 USDC",
};

function sanitizeParam(
  value: string | null,
  fallback: string,
  maxLength: number
): string {
  if (!value) return fallback;
  const cleaned = value.replace(/[\r\n\t]+/g, " ").trim();
  if (!cleaned) return fallback;
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, maxLength - 1).trimEnd()}…`;
}

function formatCitationsLabel(raw: string): string {
  if (/^\d+$/.test(raw)) {
    return `${raw} VERIFIED CITATIONS`;
  }
  return raw.toUpperCase();
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const title = sanitizeParam(
      searchParams.get("title"),
      DEFAULTS.title,
      120
    );
    const category = sanitizeParam(
      searchParams.get("category"),
      DEFAULTS.category,
      48
    ).toUpperCase();
    const citationsRaw = sanitizeParam(
      searchParams.get("citations"),
      DEFAULTS.citations,
      32
    );
    const price = sanitizeParam(
      searchParams.get("price"),
      DEFAULTS.price,
      40
    ).toUpperCase();

    const citationsLabel = formatCitationsLabel(citationsRaw);
    const titleFontSize =
      title.length > 85 ? 40 : title.length > 52 ? 48 : 56;

    return new ImageResponse(
      (
        <div
          style={{
            width: "1200px",
            height: "630px",
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#F9F8F4",
            padding: "36px",
            fontFamily: "sans-serif",
            color: "#141413",
          }}
        >
          {/* Architectural 1px Swiss Editorial Border Frame */}
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              border: "1px solid #E2DFD7",
              backgroundColor: "#F9F8F4",
              padding: "48px 52px",
            }}
          >
            {/* Top Row: Archival Carmine Eyebrow + Protocol Indicator */}
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                width: "100%",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: "24px",
                    height: "2px",
                    backgroundColor: "#9E2A2B",
                    marginRight: "14px",
                    display: "flex",
                  }}
                />
                <span
                  style={{
                    fontSize: "18px",
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    color: "#9E2A2B",
                  }}
                >
                  {category}
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                  border: "1px solid #E2DFD7",
                  padding: "6px 14px",
                  fontSize: "14px",
                  letterSpacing: "0.08em",
                  color: "#4A4945",
                  backgroundColor: "#FFFFFF",
                }}
              >
                MCP · X402 · OPENALEX
              </div>
            </div>

            {/* Center Editorial Title + Prussian Teal Pill */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                marginTop: "12px",
                marginBottom: "12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontFamily: "Georgia, serif",
                  fontSize: `${titleFontSize}px`,
                  fontWeight: 700,
                  lineHeight: 1.16,
                  letterSpacing: "-0.02em",
                  color: "#141413",
                  marginBottom: "30px",
                }}
              >
                {title}
              </div>

              {/* Prussian Teal Pill: Citations & HTTP 402 Price */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#1D4E5F",
                    color: "#F9F8F4",
                    padding: "10px 20px",
                    borderRadius: "9999px",
                    fontSize: "16px",
                    fontWeight: 600,
                    letterSpacing: "0.08em",
                  }}
                >
                  <span>{`${citationsLabel}  ·  ${price}`}</span>
                </div>
              </div>
            </div>

            {/* Bottom Architectural Rule */}
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                borderTop: "1px solid #E2DFD7",
                paddingTop: "22px",
                width: "100%",
              }}
            >
              <span
                style={{
                  fontSize: "16px",
                  fontWeight: 600,
                  letterSpacing: "0.14em",
                  color: "#141413",
                }}
              >
                NITIKORN INDEPENDENT RESEARCH · US &amp; SINGAPORE
              </span>

              <span
                style={{
                  fontSize: "15px",
                  letterSpacing: "0.06em",
                  color: "#6E6C65",
                }}
              >
                /llms.txt · /api/mcp
              </span>
            </div>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
      }
    );
  } catch {
    return new ImageResponse(
      (
        <div
          style={{
            width: "1200px",
            height: "630px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "64px",
            backgroundColor: "#F9F8F4",
            color: "#141413",
            border: "1px solid #E2DFD7",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "20px",
              fontWeight: 700,
              color: "#9E2A2B",
              marginBottom: "18px",
            }}
          >
            MONOGRAPH SERIES
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: "Georgia, serif",
              fontSize: "52px",
              fontWeight: 700,
            }}
          >
            NITIKORN Independent Research
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
      }
    );
  }
}
