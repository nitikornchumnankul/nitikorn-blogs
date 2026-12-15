"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, FileText, Landmark, ShieldCheck, X } from "lucide-react";
import {
  MEMBERSHIP_TIERS,
  ONE_TIME_GRANT_AMOUNTS,
  PATRON_TIERS,
  USDC_GRANT_ADDRESS,
} from "@/lib/payments/pricing";

export type PatronageTab = "stripe" | "usdc" | "invoice";

interface PatronageModalProps {
  open: boolean;
  onClose: () => void;
  initialTab?: PatronageTab;
  initialTierId?: string;
}

interface CheckoutSessionResponse {
  mode: "live" | "demo";
  sessionId: string;
  checkoutUrl: string;
  currency: string;
  paymentMethod: string;
  note?: string;
  error?: string;
}

interface InvoiceResponse {
  invoiceId: string;
  status: string;
  issuedAt: string;
  dueAt: string;
  organization: string;
  contactEmail: string;
  tier: string;
  currency: string;
  formattedAmount: string;
  wireInstructions: Record<string, string>;
  error?: string;
}

export function PatronageModal({
  open,
  onClose,
  initialTab = "stripe",
  initialTierId = "pro-monthly",
}: PatronageModalProps) {
  const [activeTab, setActiveTab] = useState<PatronageTab>(initialTab);

  // Stripe state
  const [tierId, setTierId] = useState<string>(initialTierId);
  const [currency, setCurrency] = useState<"usd" | "sgd">("usd");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "paynow">("card");
  const [email, setEmail] = useState<string>("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutResult, setCheckoutResult] = useState<CheckoutSessionResponse | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Base USDC state
  const [grantAmount, setGrantAmount] = useState<number>(ONE_TIME_GRANT_AMOUNTS[1]);
  const [copiedAddress, setCopiedAddress] = useState(false);

  // Institutional Invoice state
  const [organization, setOrganization] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [invoiceTier, setInvoiceTier] = useState<string>("institutional-grant");
  const [invoiceCurrency, setInvoiceCurrency] = useState<"USD" | "SGD">("USD");
  const [invoiceNotes, setInvoiceNotes] = useState("");
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [invoiceResult, setInvoiceResult] = useState<InvoiceResponse | null>(null);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      if (initialTierId) setTierId(initialTierId);
    }
  }, [open, initialTab, initialTierId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const selectableTiers = [
    ...MEMBERSHIP_TIERS.filter((t) => t.id !== "free").map((t) => ({
      id: t.id,
      label: `${t.name} — ${t.priceLabel} ${t.billingCycle}`,
      mode: "subscription" as const,
    })),
    ...PATRON_TIERS.map((p) => ({
      id: p.id,
      label: `${p.name} — ${p.amountLabel} ${p.periodLabel}`,
      mode: p.id === "institutional-grant" ? ("payment" as const) : ("subscription" as const),
    })),
  ];

  const handleStripeCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutLoading(true);
    setCheckoutError(null);
    setCheckoutResult(null);

    const selectedMeta = selectableTiers.find((t) => t.id === tierId);
    const effectiveCurrency = paymentMethod === "paynow" ? "sgd" : currency;
    const effectiveMode =
      paymentMethod === "paynow" ? "payment" : (selectedMeta?.mode ?? "subscription");

    try {
      const origin = window.location.origin;
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: effectiveMode,
          tierId,
          currency: effectiveCurrency,
          paymentMethod,
          customerEmail: email.trim() || undefined,
          successUrl: `${origin}/?tab=manifesto&checkout=success`,
          cancelUrl: `${origin}/?tab=manifesto&checkout=cancelled`,
        }),
      });
      const data = (await res.json()) as CheckoutSessionResponse;
      if (!res.ok) {
        setCheckoutError(data.error || "Unable to create checkout session");
        return;
      }
      setCheckoutResult(data);
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : "Network error");
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(USDC_GRANT_ADDRESS);
      setCopiedAddress(true);
      window.setTimeout(() => setCopiedAddress(false), 2000);
      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "patron_intent",
          path: "/patronage/usdc-copy",
          label: `usdc-${grantAmount}`,
          valueUsd: grantAmount,
        }),
      }).catch(() => {});
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleInvoiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInvoiceLoading(true);
    setInvoiceError(null);
    setInvoiceResult(null);

    try {
      const res = await fetch("/api/patronage/invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organization,
          contactEmail,
          tier: invoiceTier,
          currency: invoiceCurrency,
          notes: invoiceNotes.trim() || undefined,
        }),
      });
      const data = (await res.json()) as InvoiceResponse;
      if (!res.ok) {
        setInvoiceError(data.error || "Validation error issuing pro-forma invoice");
        return;
      }
      setInvoiceResult(data);
    } catch (err) {
      setInvoiceError(err instanceof Error ? err.message : "Network error");
    } finally {
      setInvoiceLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="patronage-modal-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-hairline border-t-2 border-t-patron bg-surface"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-hairline bg-well px-6 py-4">
          <div>
            <div className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-patron">
              RESEARCH ENDOWMENT &amp; MEMBERSHIP DESK
            </div>
            <h2 id="patronage-modal-title" className="font-serif mt-1 text-2xl font-medium text-ink">
              Support Independent Frontier Research
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close patronage modal"
            className="border border-hairline bg-surface p-1.5 text-ink-secondary hover:border-ink hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3 Rail Switcher */}
        <div className="grid grid-cols-3 border-b border-hairline bg-canvas text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("stripe")}
            className={`tabular-mono border-r border-hairline px-3 py-3 text-center transition-colors ${
              activeTab === "stripe"
                ? "bg-surface font-medium text-ink underline decoration-patron decoration-2 underline-offset-4"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Stripe (USD / SGD)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("usdc")}
            className={`tabular-mono border-r border-hairline px-3 py-3 text-center transition-colors ${
              activeTab === "usdc"
                ? "bg-surface font-medium text-ink underline decoration-protocol decoration-2 underline-offset-4"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Base USDC Grant
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("invoice")}
            className={`tabular-mono px-3 py-3 text-center transition-colors ${
              activeTab === "invoice"
                ? "bg-surface font-medium text-ink underline decoration-patron decoration-2 underline-offset-4"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Institutional Wire
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-6">
          {activeTab === "stripe" && (
            <form onSubmit={handleStripeCheckout} className="space-y-4">
              <p className="text-sm text-ink-secondary">
                Instant membership or annual fellowship checkout via Stripe. Supports{" "}
                <strong className="font-medium text-ink">USD &amp; SGD Cards</strong>,{" "}
                <strong className="font-medium text-ink">Apple Pay</strong>, and{" "}
                <strong className="font-medium text-ink">Singapore PayNow (SGD)</strong>.
              </p>

              <div>
                <label
                  htmlFor="stripe-tier"
                  className="tabular-mono mb-1.5 block text-[11px] uppercase tracking-wider text-ink-muted"
                >
                  Membership or Patronage Tier
                </label>
                <select
                  id="stripe-tier"
                  value={tierId}
                  onChange={(e) => setTierId(e.target.value)}
                  className="w-full border border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-patron focus:outline-none"
                >
                  {selectableTiers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="tabular-mono mb-1.5 block text-[11px] uppercase tracking-wider text-ink-muted">
                    Settlement Currency
                  </span>
                  <div className="grid grid-cols-2 border border-hairline">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrency("usd");
                        setPaymentMethod("card");
                      }}
                      className={`tabular-mono py-2 text-xs ${
                        currency === "usd" && paymentMethod !== "paynow"
                          ? "bg-ink text-canvas font-medium"
                          : "bg-canvas text-ink-secondary hover:text-ink"
                      }`}
                    >
                      USD ($)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrency("sgd")}
                      className={`tabular-mono border-l border-hairline py-2 text-xs ${
                        currency === "sgd" || paymentMethod === "paynow"
                          ? "bg-ink text-canvas font-medium"
                          : "bg-canvas text-ink-secondary hover:text-ink"
                      }`}
                    >
                      SGD (S$)
                    </button>
                  </div>
                </div>

                <div>
                  <span className="tabular-mono mb-1.5 block text-[11px] uppercase tracking-wider text-ink-muted">
                    Payment Rail
                  </span>
                  <div className="grid grid-cols-2 border border-hairline">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("card")}
                      className={`tabular-mono py-2 text-xs ${
                        paymentMethod === "card"
                          ? "bg-ink text-canvas font-medium"
                          : "bg-canvas text-ink-secondary hover:text-ink"
                      }`}
                    >
                      Card / Apple Pay
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod("paynow");
                        setCurrency("sgd");
                      }}
                      className={`tabular-mono border-l border-hairline py-2 text-xs ${
                        paymentMethod === "paynow"
                          ? "bg-ink text-canvas font-medium"
                          : "bg-canvas text-ink-secondary hover:text-ink"
                      }`}
                    >
                      PayNow (SGD)
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="stripe-email"
                  className="tabular-mono mb-1.5 block text-[11px] uppercase tracking-wider text-ink-muted"
                >
                  Receipt Email (Optional)
                </label>
                <input
                  id="stripe-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="researcher@institution.org"
                  className="w-full border border-hairline bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-patron focus:outline-none"
                />
              </div>

              {checkoutError && (
                <div className="tabular-mono border border-editorial bg-editorial/5 px-3 py-2 text-xs text-editorial">
                  {checkoutError}
                </div>
              )}

              <button
                type="submit"
                disabled={checkoutLoading}
                className="tabular-mono w-full border border-patron bg-patron px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {checkoutLoading ? "Initializing Stripe Session…" : "Proceed to Stripe Checkout"}
              </button>

              {checkoutResult && (
                <div className="border border-hairline bg-well p-4 text-xs">
                  <div className="tabular-mono flex items-center justify-between font-medium text-ink">
                    <span>SESSION READY ({checkoutResult.mode.toUpperCase()} MODE)</span>
                    <span className="text-protocol">{checkoutResult.sessionId}</span>
                  </div>
                  {checkoutResult.note && (
                    <p className="mt-1.5 text-ink-secondary">{checkoutResult.note}</p>
                  )}
                  <a
                    href={checkoutResult.checkoutUrl}
                    target={checkoutResult.mode === "live" ? "_blank" : undefined}
                    rel="noreferrer"
                    className="tabular-mono mt-3 inline-flex items-center gap-1.5 border border-ink bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-canvas"
                  >
                    Open Checkout Session <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </form>
          )}

          {activeTab === "usdc" && (
            <div className="space-y-5">
              <p className="text-sm text-ink-secondary">
                Send a direct zero-intermediary research grant in{" "}
                <strong className="font-medium text-ink">USDC on Base (eip155:8453)</strong>.
                Direct grants fund open-access GPU replication runs and public benchmark datasets.
              </p>

              <div>
                <span className="tabular-mono mb-2 block text-[11px] uppercase tracking-wider text-ink-muted">
                  Suggested Grant Amount (USDC)
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {ONE_TIME_GRANT_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setGrantAmount(amt)}
                      className={`tabular-mono border py-2.5 text-sm font-medium transition-colors ${
                        grantAmount === amt
                          ? "border-protocol bg-protocol text-white"
                          : "border-hairline bg-canvas text-ink hover:border-ink"
                      }`}
                    >
                      ${amt} USDC
                    </button>
                  ))}
                </div>
              </div>

              <div className="border border-hairline bg-well p-4">
                <div className="tabular-mono mb-1.5 flex items-center justify-between text-[11px] text-ink-muted">
                  <span>BASE TREASURY ADDRESS (EVM / USDC)</span>
                  <span className="text-protocol">eip155:8453</span>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <code className="tabular-mono break-all text-xs font-medium text-ink">
                    {USDC_GRANT_ADDRESS}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="tabular-mono inline-flex shrink-0 items-center gap-1.5 border border-hairline bg-surface px-3 py-1.5 text-xs text-ink hover:border-ink"
                  >
                    {copiedAddress ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-protocol" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copy Address
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-2.5 border border-hairline bg-canvas p-3 text-xs text-ink-secondary">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-protocol" />
                <span>
                  Selected grant allocation:{" "}
                  <strong className="tabular-mono text-ink">${grantAmount}.00 USDC</strong> on Base.
                  Need an institutional tax/accounting receipt? Email your tx hash or use the{" "}
                  <button
                    type="button"
                    onClick={() => setActiveTab("invoice")}
                    className="underline decoration-patron underline-offset-2 text-ink"
                  >
                    Institutional Wire
                  </button>{" "}
                  tab.
                </span>
              </div>
            </div>
          )}

          {activeTab === "invoice" && (
            <form onSubmit={handleInvoiceSubmit} className="space-y-4">
              <p className="text-sm text-ink-secondary">
                Generate a formal <strong className="font-medium text-ink">Net-30 Pro-Forma Invoice</strong>{" "}
                for VC funds, research labs, and enterprise engineering teams (USD SWIFT/ACH or SGD FAST/PayNow).
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="inv-org"
                    className="tabular-mono mb-1.5 block text-[11px] uppercase tracking-wider text-ink-muted"
                  >
                    Organization / Fund Name
                  </label>
                  <input
                    id="inv-org"
                    required
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="e.g. Temasek DeepTech / Paradigm"
                    className="w-full border border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-patron focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inv-email"
                    className="tabular-mono mb-1.5 block text-[11px] uppercase tracking-wider text-ink-muted"
                  >
                    Finance / Billing Email
                  </label>
                  <input
                    id="inv-email"
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="ap@fund.com"
                    className="w-full border border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-patron focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="inv-tier"
                    className="tabular-mono mb-1.5 block text-[11px] uppercase tracking-wider text-ink-muted"
                  >
                    Grant / Sponsorship Tier
                  </label>
                  <select
                    id="inv-tier"
                    value={invoiceTier}
                    onChange={(e) => setInvoiceTier(e.target.value)}
                    className="w-full border border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-patron focus:outline-none"
                  >
                    {PATRON_TIERS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.amountLabel})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="inv-currency"
                    className="tabular-mono mb-1.5 block text-[11px] uppercase tracking-wider text-ink-muted"
                  >
                    Invoice Currency
                  </label>
                  <select
                    id="inv-currency"
                    value={invoiceCurrency}
                    onChange={(e) => setInvoiceCurrency(e.target.value as "USD" | "SGD")}
                    className="tabular-mono w-full border border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-patron focus:outline-none"
                  >
                    <option value="USD">USD — SWIFT / Fedwire / ACH</option>
                    <option value="SGD">SGD — DBS FAST / Corporate PayNow</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="inv-notes"
                  className="tabular-mono mb-1.5 block text-[11px] uppercase tracking-wider text-ink-muted"
                >
                  PO Number or Research Scope Notes (Optional)
                </label>
                <input
                  id="inv-notes"
                  value={invoiceNotes}
                  onChange={(e) => setInvoiceNotes(e.target.value)}
                  placeholder="Optional PO reference or seat allocation note"
                  className="w-full border border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-patron focus:outline-none"
                />
              </div>

              {invoiceError && (
                <div className="tabular-mono border border-editorial bg-editorial/5 px-3 py-2 text-xs text-editorial">
                  {invoiceError}
                </div>
              )}

              <button
                type="submit"
                disabled={invoiceLoading}
                className="tabular-mono inline-flex w-full items-center justify-center gap-2 border border-ink bg-ink px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-canvas transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5" />
                {invoiceLoading ? "Issuing Pro-Forma Invoice…" : "Issue Net-30 Pro-Forma Invoice"}
              </button>

              {invoiceResult && (
                <div className="border border-patron/50 bg-well p-4 text-xs">
                  <div className="tabular-mono flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                      <Landmark className="h-3.5 w-3.5 text-patron" />
                      {invoiceResult.invoiceId}
                    </span>
                    <span className="font-medium text-patron">{invoiceResult.formattedAmount}</span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-1 gap-1.5 text-ink-secondary sm:grid-cols-2">
                    <div>
                      <span className="text-ink-muted">Entity:</span> {invoiceResult.organization}
                    </div>
                    <div>
                      <span className="text-ink-muted">Due:</span>{" "}
                      {new Date(invoiceResult.dueAt).toLocaleDateString("en-US")} (Net 30)
                    </div>
                  </div>
                  <pre className="tabular-mono mt-3 overflow-x-auto border border-hairline bg-surface p-2.5 text-[11px] leading-relaxed text-ink">
                    {JSON.stringify(invoiceResult.wireInstructions, null, 2)}
                  </pre>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
