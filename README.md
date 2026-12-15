# `nitikorn-blogs` — Next-Gen Research & AI-Agent Commerce Hub

An institutional-grade technical research publication and AI-agent commerce platform built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS v4**, and **Framer Motion**.

Combines the **RECTO** personal research studio hub (interactive Hero Card Fan, 4 deep-linkable tabs, Bento Grid, Scroll-Filling Track Record Timeline, Light/Dark themes) with a **Distill / Tufte** monograph reading sanctuary, **Archival Paper & Prussian Ink** typography/palette, **Stripe (USD / SGD PayNow / Apple Pay) + USDC Patronage**, **HTTP 402 (`x402`)** machine micropayments, and a **Remote MCP JSON-RPC 2.0 Server**.

---

## Quickstart (Runs 100% Locally in Demo Mode)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`:
- **`/`** — RECTO Editorial Hub (`?tab=monographs|labs|manifesto|track-record`)
- **`/monographs/silicon-economics-disaggregated-inference`** — Distill/Tufte 3-col reading sanctuary + Interactive Inference Simulator + Graceful Depth Paywall
- **`/agents`** — Live HTTP 402 (`x402`) Simulator, Anti-Replay Security Tester, & Remote MCP Inspector

### Production Build, Paper Publishing & OpenAlex Citation Verification

```bash
npm run new:monograph -- "Title"            # Scaffold drop-in content/monographs/<slug>.md
npm run import:paper -- drafts/paper.pdf   # Convert .pdf / .tex / .md paper into monograph
npm run enrich:citations                   # Verify DOIs & citation counts via OpenAlex
npm run build
```

### Testing & Test-Driven Design (TDD / UI / Chrome E2E)

```bash
npm run test:unit     # Protocol x402 security invariants, OpenAlex/PII, SEO & Stripe demo
npm run test:ui       # React Testing Library component & design-guard tests
npm run test:vitest   # Run all unit + UI tests
npm run test:watch    # Interactive TDD watch mode
npm run test:e2e      # Playwright Chrome E2E across 1440px, 1280px, and 390px viewports
npm run test:all      # Full Vitest + Playwright suite
```

---

## Testing Machine-Native AI Commerce (`HTTP 402` & `MCP`)

### 1. Trigger HTTP 402 Challenge
```bash
curl -i http://localhost:3000/api/v1/monographs/silicon-economics-disaggregated-inference
```
Returns `402 Payment Required` with an `X-Payment-Required` header containing `nonce`, SHA-256 `contentHash`, `network: "eip155:8453"`, and `maxAmountRequired`.

### 2. Inspect Discovery Endpoints
- `GET /llms.txt` — Concise LLM & crawler index
- `GET /llms-full.txt` — Structured abstracts, executive briefs, citations, and dataset schemas
- `GET /.well-known/agent-pricing.json` — Machine-readable x402 pricing catalog
- `GET /sitemap.xml`, `GET /robots.txt`, `GET /feed.xml`
- `GET /api/analytics` — Live human funnel + AI revenue telemetry

### 3. Query Remote MCP Server (`POST /api/mcp`)
```bash
curl -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

---

## Project Governance & Documentation
- [Publishing Workflow (Drop-In Markdown & PDF/LaTeX Importer)](docs/PUBLISHING_WORKFLOW.md)
- [Project Charter & Role Matrix](docs/PROJECT_CHARTER.md)
- [TDD & QA Strategy (Unit, UI & Playwright E2E)](docs/TDD_QA_STRATEGY.md)
- [Authentication, API Keys & Production Setup](docs/AUTH_AND_SETUP.md)
- [SEO, AEO & Growth Marketing Playbook (US & Singapore)](docs/GROWTH_AEO_SEO_PLAYBOOK.md)
- [Environment Template](.env.example)
