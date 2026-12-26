# Printable Kanji Charts

Static website where learners generate printable kanji charts in the browser and save them as PDF
(browser print dialog). Lists: JLPT N5–N1, the 2,136 Jōyō kanji, school grades 1–6.
No framework, no backend, no runtime dependencies. Node.js 20+.

**Live:** https://nicolasplaintools.github.io/printable-kanji-charts/ (published by GitHub Actions on every push to `main`).

## Commands

| Command | What it does |
| --- | --- |
| `npm run build` | `build-data` (raw → `data/lists/*.json`), `build-pages` (→ `dist/`), then `build-zip` (→ `dist.zip`, ready to upload to Cloudflare Pages; needs the `zip` command). Works offline. |
| `npm run typecheck` | Type-check the JSDoc annotations with `tsc` (no emit; types live in `src/types.js`). |
| `npm run lint` | ESLint (typescript-eslint, sonarjs): size, complexity and parameter limits, no magic numbers, no bare option words. See `CLAUDE.md`. |
| `npm test` | Typecheck, lint, build, then run unit and page tests (`node --test`). |
| `npm run serve` | Preview `dist/` at http://localhost:8080 (redirects `/` to `/kanji-charts/`) |
| `npm run measure-sheets` | Re-measure kanji per printed sheet with headless Chrome (needs `npm run build` first; `CHROME=...` if not `google-chrome`). Writes `src/assets/sheets.js`. Re-run after changing the print CSS. |
| `npm run fetch-data` | Re-download the pinned raw data into `data/raw/` (needs network). |

## Layout

```
data/raw/        pinned source files (see SOURCES.md): KANJIDIC2 data + the official grade table
data/lists/      generated list JSON, one per list (CC BY-SA)
data/intros.json hand-written intro per list page
scripts/         fetch-data, build-data, build-pages, serve
src/lists.js     the list definitions
src/templates/   layout, list, home, about, privacy
src/assets/      chart.js (rendering + options), chart-page.js (the browser page), styles.css, favicon  (copied to dist/kanji-charts/)
dist/kanji-charts/  build output (not committed); the site is nested under its URL path
```

## Kanji order

Every list (JLPT, Jōyō, grades) uses school order: grades 1-6 follow the Ministry of Education's
学年別漢字配当表 (1,026 kanji, in official order within each grade, pinned in `data/raw/gakunen-haitou.wikitext`);
the remaining kanji follow by frequency. The grade table also overrides KANJIDIC2's older grades.

## Options

Users choose layout (grid/table), shown fields, paper size and, on lists of more than 100 kanji, which
100-kanji part to print (URL params `layout`, `fields`, `paper`, `part=all|1|2…`). The whole list stays
on screen with dividers between parts; only the chosen part prints. Sheet counts shown next to each
choice come from `src/assets/sheets.js` (measured, see above).
The grid is always 4 kanji per row, kanji about 55% of the cell width capped at 80 px. Theme: Seiji (light) / Kon (dark) with a header toggle.

## Adding a list

1. Add an entry to `src/lists.js`.
2. Add an intro (100–200 words, written by hand) to `data/intros.json`.
3. `npm run build`.

## Configuration


## Part of nicolasplaintools.com

This tool is served at `https://nicolasplaintools.com/kanji-charts/`. The main site (repo `nicolasplaintools`,
the "hub") owns `robots.txt` and `ads.txt`, and proxies
`/kanji-charts/*` to this project's Cloudflare Pages deployment. Here:

- Everything is built under `dist/kanji-charts/` (`BASE_PATH`, default `/kanji-charts`), so the proxy forwards paths unchanged.
- `SITE_ORIGIN` (default `https://nicolasplaintools.com`) and `BASE_PATH` can be overridden at build time,
  e.g. `SITE_ORIGIN=https://x.pages.dev BASE_PATH= npm run build` for a standalone preview at the root.
- The pages do not link to the hub. The sitemap is `/kanji-charts/sitemap.xml`; the hub's `robots.txt` lists it.
- The theme is stored under `npt-theme`, shared by every tool on the domain.
- Deploy: upload `dist.zip` to this project's Cloudflare Pages (or connect the repo with build command `npm run build`, output `dist`).

## Data and licences

Kanji data: KANJIDIC2 © EDRDG, CC BY-SA (https://www.edrdg.org/edrdg/licence.html), via
[kanji-data](https://github.com/davidluzgouveia/kanji-data). Derived `data/lists/*.json` are shared under CC BY-SA.

## Before launch (owner)

- [ ] Confirm the licence of the Jonathan Waller JLPT lists; if it forbids commercial use, drop the JLPT lists from `src/lists.js`.
- [ ] Set - [ ] Spot-check the grade 1 order against the official table.
- [ ] Review the intros in `data/intros.json` (drafted by Claude; the spec asks for hand-written text).
- [ ] Manual checks: Save as PDF in Chrome and Safari on A4 and Letter, 360 px / keyboard-only pass, spot-check 20 kanji on jisho.org.
- [ ] Run Lighthouse on the N5 and Jōyō pages; validate the HTML.
