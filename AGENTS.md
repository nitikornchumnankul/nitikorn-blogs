---
description: Mandatory Test-Driven Design (TDD), UI, and Playwright E2E testing rules for nitikorn-blogs.
---

# `nitikorn-blogs` — Test-Driven Design (TDD) & Quality Gate Rules

## 1. Mandatory Test-Driven Design (Red → Green → Refactor)
Every new feature, bug fix, protocol change, or UI adjustment in this repository **MUST** follow TDD:
1. **Red:** Write or update a failing test first in `tests/unit/`, `tests/ui/`, or `tests/e2e/` that specifies the expected behavior or invariant.
2. **Green:** Implement the minimal type-safe production change in `src/` until the tests pass.
3. **Refactor & Verify:** Clean up the implementation and run the required verification gates before reporting completion.

Never report code changes as complete if any test or typecheck fails or was skipped.

---

## 2. Standard Test Commands (Required Gates)

| Command | Scope | When Required |
| :--- | :--- | :--- |
| `npm run test:unit` | `tests/unit/` — `x402` security, Stripe/Analytics, OpenAlex/Data, JSON-LD, PII checks | Every backend, protocol, pricing, data, or SEO edit |
| `npm run test:ui` | `tests/ui/` — React Testing Library component behavior & design-guard checks | Every UI component or interaction edit |
| `npm run test:watch` | Vitest interactive TDD watch loop | During active feature development |
| `npm run test:e2e` | Playwright real-Chrome E2E across `1440px`, `1280px`, and `390px` viewports | Before finishing any UI, layout, routing, or API integration work |
| `npm run test:all` | Full Vitest (`test:unit` + `test:ui`) + Playwright E2E suite | Final gate before shipping or major milestones |
| `npx tsc --noEmit` | Strict TypeScript check across `src/` and `tests/` | Every code change |

---

## 3. Environment Rules for Running E2E (`npm run test:e2e`)
- **Build Isolation:** `playwright.config.ts` compiles and serves into `.next-e2e` (`NEXT_DIST_DIR=.next-e2e`) on port `3100` so E2E never collides with a running `next dev` server in `.next`. Do not kill an active user `next dev` process.
- **Local Proxy Clearing (Windows PowerShell):** When invoking `npm run test:e2e` from a shell that has `http_proxy` / `https_proxy` set, clear them for the test run so Playwright's `127.0.0.1:3100` probe does not route through an external proxy:
  ```powershell
  $env:HTTP_PROXY=""; $env:HTTPS_PROXY=""; $env:http_proxy=""; $env:https_proxy=""; npm run test:e2e
  ```

---

## 4. Non-Negotiable Repository Invariants Protected by Tests
1. **Design System ("Archival Paper & Prussian Ink"):**
   - Light canvas `#F9F8F4` (`rgb(249, 248, 244)`), Dark canvas `#131416` (`rgb(19, 20, 22)`), zero `#D4AF37` or `#22D3EE` neon accents.
   - **Zero horizontal overflow** (`document.documentElement.scrollWidth <= window.innerWidth + 2`) across `1440px`, `1280px`, and `390px`.
   - **Zero blurred paywall text** (`blur-sm/md/lg` or CSS `filter: blur(...)`) and **zero wallet-connect / MetaMask chrome** in the top masthead.
2. **HTTP 402 (`x402`) Security:**
   - Single-use nonce enforcement (`409 REPLAY_BLOCKED` on duplicate settlement).
   - Strict `resource` URI + `SHA-256 contentHash` binding (`403 RESOURCE_MISMATCH` on tampering).
   - Exact USDC amount floor enforcement (`402 INSUFFICIENT_AMOUNT`).
3. **Author Identity & Privacy:**
   - Preserve verified credentials (TTFT CEO, The Tiger Team Academy Director, IBM 2026 Qiskit Fall Fest Mentor Credly badge, LinkedIn, GitHub).
   - **NEVER** commit or expose personal street address or private phone number PII in `src/`, `docs/`, or `tests/`.
