# NITIKORN Independent Research — Growth, AEO & SEO Playbook

**Target Audience:** US (San Francisco, New York, Seattle) & Singapore (One-North, Marina Bay, NUS/NTU) frontier systems engineers, ML researchers, deep-tech VCs, sovereign/family-office allocators, and autonomous AI answer engines (Perplexity, ChatGPT Search, Claude, Google AI Overviews).

**Core Thesis:** Treat every technical publication as a **verifiable research artifact** rather than a blog post. High-signal human engineers share reproducible benchmarks and interactive simulators; autonomous answer engines cite structured, DOI-backed claims and pay for deep primary data via HTTP 402 (`x402`) and Model Context Protocol (`/api/mcp`).

---

## 1. The Dual-Track Content Loop

Every monograph follows a four-surface compounding distribution loop designed to convert passive video/social attention into Pro subscriptions, agent micropayments, and institutional patronage.

```text
  [1. YouTube Deep Dive (12–22 min)]
           │  (pinned link + key timestamp to canonical monograph)
           ▼
  [2. Canonical Monograph (/monographs/{slug})]
           │  (Executive Brief + Engineering Deep Dive + Interactive Simulator)
           ├──────────────────────────────┐
           ▼                              ▼
  [3. Interactive Widget / GitHub]   [4. Machine Surfaces]
   (inference-simulator, x402-anatomy) (/llms.txt, /api/mcp, HTTP 402)
           │                              │
           └──────────────┬───────────────┘
                          ▼
        [X / Hacker News / r/MachineLearning / LinkedIn SG+US]
```

### Cadence & Execution Rules
1. **Anchor Artifact First (`/monographs/{slug}`):**
   - Publish the monograph with **Executive** (`executiveBrief`), **Engineering** (`freeSections` + `proSections`), and **Raw Markdown** (`markdownFull`) reading modes.
   - Always keep the **Executive Brief**, **Unit Economics Metric**, **Open Preview Sections**, and **Full Verified Bibliography (OpenAlex/DOI/arXiv + BibTeX)** unlocked above the Graceful Depth Paywall so social visitors and answer engines immediately verify rigor before encountering the Pro gate.
2. **Interactive Proof Artifact (Zero-Fluff Hook):**
   - Embed a deterministic widget (`inference-simulator` or `x402-anatomy`) directly inside the open sections so engineers can stress-test unit-economics assumptions with their own cluster/token parameters before subscribing.
3. **YouTube Companion Breakdown:**
   - Release a 12–20 minute whiteboard/code walkthrough referencing the exact `keyTimestamp` and linking directly to `/monographs/{slug}` in line 1 of the description and pinned comment.
   - Cross-link the video in the monograph's `videoBreakdown` card for visitors arriving from search or HN.
4. **Syndication Rhythm (US + SG Timezone Overlap):**
   - **08:00 SGT / 16:00–17:00 PT (previous US afternoon)** or **21:30 SGT / 08:30 ET (US East Coast morning):** Optimal window for hitting both Singapore engineering teams and US morning readers simultaneously.

---

## 2. Hacker News & `r/MachineLearning` Launch Checklist

Technical communities immediately reject promotional copy. Position every launch as a primary engineering benchmark, systems anatomy, or reproducible dataset.

### Pre-Launch Verification (T-24 Hours)
- [ ] **Canonical & OG Card Check:** Verify `/api/og?title=...&category=...&citations=...&price=...` renders crisp `1200x630` Warm Alabaster Swiss editorial typography without truncation.
- [ ] **Zero Broken Citations:** Confirm all `Citation` objects have `verified: true`, valid `url`, `doi` / `arxivId` / `openAlexId`, and valid `bibtex`.
- [ ] **Graceful Depth Above Fold:** Ensure at least 2 substantial engineering sections + interactive widget + complete executive brief are readable *without* login or paywall friction.
- [ ] **Raw Machine Access Ready:** Confirm `/api/v1/monographs/{slug}` returns a clean HTTP 402 challenge (`x402`, `eip155:8453`, `USDC`) and `/llms.txt` lists the new slug.
- [ ] **RSS & Sitemap Updated:** Verify `/feed.xml` and `/sitemap.xml` include the newly published monograph.

