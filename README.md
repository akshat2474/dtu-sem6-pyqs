# DTU Sem 6 PYQs

**Live Website:** **[https://dtu-sem6-pyqs.vercel.app](https://dtu-sem6-pyqs.vercel.app)**

A verified, searchable archive and exam study workbench for DTU B.Tech Computer Science (6th Semester) previous-year question papers — bundled strictly by subject code into OCR-searchable PDFs with reconstructed tables, topic-wise exam filters, and dedicated management solutions.

![DTU Sem 6 PYQs — Monochrome Slate Mist](docs/preview.png)

## What's Inside

- **85 verified exam papers** across **5 subjects** (`2016–2026`), separated cleanly into **23 per-code combined OCR PDFs** (`143` OCR-searchable pages with bookmarks; legacy codes never mixed into one file).
- **1 dedicated solutions set** (`MG301/MG302`, `93` native-text pages till 2023).
- **499 extracted questions** indexed into canonical syllabus topics (`0.4%` unclassified) with **`All exams · Mid Sem · End Sem · Supp`** filtering, 1-click question/topic copy, and direct PDF page jumps.
- **2D table & prose OCR reconstruction** so numerical tables (e.g., k-means, Apriori, confusion matrices) render as clean HTML `<table>`s and copy accurately while solving.
- **Dual study themes** (`Monochrome Slate Mist` dark + `Warm Archival Paper` light), `localStorage` solved-paper/topic checklist, `⌘K` instant dual search, and keyboard-first PDF + OCR split-pane reader (`←` / `→` pages, `c` copy).

| Code | Subject | Papers | Combined OCR Bundles | Dedicated Solutions |
| --- | --- | ---: | --- | --- |
| `CS304n` | Data Warehousing & Data Mining | 16 | `IT405`, `SE417`, `CO404`, `BIO5301`, `BT6522`, `IT4136` | — |
| `MG302n` | Fundamentals of Management | 44 | `MG302`, `MG301`, `MG201`, `MG202`, `CHU102`, `CMG202` | `MG301-302` (93 pp) |
| `IT308` | Pattern Recognition & Applications | 19 | `CO324`, `IT307`, `AI5304`, `CSE6401`, `IT4125`, `SPD502`*, `EC6723`* | — |
| `HU308` | Mathematical Economics | 5 | `HU308`, `HU351`*, `MC404`* | — |
| `HU328` | Theatre & Stagecraft | 1 | `HU328` | — |
| `CS302a` | LLMs & Prompt Engineering | 0 | Not yet in public DTU archives | — |
| `MOOC306` | MOOC Course | 0 | Evaluated via SWAYAM / NPTEL | — |

\* Related DTU syllabus codes kept in separate clearly labeled bundles. Two mislabeled 2010 scans (`CO404` Automata, `IT405` Digital System Design) were caught via page-1 OCR and excluded. See [`INDEX.md`](INDEX.md) for the full paper audit.

## Local Development

The web archive lives in [`site/`](site/) (`Vite 6 + React 19 + TypeScript`):

```bash
cd site
npm install
npm run dev
```

To build the static production bundle (syncs the 24 combined OCR + solution PDFs from the local archive folders if present):

```bash
cd site
npm run build
npm run preview
```

## Sources

- [dtech2021.vercel.app](https://dtech2021.vercel.app/)
- DTU Library DSpace (`http://14.139.251.106:8080/jspui/handle/repository/21382`)
