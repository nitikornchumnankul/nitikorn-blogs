import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MonographReader } from "@/components/MonographReader";
import { MONOGRAPHS } from "@/data/monographs";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
    href: string | { pathname?: string };
  }) => (
    <a href={typeof href === "string" ? href : href?.pathname || "#"} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => `/monographs/${MONOGRAPHS[0].slug}`,
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("MonographReader", () => {
  const proMonograph = MONOGRAPHS[0];
  let writeTextMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }))
    );

    writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: writeTextMock,
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("switches between Executive Brief, Deep Engineering, and Raw MD / 402 modes", async () => {
    const user = userEvent.setup();
    render(<MonographReader monograph={proMonograph} />);

    // Default: Deep Engineering mode shows free section headings
    expect(
      screen.getByRole("heading", { level: 2, name: proMonograph.freeSections[0].title })
    ).toBeInTheDocument();

    // Switch to Executive Brief
    await user.click(screen.getByRole("button", { name: "Executive Brief" }));
    expect(screen.getByText(/EXECUTIVE BRIEF & INVESTMENT THESIS/i)).toBeInTheDocument();
    expect(screen.getByText(proMonograph.executiveBrief.thesis)).toBeInTheDocument();
    expect(screen.getByText(proMonograph.executiveBrief.unitEconomicsMetric.value)).toBeInTheDocument();

    // Switch to Raw MD / 402
    await user.click(screen.getByRole("button", { name: "Raw MD / 402" }));
    expect(screen.getByText(/MACHINE-NATIVE REPRESENTATION/i)).toBeInTheDocument();
    expect(screen.getByText(/402 PAYMENT REQUIRED FOR REMAINING/i)).toBeInTheDocument();

    // Switch back to Deep Engineering
    await user.click(screen.getByRole("button", { name: "Deep Engineering" }));
    expect(
      screen.getByRole("heading", { level: 2, name: proMonograph.freeSections[0].title })
    ).toBeInTheDocument();
  });

  it("renders Graceful Depth Paywall without blur anti-patterns and unlocks proSections on Demo Unlock", async () => {
    const user = userEvent.setup();
    const { container } = render(<MonographReader monograph={proMonograph} />);

    const gatePlate = container.querySelector("#pro-gate-plate");
    expect(gatePlate).not.toBeNull();
    expect(gatePlate).toHaveClass("print-double-rule-top");

    for (const deliverable of proMonograph.proDeliverables) {
      expect(within(gatePlate as HTMLElement).getByText(deliverable)).toBeInTheDocument();
    }

    // Assert NO blur-sm / blur-md / blur-lg anti-pattern classes inside the paywall wrapper
    const paywallWrapper = gatePlate!.parentElement!;
    expect(paywallWrapper.querySelectorAll(".blur-sm, .blur-md, .blur-lg")).toHaveLength(0);
    const allElementsInPaywall = [paywallWrapper, ...Array.from(paywallWrapper.querySelectorAll("*"))];
    for (const el of allElementsInPaywall) {
      expect(el.getAttribute("class") || "").not.toMatch(/\bblur-(sm|md|lg)\b/);
    }

    // Second pro section heading is not yet rendered as an article <h2>
    expect(
      screen.queryByRole("heading", { level: 2, name: proMonograph.proSections[1].title })
    ).not.toBeInTheDocument();

    // Click Demo Unlock Pro Preview
    await user.click(screen.getByRole("button", { name: /Demo Unlock Pro Preview/i }));

    expect(container.querySelector("#pro-gate-plate")).toBeNull();
    for (const proSec of proMonograph.proSections) {
      expect(
        screen.getByRole("heading", { level: 2, name: proSec.title })
      ).toBeInTheDocument();
    }
  });

  it("invokes navigator.clipboard.writeText when clicking a Copy BibTeX button", async () => {
    const user = userEvent.setup();
    const clipboardSpy = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue(undefined);
    render(<MonographReader monograph={proMonograph} />);

    const bibtexButtons = screen.getAllByRole("button", { name: /BibTeX/i });
    expect(bibtexButtons.length).toBeGreaterThan(0);

    await user.click(bibtexButtons[0]);

    expect(clipboardSpy).toHaveBeenCalledTimes(1);
    expect(clipboardSpy).toHaveBeenCalledWith(proMonograph.citations[0].bibtex);
  });
});
