import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { InteractiveInferenceChart } from "@/components/InteractiveInferenceChart";

describe("InteractiveInferenceChart", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }))
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders SVG roofline chart and H100 / B200 metric readouts", () => {
    render(<InteractiveInferenceChart />);

    const svg = screen.getByRole("img", {
      name: /Prefill and decode token cost curves comparing H100 and B200/i,
    });
    expect(svg).toBeInTheDocument();
    expect(svg.tagName.toLowerCase()).toBe("svg");

    expect(screen.getAllByText(/H100 Decode/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/B200 Decode/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/B200 Prefill/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/KV \/ Request/i)).toBeInTheDocument();
    expect(screen.getByText(/Disagg\. Gain/i)).toBeInTheDocument();

    expect(screen.getByText("32 seqs")).toBeInTheDocument();
    expect(screen.getByText("16k tok")).toBeInTheDocument();
    expect(screen.getByText("68%")).toBeInTheDocument();
    expect(screen.getByText(/5\.12/)).toBeInTheDocument();
  });

  it("updates rendered numeric outputs dynamically when range sliders change", () => {
    render(<InteractiveInferenceChart />);

    const h100Label = screen.getAllByText("H100 Decode").find((el) => el.tagName === "DIV")!;
    const h100Readout = h100Label.nextElementSibling!;
    const b200Label = screen.getAllByText("B200 Decode").find((el) => el.tagName === "DIV")!;
    const b200Readout = b200Label.nextElementSibling!;
    const kvLabel = screen.getByText("KV / Request");
    const kvReadout = kvLabel.nextElementSibling!;

    const initialH100 = h100Readout.textContent;
    const initialB200 = b200Readout.textContent;
    expect(kvReadout.textContent).toContain("5.12");

    // 1. Change Batch Size slider from 32 to 128
    const batchSlider = screen.getByLabelText(/Batch Size/i);
    fireEvent.change(batchSlider, { target: { value: "128" } });

    expect(screen.getByText("128 seqs")).toBeInTheDocument();
    expect(h100Readout.textContent).not.toBe(initialH100);
    expect(b200Readout.textContent).not.toBe(initialB200);

    const afterBatchH100 = h100Readout.textContent;

    // 2. Change Context Length slider from 16384 to 65536
    const ctxSlider = screen.getByLabelText(/Context Length/i);
    fireEvent.change(ctxSlider, { target: { value: "65536" } });

    expect(screen.getByText("64k tok")).toBeInTheDocument();
    expect(kvReadout.textContent).toContain("20.48");
    expect(h100Readout.textContent).not.toBe(afterBatchH100);

    const afterCtxB200 = b200Readout.textContent;

    // 3. Change HBM Utilization slider from 68 to 90
    const hbmSlider = screen.getByLabelText(/HBM Utilization/i);
    fireEvent.change(hbmSlider, { target: { value: "90" } });

    expect(screen.getByText("90%")).toBeInTheDocument();
    expect(b200Readout.textContent).not.toBe(afterCtxB200);
  });
});