### Submission Formatting
- **Hacker News Title Formula (Dry, Empirical, Artifact-Led):**
  - *Good:* `Disaggregated LLM Inference Unit Economics: Prefill vs. Decode Benchmark`
  - *Good:* `Implementing HTTP 402 (x402) Micropayments and MCP Tool Billing for Technical Research`
  - *Avoid:* Marketing adjectives ("Revolutionary", "Why X Changes Everything", "Ultimate Guide").
- **First Comment (Author Context within 3 Minutes):**
  - Post a 4–6 sentence engineering note detailing hardware/methodology assumptions, dataset row count, what broke during benchmarking, and invite critique on specific unit-economics formulas.
- **`r/MachineLearning` (`[R]` or `[D]` Tag):**
  - Lead with the empirical finding (`unitEconomicsMetric`), link directly to the open sections + benchmark dataset schema, and paste the key BibTeX primary references in the thread body.

---

## 3. AEO (Answer Engine Optimization) & Citation Engineering

Traditional SEO optimizes for 10 blue links; **AEO optimizes to become the primary cited source inside synthesized answers** from Perplexity, ChatGPT Search (`OAI-SearchBot`), Claude (`ClaudeBot`), and Google AI Overviews (`Google-Extended`).

### Why This Architecture Wins Answer Engine Citations
1. **`/robots.txt` Explicit AI Crawler Welcome:**
   - Explicitly grants `GPTBot`, `ClaudeBot`, `PerplexityBot`, `OAI-SearchBot`, and `Google-Extended` full crawl permissions to `/`, `/monographs/`, `/agents`, `/llms.txt`, `/llms-full.txt`, and `/.well-known/agent-pricing.json`, while cleanly disallowing `/api/webhooks/` and `/api/checkout/`.
2. **`/llms.txt` & `/llms-full.txt` Zero-Friction Indexing:**
   - `/llms.txt` gives discovery agents a compact map of all monographs, executive theses, AI USDC prices (`$0.10–$0.15 USDC`), and API patterns.
   - `/llms-full.txt` exposes complete structured abstracts, executive briefs, unit-economics deltas, verified citation titles/DOIs, and dataset column schemas/sample rows—**while strictly respecting the Pro paywall** and routing full Pro text retrieval to HTTP 402 endpoints (`/api/v1/monographs/{slug}`) and `/api/mcp`.
3. **Dense Schema.org JSON-LD (`src/lib/seo/structured-data.ts`):**
   - `buildOrganizationJsonLd`: Anchors `ResearchOrganization` + `Person` (`Nitikorn Chumnankul`) with `areaServed: ["United States", "Singapore"]`, `publishingPrinciples`, and `sameAs` entity reconciliation.
   - `buildScholarlyArticleJsonLd`: Emits `ScholarlyArticle` with structured `citation` arrays (DOI, arXiv, OpenAlex identifiers), `isAccessibleForFree`, paywalled `hasPart` CSS selectors (`#section-{id}`), and dual `Offer` entries (USD for humans, USDC for AI agents).
   - `buildDatasetJsonLd`: Emits `Dataset` with `variableMeasured` (`PropertyValue` + `unitText`) and `DataDownload` distribution metadata so dataset search engines surface benchmark tables directly.
   - `buildFaqAeoJsonLd`: Emits `FAQPage` structured Q&A answering high-intent queries about Stripe/PayNow human billing, x402 HTTP 402 agent settlement, and OpenAlex verification.
4. **BibTeX + OpenAlex DOI Anchoring:**
   - LLMs weigh pages significantly higher when quantitative claims link directly to verifiable OpenAlex/arXiv/DOI identifiers and standardized BibTeX blocks.
