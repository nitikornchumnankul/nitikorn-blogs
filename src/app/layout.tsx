import type { Metadata } from "next";
import "@fontsource/newsreader/400.css";
import "@fontsource/newsreader/400-italic.css";
import "@fontsource/newsreader/500.css";
import "@fontsource/newsreader/600.css";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "NITIKORN — Independent Frontier Systems & AI Economics Research",
    template: "%s | NITIKORN Research",
  },
  description:
    "Independent research by Nitikorn Chumnankul (Quantum Algorithm Researcher, Cloud Systems Architect & IBM 2026 Qiskit Fall Fest Mentor). Rigorous monographs on QAOA/QUBO, AI infrastructure economics, AWS/Azure/Istio cloud pipelines, and HTTP 402 / MCP agent commerce for US & Singapore engineers and investors.",
  keywords: [
    "Nitikorn Chumnankul",
    "quantum optimization",
    "QAOA",
    "QUBO",
    "VQE",
    "IBM Qiskit Fall Fest Mentor",
    "smart energy grid optimization",
    "BESS",
    "AI infrastructure economics",
    "AWS Azure Kubernetes Istio",
    "ETL data warehousing",
    "HTTP 402",
    "x402 protocol",
    "Model Context Protocol",
    "OpenAlex research",
  ],
  authors: [{ name: "Nitikorn Chumnankul" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "NITIKORN Independent Research",
    title: "NITIKORN — Independent Frontier Systems & AI Economics Research",
    description:
      "Primary-source engineering monographs, verifiable citations, and HTTP 402 / MCP agent commerce.",
    images: [
      {
        url: "/api/og?title=Independent%20Frontier%20Systems%20%26%20AI%20Economics&category=MONOGRAPH%20SERIES&citations=17&price=HTTP%20402%20%C2%B7%20%240.10",
        width: 1200,
        height: 630,
        alt: "NITIKORN Independent Research",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "NITIKORN — Independent Frontier Systems & AI Economics Research",
    description:
      "Technical monographs, interactive benchmarks, and machine-native x402 / MCP endpoints.",
  },
  alternates: {
    types: {
      "application/rss+xml": "/feed.xml",
    },
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('nitikorn-theme');
    var theme = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-canvas text-ink antialiased selection:bg-editorial/15 selection:text-ink">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
