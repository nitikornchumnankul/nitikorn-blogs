import type {
  AuthorProfile,
  ChannelVideo,
  ManifestoSlide,
  TimelineEntry,
  ToolkitItem,
} from "@/types/research";

export const AUTHOR_PROFILE: AuthorProfile = {
  fullName: "Nitikorn Chumnankul",
  headline:
    "CEO at TTFT · Quantum Algorithm Researcher · Director at The Tiger Team Academy",
  bio: "Multidisciplinary Quantum Algorithm Researcher and Data Specialist with a solid engineering foundation in cloud infrastructure and scalable data pipelines. Serves as CEO of TTFT (The Tiger Team Foundation Technology) and Director of The Tiger Team Academy (TTTA), bridging AI and quantum optimization (QUBO, QAOA) with industrial energy systems, startup incubation, and technical education.",
  avatarUrl: "/images/nitikorn-chumnankul.jpg",
  locationLabel: "Thailand · Remote Seoul, South Korea · Serving US & Singapore",
  email: "nitikornchumnankul@gmail.com",
  linkedinUrl: "https://www.linkedin.com/in/nitikorn-chumnankul-4a9479150/",
  githubUrl: "https://github.com/nitikornchumnankul",
  ventures: [
    {
      id: "ttft",
      name: "TTFT — The Tiger Team Foundation Technology",
      shortCode: "TTFT",
      role: "Chief Executive Officer (CEO)",
      url: "https://www.tigerfoundationtech.co.th/",
      summary:
        "Deep-tech R&D company delivering high-performance AI and Quantum optimization algorithms to solve energy bottlenecks and industrial complexity.",
      focusTag: "Deep Tech · AI & Quantum Algorithms",
    },
    {
      id: "ttta",
      name: "The Tiger Team Academy (TTTA)",
      shortCode: "TTTA",
      role: "Director",
      url: "https://www.thetigerteamacademy.net/",
      summary:
        "Technology skills academy and digital innovation incubator developing next-generation builders across Full-Stack Engineering, AI, Data, Cloud, and Innopreneurship.",
      focusTag: "Tech Academy · Digital Startup Incubator",
    },
  ],
  education: [
    {
      period: "2021 — 2026",
      degree: "Master of Science Program in Integrated Science and Innovation",
      institution: "Suranaree University of Technology",
      location: "Thailand",
    },
    {
      period: "2020 — 2021",
      degree: "B.Eng. (Computer Engineering)",
      institution: "Suranaree University of Technology",
      location: "Thailand",
    },
  ],
  credentials: [
    {
      id: "ibm-qiskit-fall-fest-2026",
      title: "2026 Qiskit Fall Fest Mentor",
      issuer: "IBM",
      issuedYear: "2026",
      publicUrl:
        "https://www.credly.com/badges/4af2a043-32da-4509-ac6b-5ccdec4c4d6e/public_url",
      badgeImageUrl:
        "https://images.credly.com/images/c4d30251-0d91-4483-9ed6-b52adeb2952e/linkedin_thumb_2026_Qiskit_Fall_Fest.png",
      description:
        "Issued by IBM Quantum for hosting and mentoring attendees at the official Qiskit Fall Fest, demonstrating leadership across hybrid quantum-classical algorithms and technical community enablement.",
      verificationLabel: "Verified via Credly",
    },
  ],
};

