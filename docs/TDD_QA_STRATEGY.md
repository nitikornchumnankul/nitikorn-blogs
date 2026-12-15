# Test-Driven Design (TDD), UI & E2E Quality Assurance Strategy (`nitikorn-blogs`)

## 1. Test-Driven Design Philosophy
Every core capability in `nitikorn-blogs` is governed by executable specifications across three layers:
1. **Protocol & Data Invariant Tests (`tests/unit/` via Vitest):** Fast deterministic verification of HTTP 402 (`x402`) cryptographic invariants (anti-replay `409`, cross-resource/hash substitution `403`, underpayment `402`), analytics telemetry, Stripe demo rails, OpenAlex citation completeness, JSON-LD schemas, and zero private PII leakage.
2. **UI Component Behavior & Design Guard Tests (`tests/ui/` via Vitest + React Testing Library):** Validates user interactions (theme persistence, interactive roofline sliders, 3-mode monograph switcher, Copy BibTeX, Graceful Depth Paywall toggle, Patronage Wire Invoice form, live 3-step `Agent402Simulator`) and enforces anti-slop UI rules (no blurred paywall text, no wallet-connect chrome in the top masthead).
3. **Real-Browser End-to-End Tests (`tests/e2e/` via Playwright + Chrome):** Runs against the real compiled Next.js production server (`npx next start -p 3100`) across three target viewports matching our Progressive Rail Collapse specification:
   - `desktop-wide` (`1440×900` — 3-column reading grid)
   - `laptop-1280` (`1280×800` — asymmetric 2-column reading grid + collapsed sticky TOC)
   - `mobile-390` (`390×844` — single-column fluid reading grid with zero horizontal overflow)

---

## 2. Red → Green → Refactor Workflow
1. **Red:** Add or update a failing spec in `tests/unit/`, `tests/ui/`, or `tests/e2e/` encoding the desired invariant (e.g., new x402 security rule, new interactive simulator parameter, or responsive breakpoint guard).
2. **Green:** Implement the minimal type-safe change in `src/` until `npm run test:vitest` and `npm run test:e2e` pass.
3. **Refactor:** Clean up helpers, re-verify `npx tsc --noEmit` and `npm run build`, and confirm zero regression across all viewports.

---

## 3. Commands
- `npm run test:unit` — Run protocol, data, SEO & security unit tests
- `npm run test:ui` — Run React component & design-system guard tests
- `npm run test:vitest` — Run all unit + UI tests
- `npm run test:watch` — Interactive TDD watch mode
- `npm run test:e2e` — Run Playwright Chrome E2E suite across `1440px`, `1280px`, and `390px`
- `npm run test:all` — Full Vitest + Playwright suite
