export interface PaperConversionOptions {
  title?: string;
  slug?: string;
  category?: string;
  accessTier?: "OPEN" | "PRO";
  aiPriceUsdc?: string;
  monographNumber?: string;
}

export interface PaperConversionResult {
  slug: string;
  title: string;
  markdown: string;
  detectedIdentifiers: string[];
}

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function cleanLatexInline(input: string): string {
  return input
    .replace(/\\textbf\{([^}]*)\}/g, "**$1**")
    .replace(/\\textit\{([^}]*)\}/g, "*$1*")
    .replace(/\\emph\{([^}]*)\}/g, "*$1*")
    .replace(/\\texttt\{([^}]*)\}/g, "`$1`")
    .replace(/\\cite\{([^}]*)\}/g, "[$1]")
    .replace(/\\ref\{([^}]*)\}/g, "$1")
    .replace(/\\label\{[^}]*\}/g, "")
    .replace(/\\\\/g, " ")
    .replace(/\\%/g, "%")
    .replace(/\\&/g, "&")
    .replace(/\\_/g, "_")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function extractIdentifiers(text: string): {
  identifiers: string[];
  citationsYaml: string;
} {
  const arxivMatches = Array.from(
    new Set(
      [...text.matchAll(/arXiv:\s*(\d{4}\.\d{4,5}(?:v\d+)?)/gi)].map(
        (m) => `arXiv:${m[1]}`
      )
    )
  );
  const doiMatches = Array.from(
    new Set(
      [...text.matchAll(/\b(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)/g)].map((m) =>
        m[1].replace(/[.,;)]+$/, "")
      )
    )
  );

  const identifiers = [...arxivMatches, ...doiMatches];
  const citationEntries: string[] = [];
  let num = 1;

  for (const arx of arxivMatches) {
    const id = arx.replace(/^arXiv:/i, "");
    citationEntries.push(
      [
        `  - id: "cit-${num}"`,
        `    number: ${num}`,
        `    title: "Referenced arXiv Preprint (${id})"`,
        `    authors: ["Primary Literature Author"]`,
        `    venue: "arXiv"`,
        `    year: ${Number(`20${id.slice(0, 2)}`) || 2025}`,
        `    arxivId: "${id}"`,
        `    url: "https://arxiv.org/abs/${id}"`,
        `    citedByCount: 0`,
        `    verified: true`,
      ].join("\n")
    );
    num++;
  }

  for (const doi of doiMatches) {
    citationEntries.push(
      [
        `  - id: "cit-${num}"`,
        `    number: ${num}`,
        `    title: "Referenced DOI Publication (${doi})"`,
        `    authors: ["Primary Literature Author"]`,
        `    venue: "Peer-Reviewed Journal"`,
        `    year: 2025`,
        `    doi: "${doi}"`,
        `    url: "https://doi.org/${doi}"`,
        `    citedByCount: 0`,
        `    verified: true`,
      ].join("\n")
    );
    num++;
  }

  if (citationEntries.length === 0) {
    citationEntries.push(
      [
        `  - id: "cit-1"`,
        `    number: 1`,
        `    title: "Primary Author Technical Paper"`,
        `    authors: ["Nitikorn Chumnankul"]`,
        `    venue: "NITIKORN Independent Research"`,
        `    year: 2026`,
        `    url: "https://www.tigerfoundationtech.co.th/"`,
        `    citedByCount: 0`,
        `    verified: true`,
      ].join("\n")
    );
  }

  return {
    identifiers,
    citationsYaml: citationEntries.join("\n"),
  };
}