export const CHANNEL_VIDEOS: ChannelVideo[] = [
  {
    id: "vid-disagg-kv-economics",
    title: "Why Colocated LLM Serving Fails at 64k Context: Disaggregating Prefill & Decode on H100 vs GB200",
    category: "AI INFRASTRUCTURE",
    duration: "24:18",
    publishedAt: "2026-11-21",
    viewsLabel: "41.8K views",
    linkedMonographSlug: "silicon-economics-disaggregated-inference",
    youtubeUrl: "https://www.youtube.com/watch?v=nitikorn-disagg-kv-2026",
    thesisLine:
      "Roofline arithmetic proves why mixing compute-bound prefill and memory-bandwidth-bound decode destroys P95 goodput—and how 1P:3D disaggregation lowers $/1M tokens by 53%.",
  },
  {
    id: "vid-x402-wire-anatomy",
    title: "Inside the HTTP 402 Handshake: x402 EIP-3009 Settlement, Replay Attacks & A402 TEE Channels",
    category: "AGENTIC COMMERCE",
    duration: "19:42",
    publishedAt: "2026-12-03",
    viewsLabel: "29.4K views",
    linkedMonographSlug: "http-402-agentic-knowledge-markets",
    youtubeUrl: "https://www.youtube.com/watch?v=nitikorn-x402-anatomy-2026",
    thesisLine:
      "Card rails break below $14.29 at a 5% fee ceiling. We trace the live 402 header challenge, Base L2 USDC verification, and how resource-hash binding prevents cross-endpoint replay.",
  },
  {
    id: "vid-paper2agent-walden",
    title: "Paper2Agent & OpenAlex Walden: Turning Static ArXiv PDFs into Verified MCP Tool Servers",
    category: "SCIENTIFIC COMPUTING",
    duration: "22:05",
    publishedAt: "2026-10-14",
    viewsLabel: "33.1K views",
    linkedMonographSlug: "executable-monographs-paper2agent-openalex",
    youtubeUrl: "https://www.youtube.com/watch?v=nitikorn-paper2agent-walden",
    thesisLine:
      "Static PDFs accumulate O(N) research debt. By pairing OpenAlex Walden metadata graphs with Paper2Agent MCP wrappers, monographs become directly callable by frontier agents.",
  },
  {
    id: "vid-sg-us-compute-arbitrage",
    title: "Singapore vs US-West Inference Unit Economics: Power ($0.19/kWh), NVLink5 & Sovereign Latency",
    category: "SYSTEMS ECONOMICS",
    duration: "16:50",
    publishedAt: "2026-11-28",
    viewsLabel: "18.7K views",
    linkedMonographSlug: "silicon-economics-disaggregated-inference",
    youtubeUrl: "https://www.youtube.com/watch?v=nitikorn-sg-us-tco-2026",
    thesisLine:
      "Modeling ASEAN sovereign inference economics: when Singapore's $0.19/kWh Tier-3 colocation power penalty is offset by FP4 quantization and RDMA KV-cache offloading.",
  },
];

export const MANIFESTO_SLIDES: ManifestoSlide[] = [
  {
    id: "slide-independent-rigor",
    index: "01",
    label: "PRINCIPLE I — MATHEMATICAL RIGOR",
    title: "Zero Sponsored Benchmarks. First-Principles Formulations.",
    description:
      "Every GPU TCO model, QUBO/QAOA energy-grid formulation, and payment-rail break-even threshold is derived from verifiable physics, hardware telemetry, and peer-reviewed literature—never PR decks.",
    metricBadge: "100% Independent Funding",
  },
  {
    id: "slide-reproducible-code",
    index: "02",
    label: "PRINCIPLE II — REPRODUCIBLE CODE",
    title: "Every Equation Ships With Runnable Models & Data Pipelines.",
    description:
      "Drawing from production ETL, cloud infrastructure, and hybrid quantum-classical PoCs, claims are falsifiable on the page via interactive roofline simulators and structured CSV/JSON benchmark tables.",
    metricBadge: "Executable Simulators",
  },
  {
    id: "slide-machine-native-knowledge",
    index: "03",
    label: "PRINCIPLE III — MACHINE-NATIVE KNOWLEDGE",
    title: "Dual-Rail Publishing for Human Engineers and Autonomous Agents.",
    description:
      "Human readers pay via Stripe (USD/SGD PayNow) or Patron fellowships; autonomous research agents discover structured JSON/Markdown via MCP and settle micro-reads natively over HTTP 402 (USDC).",
    metricBadge: "HTTP 402 + MCP Native",
  },
  {
    id: "slide-sg-us-capital-alignment",
    index: "04",
    label: "PRINCIPLE IV — GLOBAL ENGINEERING CORRIDOR",
    title: "Bridging Frontier Quantum/AI Systems with US & Singapore Capital.",
    description:
      "Grounded in remote Seoul energy-grid R&D, Bangkok cloud architecture, and SUT graduate science—serving US & Singapore engineers, researchers, and deep-tech investors underwriting compute and settlement infrastructure.",
    metricBadge: "US · SG · KR Corridor",
  },
];

