# Project Charter: `nitikorn-blogs` — Next-Gen Research & AI-Commerce Hub

## 1. Mission & Positioning
`nitikorn-blogs` is an English-first independent technical and scientific research publication engineered for **US & Singapore software engineers, frontier AI/systems researchers, and institutional/venture investors**. It unifies:
- **RECTO Editorial Hub:** Tactile personal studio experience (Hero Card Fan, 4 deep-linkable tabs, Bento Grid, Scroll-Filling Track Record Timeline, persistent Light/Dark themes).
- **Distill / Tufte Reading Sanctuary:** Progressive rail collapse (`>=1400px` 3-col, `1140–1399px` 2-col + sticky TOC pill, `<1140px` 1-col), live interactive simulation widgets, and hover-linked verified arXiv/OpenAlex citations.
- **Dual-Audience Monetization:**
  1. **Human:** Research Patronage ("Library Endowment Plaque" supporting Stripe USD/SGD, Apple Pay, Singapore PayNow, Base USDC, and Institutional Wire Invoices) + Graceful Depth Paywall (`Pro Insight` & `Institutional / VC`).
  2. **AI Agents:** Machine-native **HTTP 402 (`x402`)** pay-per-monograph/dataset endpoints, `/llms.txt`, `/.well-known/agent-pricing.json`, and a **Remote MCP JSON-RPC 2.0 Server** (`/api/mcp`) hardened against 2026 x402 security vulnerabilities (strict URI + SHA-256 contentHash binding, single-use nonce anti-replay guard).

---

## 2. Role Matrix & Workstream Assignments

| Workstream | Disciplines Covered | Core Responsibilities & Deliverables |
| :--- | :--- | :--- |
| **Phase 0: PM & Architecture** | Project Manager, Staff Architect | Scaffolding (`package.json`, TypeScript, Tailwind v4), shared contracts (`src/types/research.ts`), design system tokens (`globals.css`, `layout.tsx`), governance & auth docs, final integration & verification. |
| **Workstream 1: Data & Scientific Literature** | Data Scientist, Data Engineer, Scientific-Literature Specialist, Data Analyst | 3 Frontier Monographs (`src/data/monographs.ts`), 2 Quantitative Datasets (`src/data/datasets.ts`), Channel & Track Record datasets (`src/data/profile-and-channel.ts`), Privacy-first Analytics Store & API (`/api/analytics`), OpenAlex enrichment CLI (`scripts/enrich-openalex.mjs`). |
| **Workstream 2: Payment Gateway & AI Commerce** | Payment Gateway Engineer, AI-402 / MCP Protocol Engineer | Canonical Pricing (`src/lib/payments/pricing.ts`), Hardened x402 Protocol (`src/lib/payments/x402.ts`), Stripe Checkout + SG PayNow (`src/lib/payments/stripe.ts`), Gated APIs (`/api/v1/monographs/[slug]`, `/api/v1/datasets/[id]`), Remote MCP Server (`/api/mcp`), Checkout/Webhook/Invoice routes. |
| **Workstream 3: SEO, AEO & Growth Marketing** | SEO Engineer, AEO Engineer, Product & Growth Marketer | `/llms.txt` & `/llms-full.txt`, `/.well-known/agent-pricing.json`, `robots.ts`, `sitemap.ts`, `/feed.xml`, JSON-LD (`ScholarlyArticle`, `Dataset`, `Organization`, `FAQPage`), Dynamic Swiss OG Card (`/api/og`), GTM Playbook (`docs/GROWTH_AEO_SEO_PLAYBOOK.md`). |
| **Workstream 4: UX/UI & Frontend Engineering** | Principal UX/UI Designer, Senior Frontend Software Engineer | "Archival Paper & Prussian Ink" visual system, `Masthead`, `HeroCardFan`, `RectoTabsHub` (4 tabs + Bento + Scroll Timeline), `InteractiveInferenceChart`, `Agent402Simulator`, `MonographReader`, `PatronageModal`, `FooterColophon`, App Router pages. |

---

## 3. Architecture Overview

```text
+-------------------------------------------------------------------------+
| HUMAN READERS (US / SG Engineers, Researchers, VCs)                     |
|  -> / (RECTO Hub: Hero Card Fan + 4 Deep-Linkable Tabs)                 |
|  -> /monographs/[slug] (Distill/Tufte 3-Col + Interactive Simulator)    |
|  -> Checkout: Stripe (USD/SGD, Apple Pay, PayNow) | Wire | USDC Grant   |
+-------------------------------------------------------------------------+
                                   |
                                   v
+-------------------------------------------------------------------------+
| SHARED RESEARCH & VERIFICATION CORE (Next.js App Router + TypeScript)   |
|  -> src/data/monographs.ts & datasets.ts (OpenAlex / arXiv verified)    |
|  -> src/lib/analytics/store.ts (Funnel + Human vs AI Revenue Telemetry) |
+-------------------------------------------------------------------------+
                                   ^
                                   |
+-------------------------------------------------------------------------+
| AUTONOMOUS AI AGENTS & ANSWER ENGINES (Claude, GPT, Perplexity, Custom) |
|  -> Discovery: /llms.txt, /llms-full.txt, /.well-known/agent-pricing    |
|  -> Pay-per-Call: GET /api/v1/monographs/[slug] -> HTTP 402 (x402)      |
|  -> Agent Tooling: POST /api/mcp (JSON-RPC 2.0: search, abstract, buy)  |
+-------------------------------------------------------------------------+
```

---

## 4. Milestone Gates
- **Gate 1 (Foundation):** `npm install` clean, `src/types/research.ts` and `globals.css` tokens locked.
- **Gate 2 (Parallel Build):** All 4 specialist workstreams deliver disjoint, type-safe modules.
- **Gate 3 (Production Build):** `npm run build` completes with exit code `0` and zero TypeScript errors.
- **Gate 4 (Runtime & Protocol Verification):** Live HTTP `402` challenge → `200` settlement → `409` replay rejection, `/api/mcp` tool execution, `/llms.txt`, `/.well-known/agent-pricing.json`, and `/api/analytics` all verified against running Next.js production server.
