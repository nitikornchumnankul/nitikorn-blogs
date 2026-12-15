import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { MONOGRAPHS } from "@/data/monographs";
import type {
  AccessTier,
  Citation,
  Monograph,
  MonographSection,
  Sidenote,
  VideoBreakdown,
} from "@/types/research";

const PRO_GATE_MARKER = "<!-- PRO_GATE -->";
const WIDGET_REGEX = /^<!--\s*WIDGET:(inference-simulator|x402-anatomy)\s*-->$/;

interface RawCitationInput {
  id?: string;
  number?: number;
  title?: string;
  authors?: string[];
  venue?: string;
  year?: number;
  arxivId?: string;
  doi?: string;
  openAlexId?: string;
  url?: string;
  citedByCount?: number;
  verified?: boolean;
  bibtex?: string;
}

interface RawFrontmatter {
  slug?: string;
  monographNumber?: string;
  category?: string;
  title?: string;
  standfirst?: string;
  publishedAt?: string;
  updatedVersion?: string;
  readingTimeMinutes?: number;
  accessTier?: string;
  aiPriceUsdc?: string;
  humanSinglePriceUsd?: string;
  datasetId?: string;
  tags?: string[];
  executiveBrief?: {
    thesis?: string;
    bullets?: string[];
    investorImplication?: string;
    unitEconomicsMetric?: {
      label?: string;
      value?: string;
      delta?: string;
    };
  };
  videoBreakdown?: Partial<VideoBreakdown>;
  proDeliverables?: string[];
  sidenotes?: Sidenote[];
  citations?: RawCitationInput[];
}

function buildDefaultBibtex(cit: RawCitationInput, num: number): string {
  const firstAuthor = (cit.authors?.[0] || "Chumnankul").split(/\s+/).slice(-1)[0].toLowerCase().replace(/[^a-z0-9]/g, "");
  const year = cit.year || 2026;
  const key = `${firstAuthor || "author"}${year}_${num}`;
  const authorLine = (cit.authors && cit.authors.length > 0 ? cit.authors : ["Nitikorn Chumnankul"]).join(" and ");
  const parts = [
    `@article{${key},`,
    `  title={${cit.title || "Untitled Reference"}},`,
    `  author={${authorLine}},`,
    `  journal={${cit.venue || "arXiv preprint"}},`,
    `  year={${year}}`,
  ];
  if (cit.arxivId) parts[parts.length - 1] += ",";
  if (cit.arxivId) parts.push(`  eprint={${cit.arxivId}},`);
  if (cit.doi) parts.push(`  doi={${cit.doi}},`);
  if (cit.url) parts.push(`  url={${cit.url}}`);
  parts.push("}");
  return parts.join("\n");
}

function normalizeCitations(rawList?: RawCitationInput[]): Citation[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((c, idx) => {
    const num = typeof c.number === "number" ? c.number : idx + 1;
    const url =
      c.url ||
      (c.doi
        ? `https://doi.org/${c.doi}`
        : c.arxivId
          ? `https://arxiv.org/abs/${c.arxivId}`
          : "https://openalex.org");
    return {
      id: c.id || `cit-${num}`,
      number: num,
      title: c.title || `Reference ${num}`,
      authors: Array.isArray(c.authors) && c.authors.length > 0 ? c.authors : ["Nitikorn Chumnankul"],
      venue: c.venue || "Preprint / Technical Monograph",
      year: typeof c.year === "number" ? c.year : 2026,
      arxivId: c.arxivId,
      doi: c.doi,
      openAlexId: c.openAlexId,
      url,
      citedByCount: typeof c.citedByCount === "number" ? c.citedByCount : 0,
      verified: typeof c.verified === "boolean" ? c.verified : Boolean(c.doi || c.arxivId || c.openAlexId),
      bibtex: c.bibtex || buildDefaultBibtex(c, num),
    };
  });
}