export const TIMELINE_ENTRIES: TimelineEntry[] = [
  {
    id: "tl-ttft-ceo",
    period: "2025 — Present",
    role: "Chief Executive Officer (CEO)",
    organization: "TTFT — The Tiger Team Foundation Technology",
    organizationUrl: "https://www.tigerfoundationtech.co.th/",
    location: "Thailand · Serving Global Deep-Tech",
    highlight:
      "Leading deep-tech R&D and commercial delivery of high-performance AI and Quantum optimization algorithms engineered to conquer energy bottlenecks and complex industrial systems.",
    impactMetric: "Deep Tech CEO · AI & Quantum R&D",
  },
  {
    id: "tl-orientom-seoul",
    period: "2025 — Present",
    role: "Researcher & Consultant (Remote)",
    organization: "Orientom Co., Ltd.",
    location: "Seoul, South Korea",
    highlight:
      "Translated complex smart energy grid telemetry, load-balancing constraints, and Battery Energy Storage Systems (BESS) into QUBO/QAOA quadratic optimization models. Developed hybrid quantum-classical algorithms for grid reconfiguration, active power flow, and peak-shaving while benchmarking quantum solvers against classical heuristics.",
    impactMetric: "QUBO / QAOA · Smart Grid & BESS PoCs",
  },
  {
    id: "tl-jewellista-ds",
    period: "2024 — 2025",
    role: "Data Scientist (Intern)",
    organization: "Jewellista Trading Co., Ltd.",
    location: "Nakhon Pathom, Thailand",
    highlight:
      "Designed a centralized Data Warehouse and scalable ETL pipelines to ingest rapidly changing multi-department production telemetry, applying Machine Learning predictive analytics to surface operational trends and forecast production bottlenecks.",
    impactMetric: "Data Warehouse · ETL & Predictive ML",
  },
  {
    id: "tl-tiger-team-director",
    period: "2021 — Present",
    role: "Director",
    organization: "The Tiger Team Academy (TTTA)",
    organizationUrl: "https://www.thetigerteamacademy.net/",
    location: "Nakhon Ratchasima, Thailand",
    highlight:
      "Directing an innovation academy and digital startup incubator cultivating next-generation talent in Full-Stack Web Development, AI, Data, Cloud, and Innopreneurship alongside strategic university partnerships and continuous technical training.",
    impactMetric: "Tech Academy & Startup Incubator",
  },
  {
    id: "tl-knacx-cloud",
    period: "2021 — 2024",
    role: "Cloud Engineer",
    organization: "KNACX Corporation Co., Ltd.",
    location: "Bangkok, Thailand",
    highlight:
      "Architected cost-effective AWS & Azure infrastructure, Istio Service Mesh, Kong API Gateway, and Twelve-Factor microservices. Built CI/CD pipelines (Bitbucket, Jenkins, GitLab CI/CD), ran K6 & Apache JMeter load testing, and enforced Linux/Windows security & backup protocols.",
    impactMetric: "AWS / Azure · Istio Mesh & Kong Gateway",
  },
  {
    id: "tl-hiq-analytics",
    period: "2019 — 2020",
    role: "Data Analytics",
    organization: "Hi-Q Food Products Co., Ltd.",
    location: "Samut Prakan, Thailand",
    highlight:
      "Implemented MS SQL data warehousing workflows and Power BI executive visualization dashboards to translate manufacturing and operational metrics into clear decision intelligence.",
    impactMetric: "MS SQL · Data Warehousing & Power BI",
  },
  {
    id: "tl-sut-education",
    period: "2020 — 2026",
    role: "M.Sc. Integrated Science & Innovation · B.Eng. Computer Engineering",
    organization: "Suranaree University of Technology (SUT)",
    location: "Thailand",
    highlight:
      "Completed B.Eng. in Computer Engineering (2020–2021) and Master of Science in Integrated Science and Innovation (2021–2026), bridging mathematical optimization, quantum algorithms, and distributed cloud systems. Recognized as an IBM 2026 Qiskit Fall Fest Mentor.",
    impactMetric: "IBM 2026 Qiskit Fall Fest Mentor · Credly",
  },
];

export const RESEARCH_TOOLKIT: ToolkitItem[] = [
  {
    category: "Quantum & Optimization",
    items: [
      "Quantum Algorithms (QAOA, VQE)",
      "QUBO / Ising Mathematical Formulations",
      "Smart Energy Grids & BESS Optimization",
      "Hybrid Solvers & IBM Qiskit Benchmarking",
    ],
  },
  {
    category: "Advisory & Architecture",
    items: [
      "Technical Feasibility & Quantum Advantage Studies",
      "End-to-End Proof-of-Concept (PoC) Design",
      "Technology Roadmap & Solution Architecture",
      "Stakeholder & Requirement Translation",
    ],
  },
  {
    category: "Cloud, DevOps & Systems",
    items: [
      "AWS & Azure Cloud Infrastructure",
      "Docker, Kubernetes & Istio Service Mesh",
      "Kong API Gateway & Twelve-Factor Apps",
      "GitLab CI, Jenkins, Bitbucket · K6 & JMeter",
    ],
  },
  {
    category: "Data, ML & Observability",
    items: [
      "Python, Bash, Java, C#, TypeScript",
      "ETL Pipelines, Data Warehousing & Predictive ML",
      "MS SQL, PostgreSQL, MySQL, MongoDB",
      "Power BI, Prometheus, Grafana & ELK Stack",
    ],
  },
];