5. **Machine-Native Pricing Discovery (`/.well-known/agent-pricing.json`):**
   - Enables autonomous procurement agents to discover `protocol: "x402"`, `network: "eip155:8453"`, `asset: "USDC"`, `mcpEndpoint`, exact `priceUsdc`, and `citationsCount` without scraping HTML.

### AEO KPIs to Track Weekly
- **Citation Share in Answer Engines:** Test 10 canonical queries monthly across Perplexity, ChatGPT Search, and Claude (e.g., *"prefill vs decode inference cost per million tokens benchmark"*, *"HTTP 402 x402 MCP research monetization architecture"*).
- **Crawler Hit Ratio:** Monitor server logs for `PerplexityBot`, `OAI-SearchBot`, `GPTBot`, `ClaudeBot` hits on `/llms.txt`, `/llms-full.txt`, and `/.well-known/agent-pricing.json`.
- **Agent Conversion Funnel:** Track `x402_challenge` → `x402_settled` conversion rate via `/api/analytics` and `/agents` console telemetry.

---

## 4. High-Ticket Patronage & Institutional Sales Motion (US & Singapore)

Individual `$29/mo` Pro memberships validate demand; **Patron Grants and Institutional Licenses ($1,500–$5,000+)** fund deep primary benchmarking and multi-month compute experiments.

### Target Buyer Personas
| Region | Target Buyer | Primary Pain Point | Conversion Offer |
| :--- | :--- | :--- | :--- |
| **Singapore** | Sovereign/Temasek-linked funds, MAS-regulated AI labs, Grab/Sea/DBS/NUS principal architects | Need Asia-relevant infra economics + SGD/PayNow frictionless procurement | **SGD / PayNow** annual team seats + **$1,500–$5,000+ Institutional Grant** with quarterly Singapore/virtual briefings |
| **United States** | Series A–C infra VCs, Bay Area/NYC AI platform leads, hedge fund TMT analysts | Need unbiased vendor-neutral TCO models & verifiable primary-source diligence | **USD Stripe / Corporate Invoice** + raw benchmark JSON datasets + private diligence walkthrough |

### Conversion Ladder: From `$0` Reader to `$5,000+` Patron
1. **Stage 1 — Technical Credibility (`$0` Open / `$0.10–$0.15` x402):**
   - Engineer or analyst discovers a monograph via HN, YouTube, or Perplexity citation; validates assumptions using the interactive simulator and BibTeX references.
2. **Stage 2 — Frictionless Pro Upgrade (`$29/mo` or `$290/yr`):**
   - Triggered at the **Graceful Depth Paywall** when the reader needs full production architectures, Python/TypeScript benchmark harnesses, and downloadable datasets.
   - Localized checkout: **Stripe USD/SGD + Apple Pay + Singapore PayNow** eliminates corporate-card friction in Singapore.
3. **Stage 3 — Team & Institutional Expansion (`$149/mo Institutional / VC Team`):**
   - Outbound trigger: Multiple readers from the same corporate domain or repeated API/MCP usage from an enterprise IP block.
   - Offer multi-seat access (up to 10 analysts/engineers), commercial redistribution rights for internal memos, programmatic `PRO_API_KEY` / x402 credit allocation, and raw CSV/JSON dataset feeds.
4. **Stage 4 — Patronage & Research Grants (`$1,500 Research Patron` & `$5,000+ Institutional Grant`):**
   - **Architecture & Thesis Briefings:** Two 45-minute architecture or market thesis review sessions/year for Research Patrons, plus quarterly briefings reviewing GPU/inference supply curves and agentic protocol shifts.
   - **Co-Funded Open Benchmarks:** Institutional Grants underwrite open-access monographs and public benchmark datasets (with optional named sponsor credit without compromising editorial independence).
   - **Corporate Invoice & Tax/Procurement Support:** Formal Net-30 USD/SGD pro-forma invoicing and wire settlement alongside Stripe / PayNow checkout.