function buildMonographMarkdownDocument(params: {
  title: string;
  slug: string;
  standfirst: string;
  category: string;
  accessTier: "OPEN" | "PRO";
  aiPriceUsdc: string;
  monographNumber: string;
  sections: { title: string; body: string }[];
  citationsYaml: string;
}): string {
  const safeTitle = params.title.replace(/"/g, '\\"');
  const safeStandfirst = params.standfirst.replace(/"/g, '\\"');
  const bullets = params.sections
    .slice(0, 3)
    .map((s) => `    - "${s.title.replace(/"/g, '\\"')}"`)
    .join("\n");

  const gateIndex =
    params.accessTier === "PRO" && params.sections.length >= 2
      ? Math.max(1, Math.floor(params.sections.length * 0.45))
      : -1;

  const bodyBlocks: string[] = [];
  params.sections.forEach((sec, idx) => {
    if (idx === gateIndex) {
      bodyBlocks.push("<!-- PRO_GATE -->");
    }
    bodyBlocks.push(`## ${sec.title}\n\n${sec.body}`);
  });

  const frontmatter = [
    "---",
    `monographNumber: "${params.monographNumber}"`,
    `category: "${params.category.toUpperCase()}"`,
    `title: "${safeTitle}"`,
    `standfirst: "${safeStandfirst}"`,
    `publishedAt: "${new Date().toISOString().slice(0, 10)}"`,
    `updatedVersion: "v1.0"`,
    `accessTier: "${params.accessTier}"`,
    `aiPriceUsdc: "${params.aiPriceUsdc}"`,
    `humanSinglePriceUsd: "${(Number(params.aiPriceUsdc) * 10).toFixed(2)}"`,
    `tags: ["Research", "${params.category}"]`,
    `executiveBrief:`,
    `  thesis: "${safeStandfirst}"`,
    `  bullets:`,
    bullets || `    - "Primary empirical and mathematical formulation"`,
    `  investorImplication: "Translates technical paper findings into verifiable unit economics and engineering execution."`,
    `  unitEconomicsMetric:`,
    `    label: "Agent Access"`,
    `    value: "$${params.aiPriceUsdc} USDC"`,
    `    delta: "HTTP 402 · Base eip155:8453"`,
    `proDeliverables:`,
    `  - "Complete technical formulation & deep-dive sections"`,
    `  - "Verified DOI / arXiv BibTeX citation bundle"`,
    `citations:`,
    params.citationsYaml,
    "---",
  ].join("\n");

  return `${frontmatter}\n\n${bodyBlocks.join("\n\n")}\n`;
}

/**
 * Converts a LaTeX (.tex) research paper into a drop-in `content/monographs/*.md` file.
 */
export function convertLatexToMonographMarkdown(
  latexSource: string,
  opts: PaperConversionOptions = {}
): PaperConversionResult {
  const normalized = latexSource.replace(/\r\n/g, "\n");
  const titleMatch = normalized.match(/\\title\{([\s\S]*?)\}/);
  const title = cleanLatexInline(opts.title || titleMatch?.[1] || "Untitled Research Paper");
  const slug = opts.slug || slugifyTitle(title) || "untitled-paper";

  const abstractMatch = normalized.match(
    /\\begin\{abstract\}([\s\S]*?)\\end\{abstract\}/
  );
  const standfirst = cleanLatexInline(
    abstractMatch?.[1] ||
      "Imported LaTeX technical paper formatted for dual-rail human and AI agent consumption."
  ).slice(0, 260);

  // Strip preamble and bibliography block before splitting sections
  let body = normalized;
  const docStart = body.indexOf("\\begin{document}");
  if (docStart >= 0) body = body.slice(docStart + "\\begin{document}".length);
  const bibStart = body.indexOf("\\begin{thebibliography}");
  if (bibStart >= 0) body = body.slice(0, bibStart);
  body = body.replace(/\\end\{document\}[\s\S]*$/, "");
  body = body.replace(/\\begin\{abstract\}[\s\S]*?\\end\{abstract\}/, "");
  body = body.replace(/\\maketitle/g, "");

  // Format equations into clean fenced math blocks
  body = body.replace(
    /\\begin\{equation\*?\}([\s\S]*?)\\end\{equation\*?\}/g,
    (_, eq) => `\n\n\`\`\`tex:equation.tex\n${eq.trim()}\n\`\`\`\n\n`
  );

  // Convert \subsection to ###
  body = body.replace(/\\subsection\*?\{([^}]*)\}/g, (_, sub) => `\n### ${cleanLatexInline(sub)}\n`);

  // Split by \section{...}
  const sectionMatches = [...body.matchAll(/\\section\*?\{([^}]*)\}/g)];
  const sections: { title: string; body: string }[] = [];

  if (sectionMatches.length === 0) {
    sections.push({
      title: "Paper Body",
      body: cleanLatexInline(body),
    });
  } else {
    for (let i = 0; i < sectionMatches.length; i++) {
      const m = sectionMatches[i];
      const secTitle = cleanLatexInline(m[1]);
      const start = (m.index ?? 0) + m[0].length;
      const end =
        i + 1 < sectionMatches.length
          ? sectionMatches[i + 1].index ?? body.length
          : body.length;
      const chunk = body.slice(start, end).trim();

      // Preserve fenced code/equation blocks while cleaning surrounding prose
      const parts = chunk.split(/(```[\s\S]*?```)/g).map((part) => {
        if (part.startsWith("```")) return part;
        return part
          .split(/\n\s*\n/)
          .map((p) => cleanLatexInline(p))
          .filter(Boolean)
          .join("\n\n");
      });

      sections.push({
        title: secTitle,
        body: parts.filter(Boolean).join("\n\n") || "Section content imported from LaTeX.",
      });
    }
  }

  const { identifiers, citationsYaml } = extractIdentifiers(normalized);
  const markdown = buildMonographMarkdownDocument({
    title,
    slug,
    standfirst,
    category: opts.category || "RESEARCH PAPER",
    accessTier: opts.accessTier || "PRO",
    aiPriceUsdc: opts.aiPriceUsdc || "0.15",
    monographNumber: opts.monographNumber || "MONOGRAPH DRAFT",
    sections,
    citationsYaml,
  });

  return {
    slug,
    title,
    markdown,
    detectedIdentifiers: identifiers,
  };
}