function parseMarkdownSections(
  markdownChunk: string,
  slug: string,
  startIndex: number
): MonographSection[] {
  const lines = markdownChunk.replace(/\r\n/g, "\n").split("\n");
  const blocks: { title: string; rawLines: string[] }[] = [];
  let current: { title: string; rawLines: string[] } | null = null;
  let inFence = false;

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      inFence = !inFence;
    }
    if (!inFence && /^##\s+/.test(line)) {
      if (current) blocks.push(current);
      current = {
        title: line.replace(/^##\s+/, "").trim(),
        rawLines: [],
      };
    } else {
      if (!current) {
        if (line.trim() === "") continue;
        current = { title: "Overview", rawLines: [] };
      }
      current.rawLines.push(line);
    }
  }
  if (current) blocks.push(current);

  return blocks.map((blk, i) => {
    const seqNum = startIndex + i + 1;
    const numberStr = String(seqNum).padStart(2, "0");
    const paragraphs: string[] = [];
    let codeBlock: MonographSection["codeBlock"] | undefined;
    let callout: MonographSection["callout"] | undefined;
    let hasInteractiveWidget: MonographSection["hasInteractiveWidget"] | undefined;

    let paraBuf: string[] = [];
    const flushPara = () => {
      const joined = paraBuf.join(" ").trim();
      if (joined) paragraphs.push(joined);
      paraBuf = [];
    };

    const rawLines = blk.rawLines;
    for (let idx = 0; idx < rawLines.length; idx++) {
      const line = rawLines[idx];
      const trimmed = line.trim();

      // Widget marker: <!-- WIDGET:inference-simulator -->
      const widgetMatch = trimmed.match(WIDGET_REGEX);
      if (widgetMatch) {
        flushPara();
        hasInteractiveWidget = widgetMatch[1] as "inference-simulator" | "x402-anatomy";
        continue;
      }

      // Fenced code block: ```lang:filename.ext
      if (trimmed.startsWith("```")) {
        flushPara();
        const header = trimmed.slice(3).trim();
        const [langPart, filePart] = header.split(":");
        const language = (langPart || "text").trim();
        const filename = (filePart || `snippet.${language}`).trim();
        const codeLines: string[] = [];
        idx++;
        while (idx < rawLines.length && !rawLines[idx].trim().startsWith("```")) {
          codeLines.push(rawLines[idx]);
          idx++;
        }
        if (!codeBlock) {
          codeBlock = {
            language,
            filename,
            code: codeLines.join("\n"),
          };
        }
        continue;
      }

      // Blockquote callout: > [!NOTE] Label or > text
      if (trimmed.startsWith(">")) {
        flushPara();
        const quoteLines: string[] = [];
        let cursor = idx;
        while (cursor < rawLines.length && rawLines[cursor].trim().startsWith(">")) {
          quoteLines.push(rawLines[cursor].trim().replace(/^>\s?/, ""));
          cursor++;
        }
        idx = cursor - 1;

        let label = "TECHNICAL NOTE";
        let bodyLines = quoteLines;
        const firstLineMatch = quoteLines[0]?.match(/^\[!([A-Z]+)\]\s*(.*)$/i);
        if (firstLineMatch) {
          label = (firstLineMatch[2] || firstLineMatch[1]).trim();
          bodyLines = quoteLines.slice(1);
        }
        const body = bodyLines.join(" ").trim();
        if (body && !callout) {
          callout = { label, body };
        }
        continue;
      }

      if (trimmed === "") {
        flushPara();
        continue;
      }

      // Subheadings (### ...) stay readable as emphasized paragraph lead-ins
      if (/^###\s+/.test(trimmed)) {
        flushPara();
        paragraphs.push(trimmed.replace(/^###\s+/, "").trim());
        continue;
      }

      paraBuf.push(trimmed);
    }
    flushPara();

    return {
      id: `${slug}-sec-${numberStr}`,
      number: numberStr,
      title: blk.title,
      paragraphs,
      ...(codeBlock ? { codeBlock } : {}),
      ...(callout ? { callout } : {}),
      ...(hasInteractiveWidget ? { hasInteractiveWidget } : {}),
    };
  });
}

/**
 * Parses a Markdown monograph file with YAML frontmatter and optional `<!-- PRO_GATE -->` marker
 * into a strongly-typed `Monograph` object compatible with UI, HTTP 402, MCP, and SEO routes.
 */
export function parseMonographMarkdown(rawMarkdown: string, fallbackSlug: string): Monograph {
  const parsed = matter(rawMarkdown);
  const fm = (parsed.data || {}) as RawFrontmatter;
  const slug = (fm.slug || fallbackSlug).trim();
  const title = (fm.title || slug).trim();
  const accessTier: AccessTier = fm.accessTier === "OPEN" ? "OPEN" : "PRO";

  const body = parsed.content.replace(/\r\n/g, "\n").trim();
  const gateIdx = body.indexOf(PRO_GATE_MARKER);

  const freeChunk = gateIdx >= 0 ? body.slice(0, gateIdx).trim() : body;
  const proChunk = gateIdx >= 0 ? body.slice(gateIdx + PRO_GATE_MARKER.length).trim() : "";

  const freeSections = parseMarkdownSections(freeChunk, slug, 0);
  const proSections = proChunk ? parseMarkdownSections(proChunk, slug, freeSections.length) : [];

  const cleanBody = body.replace(PRO_GATE_MARKER, "").replace(/\n{3,}/g, "\n\n").trim();
  const wordCount = cleanBody.split(/\s+/).filter(Boolean).length;
  const readingTimeMinutes =
    typeof fm.readingTimeMinutes === "number"
      ? fm.readingTimeMinutes
      : Math.max(4, Math.ceil(wordCount / 210));

  const citations = normalizeCitations(fm.citations);
  const sidenotes: Sidenote[] = Array.isArray(fm.sidenotes) ? fm.sidenotes : [];

  const standfirst =
    fm.standfirst?.trim() ||
    freeSections[0]?.paragraphs[0]?.slice(0, 220) ||
    "Independent technical monograph by Nitikorn Chumnankul.";

  const markdownFull = [
    `# ${title}`,
    "",
    `> ${standfirst}`,
    "",
    cleanBody,
  ].join("\n");

  return {
    slug,
    monographNumber: fm.monographNumber || "MONOGRAPH",
    category: (fm.category || "SYSTEMS RESEARCH").toUpperCase(),
    title,
    standfirst,
    publishedAt: fm.publishedAt || new Date().toISOString().slice(0, 10),
    updatedVersion: fm.updatedVersion || "v1.0",
    readingTimeMinutes,
    accessTier,
    aiPriceUsdc: String(fm.aiPriceUsdc || "0.15"),
    humanSinglePriceUsd: String(fm.humanSinglePriceUsd || "1.50"),
    ...(fm.datasetId ? { datasetId: fm.datasetId } : {}),
    tags: Array.isArray(fm.tags) && fm.tags.length > 0 ? fm.tags : ["Research", "Engineering"],
    executiveBrief: {
      thesis: fm.executiveBrief?.thesis || standfirst,
      bullets:
        Array.isArray(fm.executiveBrief?.bullets) && fm.executiveBrief.bullets.length > 0
          ? fm.executiveBrief.bullets
          : freeSections.slice(0, 3).map((s) => `${s.number}. ${s.title}`),
      investorImplication:
        fm.executiveBrief?.investorImplication ||
        "Primary-source technical engineering analysis with reproducible models.",
      unitEconomicsMetric: {
        label: fm.executiveBrief?.unitEconomicsMetric?.label || "Agent Access Rail",
        value: fm.executiveBrief?.unitEconomicsMetric?.value || `$${fm.aiPriceUsdc || "0.15"} USDC`,
        delta: fm.executiveBrief?.unitEconomicsMetric?.delta || "HTTP 402 · Base eip155:8453",
      },
    },
    videoBreakdown: {
      title: fm.videoBreakdown?.title || `${title} — Technical Breakdown`,
      duration: fm.videoBreakdown?.duration || "12:00",
      youtubeUrl: fm.videoBreakdown?.youtubeUrl || "https://www.youtube.com/@nitikornchumnankul",
      keyTimestamp: fm.videoBreakdown?.keyTimestamp || "02:30",
      summary: fm.videoBreakdown?.summary || standfirst,
    },
    freeSections,
    proSections,
    proDeliverables:
      Array.isArray(fm.proDeliverables) && fm.proDeliverables.length > 0
        ? fm.proDeliverables
        : [
            "Full gated engineering formulation & implementation notes",
            `${citations.length} OpenAlex / arXiv verified citations + BibTeX`,
          ],
    sidenotes,
    citations,
    markdownFull,
  };
}

/**
 * Loads all drop-in `*.md` monographs from `content/monographs/` (ignoring `_TEMPLATE.md` and `README.md`).
 */
export function loadMarkdownMonographs(
  dirPath: string = path.join(process.cwd(), "content", "monographs")
): Monograph[] {
  if (!fs.existsSync(dirPath)) return [];

  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const results: Monograph[] = [];

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!entry.name.endsWith(".md")) continue;
    if (entry.name.startsWith("_") || entry.name.toLowerCase() === "readme.md") continue;

    const fallbackSlug = entry.name.replace(/\.md$/i, "");
    const raw = fs.readFileSync(path.join(dirPath, entry.name), "utf8");
    results.push(parseMonographMarkdown(raw, fallbackSlug));
  }

  return results;
}

/**
 * Returns the unified monograph catalog: drop-in `content/monographs/*.md` merged with
 * built-in `MONOGRAPHS` (disk files override matching slugs), sorted newest first.
 */
export function getAllMonographs(): Monograph[] {
  const bySlug = new Map<string, Monograph>();

  for (const builtIn of MONOGRAPHS) {
    bySlug.set(builtIn.slug, builtIn);
  }
  for (const fromDisk of loadMarkdownMonographs()) {
    bySlug.set(fromDisk.slug, fromDisk);
  }

  return Array.from(bySlug.values()).sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt)
  );
}

export function getMonographBySlugServer(slug: string): Monograph | undefined {
  return getAllMonographs().find((m) => m.slug === slug);
}
