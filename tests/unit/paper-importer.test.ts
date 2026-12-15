import { describe, it, expect } from "vitest";
import {
  slugifyTitle,
  convertLatexToMonographMarkdown,
  convertPlainTextPaperToMonographMarkdown,
} from "@/lib/content/paper-converter";
import { parseMonographMarkdown } from "@/lib/content/monographs-loader";

const SAMPLE_LATEX = String.raw`
\documentclass{article}
\title{Hybrid QAOA Scheduling for Battery Energy Storage Systems}
\author{Nitikorn Chumnankul}
\begin{document}
\maketitle

\begin{abstract}
We formulate multi-period BESS peak-shaving under distribution feeder constraints as a quadratic unconstrained binary optimization (QUBO) problem and evaluate warm-started QAOA depth scaling.
\end{abstract}

\section{Distribution Grid Telemetry and Constraints}
Smart distribution feeders exhibit time-coupled voltage bounds and transformer thermal limits. Reference benchmarks in \cite{farhi2014} and DOI: 10.1103/PhysRevX.10.021067 establish baseline circuit bounds.

\section{QUBO Encoding of State-of-Charge Dynamics}
We discretize battery charge/discharge steps using binary slack variables across 24 hourly epochs, preserving quadratic objective structure.

\begin{equation}
H_C = \sum_t c_t P_t + \lambda \sum_k (g_k(x))^2
\end{equation}

\section{Empirical Quantum vs Classical Benchmarking}
Across 33-bus IEEE test feeders (arXiv:2401.12345), warm-started QAOA reduces optimality gaps under constrained shot budgets compared to random initialization.

\begin{thebibliography}{9}
\bibitem{farhi2014} E. Farhi, J. Goldstone, S. Gutmann. A Quantum Approximate Optimization Algorithm. arXiv:1411.4028, 2014.
\end{thebibliography}
\end{document}
`;

const SAMPLE_PDF_TEXT = `
Quantum-Inspired Dispatch for Industrial Microgrids

Abstract
Industrial microgrids face volatile tariff peaks and renewable intermittency. This monograph evaluates Ising penalty formulations and MILP baselines.

1. Introduction and Industrial Context
Continuous telemetry streams from substations enable sub-hourly peak-shaving optimization across manufacturing zones.

2. Mathematical Formulation
Binary decision variables govern inverter charge schedules subject to transformer kVA ceilings (see DOI: 10.1016/j.apenergy.2024.123456).

3. Simulation Results
Testing on 90-day plant load profiles shows a 11.8% peak demand reduction with deterministic constraint satisfaction.
`;

describe("PDF & LaTeX Paper Importer (TDD)", () => {
  it("slugifies titles cleanly", () => {
    expect(slugifyTitle("QUBO & Hybrid QAOA: Smart Grid (2026)!")).toBe(
      "qubo-hybrid-qaoa-smart-grid-2026"
    );
  });

  it("converts LaTeX paper into drop-in Monograph Markdown with PRO_GATE and round-trips via parseMonographMarkdown", () => {
    const result = convertLatexToMonographMarkdown(SAMPLE_LATEX, {
      category: "QUANTUM OPTIMIZATION",
      accessTier: "PRO",
      aiPriceUsdc: "0.18",
    });

    expect(result.slug).toBe("hybrid-qaoa-scheduling-for-battery-energy-storage-systems");
    expect(result.detectedIdentifiers).toContain("arXiv:1411.4028");
    expect(result.detectedIdentifiers).toContain("arXiv:2401.12345");
    expect(result.detectedIdentifiers).toContain("10.1103/PhysRevX.10.021067");
    expect(result.markdown).toContain("<!-- PRO_GATE -->");

    const monograph = parseMonographMarkdown(result.markdown, result.slug);
    expect(monograph.title).toBe(
      "Hybrid QAOA Scheduling for Battery Energy Storage Systems"
    );
    expect(monograph.accessTier).toBe("PRO");
    expect(monograph.freeSections.length).toBeGreaterThanOrEqual(1);
    expect(monograph.proSections.length).toBeGreaterThanOrEqual(1);
    expect(monograph.citations.length).toBeGreaterThanOrEqual(1);
    expect(monograph.executiveBrief.thesis.length).toBeGreaterThan(20);
  });

  it("converts extracted PDF/plain text into valid Monograph Markdown with detected DOI", () => {
    const result = convertPlainTextPaperToMonographMarkdown(SAMPLE_PDF_TEXT, {
      accessTier: "PRO",
      category: "ENERGY SYSTEMS",
    });

    expect(result.slug).toBe("quantum-inspired-dispatch-for-industrial-microgrids");
    expect(result.detectedIdentifiers).toContain("10.1016/j.apenergy.2024.123456");

    const monograph = parseMonographMarkdown(result.markdown, result.slug);
    expect(monograph.title).toBe("Quantum-Inspired Dispatch for Industrial Microgrids");
    expect(monograph.freeSections.length).toBeGreaterThanOrEqual(1);
    expect(monograph.proSections.length).toBeGreaterThanOrEqual(1);
    expect(monograph.markdownFull).not.toContain("<!-- PRO_GATE -->");
  });
});
