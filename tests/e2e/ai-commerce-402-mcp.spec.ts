import { test, expect } from "@playwright/test";

test.describe("AI Agent Commerce: HTTP 402 / x402, MCP & Discovery Endpoints", () => {
  test("executes 3-step x402 challenge/settle/replay flow and MCP tools/list in browser", async ({
    page,
  }) => {
    await page.goto("/agents");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /For AI Agents & Protocol Developers/i,
      })
    ).toBeVisible();

    const hasNoOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth <= window.innerWidth + 2;
    });
    expect(hasNoOverflow).toBe(true);

    // 1. Agent402Simulator: Step 1 -> Step 2 -> Step 3
    const sim = page.getByRole("region", {
      name: /Live HTTP 402 \/ x402 Protocol Simulator/i,
    });

    // Step 1: Unauthenticated GET -> HTTP 402 challenge with nonce & sha256:
    await sim
      .getByRole("button", { name: /1\. Request Without Payment \(GET\)/i })
      .click();
    await expect(sim.getByText("402 PAYMENT REQUIRED")).toBeVisible();

    const challengePre = sim.locator("pre").first();
    await expect(challengePre).toContainText('"nonce"');
    await expect(challengePre).toContainText("sha256:");

    // Step 2: Sign & Pay Demo -> HTTP 200 receipt + unlocked Markdown
    await sim
      .getByRole("button", { name: /2\. Sign & Pay x402 Demo/i })
      .click();
    await expect(sim.getByText("200 OK · VERIFIED")).toBeVisible();
    await expect(
      sim.getByText(/Unlocked Content Preview/i)
    ).toBeVisible();
    await expect(sim).toContainText('"receiptId"');

    // Step 3: Replay Same Nonce -> HTTP 409 REPLAY_BLOCKED
    await sim
      .getByRole("button", { name: /3\. Replay Same Nonce/i })
      .click();
    await expect(
      sim.getByText(/409 CONFLICT — REPLAY_BLOCKED/i)
    ).toBeVisible();

    // 2. McpToolTester: tools/list -> asserts all 4 MCP tools in response
    const mcp = page.getByRole("region", {
      name: /Interactive MCP JSON-RPC 2\.0 Tool Tester/i,
    });
    await mcp.locator("#mcp-method").selectOption("tools/list");
    await mcp.getByRole("button", { name: "Send RPC" }).click();

    const mcpResponsePre = mcp.locator("pre");
    await expect(mcpResponsePre).toContainText("search_research_index");
    await expect(mcpResponsePre).toContainText("get_monograph_abstract");
    await expect(mcpResponsePre).toContainText("purchase_full_monograph");
    await expect(mcpResponsePre).toContainText("query_benchmark_dataset");
  });

  test("serves HTTP 200 for machine discovery, syndication, and OG routes", async ({
    request,
  }) => {
    const endpoints = [
      "/llms.txt",
      "/llms-full.txt",
      "/.well-known/agent-pricing.json",
      "/robots.txt",
      "/sitemap.xml",
      "/feed.xml",
      "/api/og?title=E2E",
    ];

    for (const path of endpoints) {
      const res = await request.get(path);
      expect(res.status(), `Expected HTTP 200 for ${path}`).toBe(200);
    }

    const llmsRes = await request.get("/llms.txt");
    const llmsText = await llmsRes.text();
    expect(llmsText).toContain("tigerfoundationtech.co.th");
    expect(llmsText).toContain("thetigerteamacademy.net");
    expect(llmsText).toContain("credly.com");
  });
});
