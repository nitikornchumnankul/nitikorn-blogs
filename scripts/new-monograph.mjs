#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) {
  console.log("Usage: npm run new:monograph -- \"Your Monograph Title\" [--tier=PRO|OPEN] [--category=\"QUANTUM OPTIMIZATION\"] [--price=0.15]");
  process.exit(0);
}

let title = "";
let tier = "PRO";
let category = "SYSTEMS RESEARCH";
let price = "0.15";

for (const arg of args) {
  if (arg.startsWith("--tier=")) tier = arg.slice(7).toUpperCase() === "OPEN" ? "OPEN" : "PRO";
  else if (arg.startsWith("--category=")) category = arg.slice(11).toUpperCase();
  else if (arg.startsWith("--price=")) price = arg.slice(8);
  else if (!arg.startsWith("--") && !title) title = arg;
}

if (!title) {
  title = "New Technical Monograph";
}

const slug =
  title
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72) || `monograph-${Date.now()}`;

const templatePath = path.join(process.cwd(), "content", "monographs", "_TEMPLATE.md");
const outPath = path.join(process.cwd(), "content", "monographs", `${slug}.md`);

if (fs.existsSync(outPath)) {
  console.error(`File already exists: ${outPath}`);
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
let content = fs.existsSync(templatePath)
  ? fs.readFileSync(templatePath, "utf8")
  : `---\ntitle: "${title}"\naccessTier: "${tier}"\n---\n\n## Overview\n\nWrite here.\n`;

content = content
  .replace(/category:\s*"[^"]*"/, `category: "${category}"`)
  .replace(/title:\s*"[^"]*"/, `title: "${title.replace(/"/g, '\\"')}"`)
  .replace(/publishedAt:\s*"[^"]*"/, `publishedAt: "${today}"`)
  .replace(/accessTier:\s*"[^"]*"/, `accessTier: "${tier}"`)
  .replace(/aiPriceUsdc:\s*"[^"]*"/, `aiPriceUsdc: "${price}"`);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, content, "utf8");
console.log(`Created drop-in monograph: ${outPath}`);
