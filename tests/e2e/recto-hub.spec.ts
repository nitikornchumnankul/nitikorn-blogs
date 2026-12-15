import { test, expect, type Page } from "@playwright/test";

async function expectNoHorizontalOverflow(page: Page) {
  const hasNoOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth <= window.innerWidth + 2;
  });
  expect(hasNoOverflow).toBe(true);
}

test.describe("Recto Hub, Theme Persistence, 4-Tab Deep Linking & Patronage Wire Invoice", () => {
  test("renders hero identity links, persists theme across reloads, navigates 4 tabs, and issues wire invoice", async ({
    page,
  }) => {
    await page.goto("/");

    // 1. Masthead & Hero identity assertions
    await expect(
      page.locator("header").getByRole("link", { name: /NITIKORN/i })
    ).toBeVisible();

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Primary-Source Systems Research for Engineers, Capital & Autonomous Agents\./i,
      })
    ).toBeVisible();

    const main = page.locator("main");
    const heroPortrait = main.locator('img[src="/images/nitikorn-chumnankul.jpg"]').first();
    await expect(heroPortrait).toBeVisible();
    const heroNaturalWidth = await heroPortrait.evaluate(
      (img) => (img as HTMLImageElement).naturalWidth
    );
    expect(heroNaturalWidth).toBeGreaterThan(0);

    await expect(
      main.getByRole("link", { name: /CEO · TTFT/i })
    ).toHaveAttribute("href", "https://www.tigerfoundationtech.co.th/");
    await expect(
      main.getByRole("link", { name: /Director · The Tiger Team Academy/i })
    ).toHaveAttribute("href", "https://www.thetigerteamacademy.net/");
    await expect(
      main.getByRole("link", { name: /IBM 2026 Qiskit Fall Fest Mentor/i })
    ).toHaveAttribute("href", /credly\.com/);
    await expect(
      main.getByRole("link", { name: /LinkedIn/i }).first()
    ).toHaveAttribute("href", /linkedin\.com/);

    // 2. Zero horizontal overflow on active viewport
    await expectNoHorizontalOverflow(page);

    // 3. Design-system color & theme persistence
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(249, 248, 244)"
    );

    await page
      .getByRole("button", { name: /Switch to Nocturnal Ink dark mode/i })
      .click();
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(19, 20, 22)"
    );

    await page.reload();
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(19, 20, 22)"
    );

    await page
      .getByRole("button", { name: /Switch to Archival Paper light mode/i })
      .click();
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(249, 248, 244)"
    );

    // 4. RECTO 4-Tab Deep Linking
    const tablist = page.getByRole("tablist", {
      name: "Research Archive Sections",
    });

    // Labs & Video (?tab=labs)
    await tablist.getByRole("tab", { name: /Labs & Video/i }).click();
    await expect(page).toHaveURL(/\?tab=labs/);
    await expect(
      page.getByRole("heading", {
        name: /Explorable Labs, Video Essays & Reproducible Datasets/i,
      })
    ).toBeVisible();
    await expect(
      page.getByText(/FIG\. 1 · H100 SXM5 vs\. B200 HGX/i)
    ).toBeVisible();

    // Manifesto (?tab=manifesto)
    await tablist.getByRole("tab", { name: /Manifesto/i }).click();
    await expect(page).toHaveURL(/\?tab=manifesto/);
    const manifestoPortrait = main.locator('img[src="/images/nitikorn-chumnankul.jpg"]').first();
    await expect(manifestoPortrait).toBeVisible();
    const manifestoNaturalWidth = await manifestoPortrait.evaluate(
      (img) => (img as HTMLImageElement).naturalWidth
    );
    expect(manifestoNaturalWidth).toBeGreaterThan(0);
    await expect(
      page.getByText("TTFT — The Tiger Team Foundation Technology", {
        exact: true,
      })
    ).toBeVisible();
    await expect(
      page.getByText("The Tiger Team Academy (TTTA)", { exact: true })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "2026 Qiskit Fall Fest Mentor" })
    ).toBeVisible();
    await expect(
      page.getByRole("link", {
        name: /Verify Official IBM Credential on Credly/i,
      })
    ).toHaveAttribute("href", /credly\.com/);

    // Track Record (?tab=track-record)
    await tablist.getByRole("tab", { name: /Track Record/i }).click();
    await expect(page).toHaveURL(/\?tab=track-record/);
    await expect(page.getByText("Orientom Co., Ltd.")).toBeVisible();
    await expect(page.getByText("Seoul, South Korea")).toBeVisible();
    await expect(page.getByText("KNACX Corporation Co., Ltd.")).toBeVisible();
    await expect(page.getByText("Bangkok, Thailand")).toBeVisible();
    await expect(
      page.getByText("Suranaree University of Technology (SUT)", { exact: true })
    ).toBeVisible();
    await expect(
      page.getByText("LIVE TELEMETRY & DUAL-RAIL FUNNEL SNAPSHOT")
    ).toBeVisible();
    await expect(page.getByText("PAGE VIEWS")).toBeVisible();

    // Monographs (?tab=monographs)
    await tablist.getByRole("tab", { name: /Monographs/i }).click();
    await expect(page).toHaveURL(/\?tab=monographs/);
    await expect(
      page.getByRole("heading", { name: "Published Research Monographs" })
    ).toBeVisible();

    // Direct URL deep-linking check
    await page.goto("/?tab=manifesto");
    await expect(
      page
        .getByRole("tablist", { name: "Research Archive Sections" })
        .getByRole("tab", { name: /Manifesto/i })
    ).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByRole("heading", { name: "2026 Qiskit Fall Fest Mentor" })
    ).toBeVisible();

    // 5. Patronage Wire Invoice E2E
    await page.getByRole("button", { name: "Support Research" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByRole("button", { name: "Institutional Wire" }).click();
    await dialog
      .getByLabel("Organization / Fund Name")
      .fill("Temasek DeepTech Lab");
    await dialog
      .getByLabel("Finance / Billing Email")
      .fill("ap@temasek-deeptech.example.com");
    await dialog
      .getByLabel(/PO Number or Research Scope Notes/i)
      .fill("PO-2026-E2E");

    await dialog
      .getByRole("button", { name: /Issue Net-30 Pro-Forma Invoice/i })
      .click();

    await expect(
      dialog.getByText(/INV-NL-\d{8}-[A-F0-9]+/)
    ).toBeVisible();

    await dialog.getByRole("button", { name: "Close patronage modal" }).click();
    await expect(dialog).toBeHidden();
  });
});
