# Printable Kanji Charts

Static website where learners generate printable kanji charts in the browser and save them as PDF
(browser print dialog). Lists: JLPT N5–N1, the 2,136 Jōyō kanji, school grades 1–6.
No framework, no backend, no runtime dependencies. Node.js 20+.

**Live:** https://nicolasplaintools.github.io/printable-kanji-charts/ (published by GitHub Actions on every push to `main`).

## Commands

| Command | What it does |
| --- | --- |
| `npm run build` | `build-data` (raw → `data/lists/*.json`), `build-pages` (→ `dist/`), then `build-zip` (→ `dist.zip`, an archive of the built site; needs the `zip` command). Works offline. |
| `npm run typecheck` | Type-check the JSDoc annotations with `tsc` (no emit; types live in `src/types.js`). |
| `npm run lint` | ESLint (typescript-eslint, sonarjs): size, complexity and parameter limits, no magic numbers, no bare option words. See `CLAUDE.md`. |
| `npm test` | Typecheck, lint, layer rules (`deps`), unused code (`knip`), build, then unit and page tests (`node --test`). |
| `npm run e2e` | Browser check of the chart page with Chrome (run `npm run build` first). |
| `npm run serve` | Preview `dist/` at http://localhost:8080 (redirects `/` to `/kanji-charts/`) |
| `npm run measure-sheets` | Re-measure kanji per printed sheet with headless Chrome (needs `npm run build` first; `CHROME=...` if not `google-chrome`). Writes `src/assets/sheets.js`. Re-run after changing the print CSS. |
| `npm run fetch-data` | Re-download the pinned raw data into `data/raw/` (needs network). |

## Layout

```
data/raw/        pinned source files (see SOURCES.md): KANJIDIC2 data + the official grade table
data/lists/      generated list JSON, one per list (CC BY-SA)
data/intros.json intro text per list page
scripts/         fetch-data, build-data, build-pages, build-zip, serve, e2e, measure-sheets
src/lists.js     the list definitions
src/templates/   layout, list, home, about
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

## Deployment

The site is published on GitHub Pages by `.github/workflows/test.yml`: every push to `main` runs `npm test` and, if it
passes, builds and deploys `dist/printable-kanji-charts/`.

The address is set at build time with two environment variables (defaults in `site.config.js`):

| Variable | Set by the workflow | Default |
| --- | --- | --- |
| `SITE_ORIGIN` | `https://nicolasplaintools.github.io` | `https://nicolasplaintools.com` |
| `BASE_PATH` | `/printable-kanji-charts` | `/kanji-charts` |

The output goes to `dist<BASE_PATH>/`. A local `npm run build` uses the defaults; `BASE_PATH=` builds for the root.
To serve the site from another address, change the two variables in the workflow.

## Data and licences

Kanji data: KANJIDIC2 © EDRDG, CC BY-SA (https://www.edrdg.org/edrdg/licence.html), via
[kanji-data](https://github.com/davidluzgouveia/kanji-data). Derived `data/lists/*.json` are shared under CC BY-SA.

## Open item

- Confirm the licence of the Jonathan Waller JLPT lists. If its terms do not allow this use, drop the JLPT lists from
  `src/lists.js`.
