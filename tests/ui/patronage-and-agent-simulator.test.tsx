import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PatronageModal } from "@/components/PatronageModal";
import { Agent402Simulator } from "@/components/Agent402Simulator";
import { MONOGRAPHS } from "@/data/monographs";

describe("PatronageModal & Agent402Simulator", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("PatronageModal", () => {
    beforeEach(() => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          new Response(
            JSON.stringify({
              invoiceId: "INV-NL-2026-0412",
              status: "issued",
              issuedAt: "2026-12-15T00:00:00.000Z",
              dueAt: "2027-01-14T00:00:00.000Z",
              organization: "Temasek DeepTech",
              contactEmail: "ap@temasek.example",
              tier: "institutional-grant",
              currency: "USD",
              formattedAmount: "$5,000.00 USD",
              wireInstructions: {
                bank: "DBS Bank Ltd",
                swift: "DBSSSGSG",
                reference: "INV-NL-2026-0412",
              },
            }),
            {
              status: 201,
              headers: { "Content-Type": "application/json" },
            }
          )
        )
      );
    });

    it("switches to Institutional Wire tab, submits form to /api/patronage/invoice, and displays INV-NL reference", async () => {
      const user = userEvent.setup();
      render(<PatronageModal open={true} onClose={vi.fn()} />);

      await user.click(screen.getByRole("button", { name: /Institutional Wire/i }));

      await user.type(screen.getByLabelText(/Organization \/ Fund Name/i), "Temasek DeepTech");
      await user.type(screen.getByLabelText(/Finance \/ Billing Email/i), "ap@temasek.example");

      await user.click(
        screen.getByRole("button", { name: /Issue Net-30 Pro-Forma Invoice/i })
      );

      await waitFor(() => {
        expect(screen.getByText("INV-NL-2026-0412")).toBeInTheDocument();
      });

      const fetchMock = vi.mocked(global.fetch);
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/patronage/invoice",
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            organization: "Temasek DeepTech",
            contactEmail: "ap@temasek.example",
            tier: "institutional-grant",
            currency: "USD",
            notes: undefined,
          }),
        })
      );
      expect(screen.getByText("$5,000.00 USD")).toBeInTheDocument();
      expect(screen.getByText(/Temasek DeepTech/)).toBeInTheDocument();
    });
  });

  describe("Agent402Simulator", () => {
    const proMonograph = MONOGRAPHS.find((m) => m.accessTier === "PRO") || MONOGRAPHS[0];
    const expectedEndpoint = `/api/v1/monographs/${proMonograph.slug}`;

    const challengePayload = {
      x402Version: 1,
      scheme: "exact" as const,
      network: "eip155:8453" as const,
      asset: "USDC" as const,
      priceUsd: proMonograph.aiPriceUsdc,
      maxAmountRequired: "150000",
      resource: expectedEndpoint,
      nonce: "nonce_test_9876543210",
      contentHash: "sha256:abcdef1234567890fedcba",
      payTo: "0x71C95911E9a5D330f4D621842EC243EE1343292e",
      expiresAt: "2026-12-15T09:00:00.000Z",
    };

    const receiptPayload = {
      receiptId: "rcpt_x402_demo_001",
      network: "eip155:8453",
      nonce: challengePayload.nonce,
      amountUsdc: proMonograph.aiPriceUsdc,
    };

    const unlockedMarkdown = `# ${proMonograph.title}\n\n## Unlocked Engineering Specification\nZero-copy RDMA transfer verified.`;

    it("executes Step 1 (402), Step 2 (200 + Markdown), and Step 3 (409 REPLAY_BLOCKED) with accurate UI transitions", async () => {
      const user = userEvent.setup();

      const fetchMock = vi
        .fn()
        // Step 1: 402 + X-Payment-Required
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({ error: "Payment Required", challenge: challengePayload }),
            {
              status: 402,
              statusText: "Payment Required",
              headers: {
                "Content-Type": "application/json",
                "X-Payment-Required": JSON.stringify(challengePayload),
              },
            }
          )
        )
        // Step 2: 200 + X-Payment-Receipt + unlocked markdown
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              ok: true,
              slug: proMonograph.slug,
              markdown: unlockedMarkdown,
            }),
            {
              status: 200,
              statusText: "OK",
              headers: {
                "Content-Type": "application/json",
                "X-Payment-Receipt": JSON.stringify(receiptPayload),
              },
            }
          )
        )
        // Step 3: 409 REPLAY_BLOCKED
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              code: "REPLAY_BLOCKED",
              error: `Nonce ${challengePayload.nonce} already consumed.`,
            }),
            {
              status: 409,
              statusText: "Conflict",
              headers: { "Content-Type": "application/json" },
            }
          )
        );

      vi.stubGlobal("fetch", fetchMock);

      render(<Agent402Simulator />);

      const step1Btn = screen.getByRole("button", { name: /1\. Request Without Payment/i });
      const step2Btn = screen.getByRole("button", { name: /2\. Sign & Pay x402 Demo/i });
      const step3Btn = screen.getByRole("button", { name: /3\. Replay Same Nonce/i });

      expect(step1Btn).toBeEnabled();
      expect(step2Btn).toBeDisabled();
      expect(step3Btn).toBeDisabled();

      // Step 1
      await user.click(step1Btn);

      await waitFor(() => {
        expect(screen.getByText("402 PAYMENT REQUIRED")).toBeInTheDocument();
      });
      expect(screen.getByText(/nonce_test_9876543210/)).toBeInTheDocument();
      expect(screen.getByText(/\[402\] Step 1/)).toBeInTheDocument();
      expect(step2Btn).toBeEnabled();
      expect(step3Btn).toBeDisabled();

      // Step 2
      await user.click(step2Btn);

      await waitFor(() => {
        expect(screen.getByText("200 OK · VERIFIED")).toBeInTheDocument();
      });
      expect(screen.getAllByText(/rcpt_x402_demo_001/).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/Unlocked Engineering Specification/)).toBeInTheDocument();
      expect(screen.getByText(/\[200\] Step 2/)).toBeInTheDocument();
      expect(step2Btn).toBeDisabled();
      expect(step3Btn).toBeEnabled();

      // Step 3
      await user.click(step3Btn);

      await waitFor(() => {
        expect(screen.getByText(/409 CONFLICT — REPLAY_BLOCKED/i)).toBeInTheDocument();
      });
      expect(screen.getByText("ANTI-REPLAY PASSED")).toBeInTheDocument();
      expect(screen.getByText(/\[409\] Step 3/)).toBeInTheDocument();

      expect(fetchMock).toHaveBeenCalledTimes(3);
      expect(fetchMock.mock.calls[0][0]).toBe(expectedEndpoint);
      expect(fetchMock.mock.calls[1][0]).toBe(expectedEndpoint);
      expect(fetchMock.mock.calls[2][0]).toBe(expectedEndpoint);
    });
  });
});
