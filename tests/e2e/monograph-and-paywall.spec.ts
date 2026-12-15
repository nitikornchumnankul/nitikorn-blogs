import { test, expect } from "@playwright/test";

test.describe("Monograph Reader, Simulator & Graceful Depth Paywall", () => {
  test("verifies layout, reading mode switcher, interactive roofline slider, unblurred paywall, and pro unlock", async ({
    page,
  }) => {
    await page.goto("/monographs/silicon-economics-disaggregated-inference");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /The Silicon Economics of Disaggregated Prefill-Decode Inference Clusters/i,
      })
    ).toBeVisible();

    // Zero horizontal overflow on active viewport
    const hasNoOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth <= window.innerWidth + 2;
    });
    expect(hasNoOverflow).toBe(true);

    // Mode Switcher: Executive Brief -> Raw MD / 402 -> Deep Engineering
    const modeGroup = page.getByRole("group", {
      name: "Reading Mode Switcher",
    });

    await modeGroup.getByRole("button", { name: "Executive Brief" }).click();
    await expect(
      page.getByText("EXECUTIVE BRIEF & INVESTMENT THESIS")
    ).toBeVisible();

    await modeGroup.getByRole("button", { name: "Raw MD / 402" }).click();
    await expect(
      page.getByText("MACHINE-NATIVE REPRESENTATION")
    ).toBeVisible();
    await expect(
      page.locator("pre").filter({
        hasText:
          /GET \/api\/v1\/monographs\/silicon-economics-disaggregated-inference/,
      })
    ).toBeVisible();

    await modeGroup.getByRole("button", { name: "Deep Engineering" }).click();
    await expect(page.getByText("SECTION 01")).toBeVisible();

    // InteractiveInferenceChart slider updates metric readout
    const simulator = page.getByRole("region", {
      name: /Interactive H100 vs B200 Prefill-Decode Economics Simulator/i,
    });
    await expect(simulator).toBeVisible();
    await expect(simulator.getByText("16k tok")).toBeVisible();
    await expect(simulator.getByText("5.12 GB")).toBeVisible();

    const h100ReadoutCard = simulator
      .locator("div")
      .filter({ hasText: /^H100 Decode/ })
      .first();
    const initialH100Text = await h100ReadoutCard.innerText();

    const ctxSlider = simulator.locator("#sim-ctx");
    await ctxSlider.fill("65536");

    await expect(simulator.getByText("64k tok")).toBeVisible();
    await expect(simulator.getByText("20.48 GB")).toBeVisible();
    await expect(h100ReadoutCard).not.toHaveText(initialH100Text);

    // Graceful Depth Paywall: verify ZERO CSS blur(...) filter
    const previewContainer = page
      .locator("article")
      .locator("div.relative.overflow-hidden")
      .filter({ hasText: "SECTION 03 · PRO CONTINUATION" });
    await expect(previewContainer).toBeVisible();

    const hasBlurFilter = await previewContainer.evaluate((root) => {
      const elements = [root, ...Array.from(root.querySelectorAll("*"))];
      return elements.some((el) => {
        const filterVal = window.getComputedStyle(el).filter;
        return filterVal && filterVal !== "none" && filterVal.includes("blur");
      });
    });
    expect(hasBlurFilter).toBe(false);

    // Gated section 04 is not yet visible before unlock
    const gatePlate = page.locator("#pro-gate-plate");
    await expect(gatePlate).toBeVisible();
    const gatedSectionHeading = page.locator("#section-sec-14-4").getByRole("heading", {
      name: /Dynamic P:D Pool Autoscaling & Singapore–US CapEx Arbitrage/i,
    });
    await expect(gatedSectionHeading).toHaveCount(0);

    // Click Demo Unlock Pro Preview -> gated Pro section headings become visible
    await page
      .getByRole("button", { name: "Demo Unlock Pro Preview" })
      .click();

    await expect(gatePlate).toHaveCount(0);
    await expect(
      page.locator("#section-sec-14-3").getByRole("heading", {
        name: /KV-Cache Fabric Sizing & Zero-Copy RDMA Transfer Budgets/i,
      })
    ).toBeVisible();
    await expect(gatedSectionHeading).toBeVisible();
  });

  test("renders drop-in Markdown monograph (qubo-qaoa-smart-grid-bess), unlocks PRO_GATE, and gates API via HTTP 402", async ({
    page,
    request,
  }) => {
    await page.goto("/monographs/qubo-qaoa-smart-grid-bess");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /QUBO & Hybrid QAOA Formulations for Smart Energy Grid Reconfiguration and BESS Peak-Shaving/i,
      })
    ).toBeVisible();

    const hasNoOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth <= window.innerWidth + 2;
    });
    expect(hasNoOverflow).toBe(true);

    // Gated section from <!-- PRO_GATE --> should unlock cleanly
    const gatePlate = page.locator("#pro-gate-plate");
    await expect(gatePlate).toBeVisible();
    await page.getByRole("button", { name: "Demo Unlock Pro Preview" }).click();
    await expect(gatePlate).toHaveCount(0);
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: /Lagrange Penalty Calibration & QUBO Matrix Construction/i,
      })
    ).toBeVisible();

    // Machine-native HTTP 402 check for the drop-in Markdown monograph
    const apiRes = await request.get("/api/v1/monographs/qubo-qaoa-smart-grid-bess");
    expect(apiRes.status()).toBe(402);
    const body = await apiRes.json();
    expect(body.challenge.priceUsd).toBe("0.18");
  });
});
