import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Masthead } from "@/components/Masthead";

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
  usePathname: () => "/",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("Masthead & ThemeProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  });

  it("renders NITIKORN wordmark, Accepting Patrons status, 402 / MCP link, and zero Web3 wallet anti-patterns", () => {
    render(
      <ThemeProvider>
        <Masthead />
      </ThemeProvider>
    );

    const header = screen.getByRole("banner");
    expect(within(header).getByText("NITIKORN")).toBeInTheDocument();
    expect(within(header).getByText(/Accepting Patrons/i)).toBeInTheDocument();

    const protocolLink = within(header).getByRole("link", { name: /402 \/ MCP/i });
    expect(protocolLink).toBeInTheDocument();
    expect(protocolLink).toHaveAttribute("href", "/agents");

    expect(within(header).queryByText(/Connect Wallet/i)).not.toBeInTheDocument();
    expect(within(header).queryByText(/MetaMask/i)).not.toBeInTheDocument();
  });

  it("toggles dark and light archival themes via data-theme and localStorage", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <Masthead />
      </ThemeProvider>
    );

    const toggleToDark = await screen.findByRole("button", {
      name: /Switch to Nocturnal Ink dark mode/i,
    });
    await user.click(toggleToDark);

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(localStorage.getItem("nitikorn-theme")).toBe("dark");

    const toggleToLight = screen.getByRole("button", {
      name: /Switch to Archival Paper light mode/i,
    });
    await user.click(toggleToLight);

    expect(document.documentElement.getAttribute("data-theme")).toBeNull();
    expect(localStorage.getItem("nitikorn-theme")).toBe("light");
  });

  it("opens PatronageModal when clicking Support Research", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <Masthead />
      </ThemeProvider>
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const supportBtn = screen.getByRole("button", { name: /Support Research/i });
    await user.click(supportBtn);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(
      within(dialog).getByRole("heading", { name: /Support Independent Frontier Research/i })
    ).toBeInTheDocument();
  });
});
