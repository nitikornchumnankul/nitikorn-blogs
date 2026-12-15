# Research Paper Drafts (`drafts/`)

Place raw `.tex` (LaTeX), `.pdf` (academic PDFs), `.md`, or `.txt` drafts in this folder, then run:

```bash
npm run import:paper -- drafts/your-paper.pdf --tier=PRO --category="QUANTUM OPTIMIZATION"
```

The converter extracts the title, abstract, sections, math blocks, and any `arXiv:` / `DOI` references into a ready-to-publish file inside `content/monographs/<slug>.md` with `<!-- PRO_GATE -->` automatically placed.
