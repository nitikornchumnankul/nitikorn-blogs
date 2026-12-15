import path from "node:path";
import { describe, it, expect } from "vitest";
import {
  parseMonographMarkdown,
  loadMarkdownMonographs,
  getAllMonographs,
  getMonographBySlugServer,
} from "@/lib/content/monographs-loader";

const SAMPLE_MD = `---
monographNumber: "MONOGRAPH 99"
category: "QUANTUM OPTIMIZATION"
title: "QUBO Formulations for Active Power Flow"
standfirst: "Translating radial distribution constraints into Ising Hamiltonians."
publishedAt: "2026-12-10"
updatedVersion: "v1.0 · Dec 2026"
accessTier: "PRO"
aiPriceUsdc: "0.18"
humanSinglePriceUsd: "1.80"
tags: ["QUBO", "QAOA", "Smart Grid"]
executiveBrief:
  thesis: "Hybrid QAOA warm-starts trim peak transformer stress by 14%."
  bullets:
    - "Binary switch variables encode feeder topology."
    - "BESS dispatch couples across 24 hourly intervals."
  investorImplication: "Grid utilities value constraint resilience under renewable volatility."
  unitEconomicsMetric:
    label: "Peak Shaving Gain"
    value: "-14.2%"
    delta: "vs greedy baseline"
videoBreakdown:
  title: "QUBO Smart Grid Breakdown"
  duration: "15:10"
  youtubeUrl: "https://www.youtube.com/watch?v=test-qubo"
  keyTimestamp: "04:20"
  summary: "Walkthrough of feeder binary encoding."
proDeliverables:
  - "Qiskit QUBO builder script"
  - "24-hour BESS dispatch trace"
sidenotes:
  - id: "sn-1"
    anchorNumber: 1
    title: "Penalty Weighting"
    body: "Lagrange multipliers must exceed maximum objective delta."
citations:
  - id: "cit-farhi"
    number: 1
    title: "A Quantum Approximate Optimization Algorithm"
    authors: ["Edward Farhi", "Jeffrey Goldstone", "Sam Gutmann"]
    venue: "arXiv"
    year: 2014
    arxivId: "1411.4028"
    url: "https://arxiv.org/abs/1411.4028"
    citedByCount: 4100
    verified: true
---

## Problem Formulation & Ising Mapping

Smart energy grids require balancing feeder loads [1] while minimizing switching losses across distribution buses.

> [!NOTE] Grid Constraint Note
> Radiality constraints prevent closed loops during reconfiguration.

<!-- WIDGET:inference-simulator -->

<!-- PRO_GATE -->

## Hybrid QAOA Solver & Penalty Calibration

We parameterize the mixer Hamiltonian and evaluate circuit depth across p = 2..4 layers.

\`\`\`python:qubo_grid.py
from qiskit_optimization import QuadraticProgram
qp = QuadraticProgram("smart_grid_bess")
qp.binary_var("x_0")
\`\`\`
`;

describe("Markdown Monograph Loader (TDD)", () => {
  it("parses frontmatter, splits PRO_GATE into freeSections/proSections, extracts codeBlock/callout/widget, and strips gate from markdownFull", () => {
    const parsed = parseMonographMarkdown(SAMPLE_MD, "fallback-slug");

    expect(parsed.slug).toBe("fallback-slug");
    expect(parsed.monographNumber).toBe("MONOGRAPH 99");
    expect(parsed.accessTier).toBe("PRO");
    expect(parsed.aiPriceUsdc).toBe("0.18");
    expect(parsed.readingTimeMinutes).toBeGreaterThanOrEqual(1);

    expect(parsed.freeSections).toHaveLength(1);
    expect(parsed.freeSections[0].number).toBe("01");
    expect(parsed.freeSections[0].title).toBe("Problem Formulation & Ising Mapping");
    expect(parsed.freeSections[0].callout?.label).toBe("Grid Constraint Note");
    expect(parsed.freeSections[0].hasInteractiveWidget).toBe("inference-simulator");

    expect(parsed.proSections).toHaveLength(1);
    expect(parsed.proSections[0].number).toBe("02");
    expect(parsed.proSections[0].title).toBe("Hybrid QAOA Solver & Penalty Calibration");
    expect(parsed.proSections[0].codeBlock?.language).toBe("python");
    expect(parsed.proSections[0].codeBlock?.filename).toBe("qubo_grid.py");
    expect(parsed.proSections[0].codeBlock?.code).toContain("QuadraticProgram");

    // Auto-generated BibTeX when omitted on citation
    expect(parsed.citations).toHaveLength(1);
    expect(parsed.citations[0].bibtex).toContain("@article{");
    expect(parsed.citations[0].bibtex).toContain("1411.4028");

    // Clean full Markdown for HTTP 402 / MCP omits the internal gate comment
    expect(parsed.markdownFull).not.toContain("<!-- PRO_GATE -->");
    expect(parsed.markdownFull).toContain("# QUBO Formulations for Active Power Flow");
  });

  it("ignores _TEMPLATE.md and loads drop-in content/monographs/*.md merged with built-in MONOGRAPHS", () => {
    const diskDir = path.join(process.cwd(), "content", "monographs");
    const diskMonographs = loadMarkdownMonographs(diskDir);

    expect(diskMonographs.some((m) => m.slug.startsWith("_"))).toBe(false);
    expect(diskMonographs.some((m) => m.slug === "qubo-qaoa-smart-grid-bess")).toBe(true);

    const all = getAllMonographs();
    expect(all.length).toBeGreaterThanOrEqual(4);

    const quantumPaper = getMonographBySlugServer("qubo-qaoa-smart-grid-bess");
    expect(quantumPaper).toBeDefined();
    expect(quantumPaper?.accessTier).toBe("PRO");
    expect(quantumPaper?.freeSections.length).toBeGreaterThanOrEqual(1);
    expect(quantumPaper?.proSections.length).toBeGreaterThanOrEqual(1);
  });
});