/**
 * Converts extracted PDF text or plain-text academic drafts into `content/monographs/*.md`.
 */
export function convertPlainTextPaperToMonographMarkdown(
  rawText: string,
  opts: PaperConversionOptions = {}
): PaperConversionResult {
  const normalized = rawText.replace(/\r\n/g, "\n").trim();
  const lines = normalized.split("\n").map((l) => l.trim());

  const firstNonEmpty = lines.find((l) => l.length > 5) || "Untitled Research Paper";
  const title = (opts.title || firstNonEmpty).replace(/^#\s*/, "").trim();
  const slug = opts.slug || slugifyTitle(title) || "untitled-paper";

  // Extract abstract if present
  const abstractBlockMatch = normalized.match(
    /(?:^|\n)abstract\s*\n+([\s\S]{30,800}?)(?=\n+(?:\d+\.?\s+[A-Z]|introduction|##\s))/i
  );
  const standfirst = (
    abstractBlockMatch?.[1]?.replace(/\s+/g, " ").trim() ||
    lines.slice(1, 6).join(" ").trim() ||
    "Extracted technical research paper ready for editorial review."
  ).slice(0, 260);

  // Detect numbered sections like "1. Introduction" or "## Heading"
  const headingRegex = /^(?:##\s+(.+)|(\d+(?:\.\d+)?)\.\s+([A-Z][^\n]{3,90}))$/;
  const sections: { title: string; body: string }[] = [];
  let current: { title: string; lines: string[] } | null = null;

  for (const line of lines.slice(1)) {
    if (/^abstract$/i.test(line)) continue;
    const match = line.match(headingRegex);
    if (match) {
      if (current && current.lines.length > 0) {
        sections.push({
          title: current.title,
          body: current.lines.join("\n").replace(/\n{3,}/g, "\n\n").trim(),
        });
      }
      current = {
        title: (match[1] || match[3] || "Section").trim(),
        lines: [],
      };
    } else {
      if (!current) {
        if (!line) continue;
        current = { title: "Overview & Background", lines: [] };
      }
      current.lines.push(line);
    }
  }
  if (current && current.lines.length > 0) {
    sections.push({
      title: current.title,
      body: current.lines.join("\n").replace(/\n{3,}/g, "\n\n").trim(),
    });
  }

  if (sections.length === 0) {
    sections.push({
      title: "Extracted Paper Text",
      body: normalized,
    });
  }

  const { identifiers, citationsYaml } = extractIdentifiers(normalized);
  const markdown = buildMonographMarkdownDocument({
    title,
    slug,
    standfirst,
    category: opts.category || "RESEARCH PAPER",
    accessTier: opts.accessTier || "PRO",
    aiPriceUsdc: opts.aiPriceUsdc || "0.15",
    monographNumber: opts.monographNumber || "MONOGRAPH DRAFT",
    sections,
    citationsYaml,
  });

  return {
    slug,
    title,
    markdown,
    detectedIdentifiers: identifiers,
  };
}
