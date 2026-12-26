// Measures how many kanji fit on one printed sheet, once per paper, layout and set of shown fields,
// and writes the constants to src/assets/sheets.js. Needs `npm run build` first and Chrome/Chromium
// (set CHROME=/path/to/chrome if it is not `google-chrome`). Run again if the print CSS changes.
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { site } from '../site.config.js';
import { paperCss, renderChart } from '../src/assets/chart.js';
import { parseJson } from '../src/assets/json.js';
import { A4, ALL, GRID, LETTER, TABLE } from '../src/assets/words.js';

/** @typedef {import('../src/types.js').Kanji} Kanji */
/** @typedef {Record<string, Record<string, Record<string, number>>>} Sheets paper -> layout -> fields -> kanji */

const SAMPLE_EVERY = 4; // every 4th kanji of the Jōyō list: a representative mix, and fast to lay out
const CHROME_TIMEOUT_MS = 120_000;
const PARALLEL = 4; // Chrome processes at once
const TENTHS = 10; // the result is kept to one decimal

const run = promisify(execFile);
const chrome = process.env.CHROME ?? 'google-chrome';
const css = `file://${resolve('dist' + site.base, 'styles.css')}`;

/** @type {Kanji[]} */
const joyo = parseJson(await readFile('data/lists/joyo.json', 'utf8'));
const list = joyo.filter((_, i) => i % SAMPLE_EVERY === 0);
/** @type {string[][]} */
const fieldSets = [[]];
for (const f of ['r', 'm', 's', 't']) {
  fieldSets.push(...fieldSets.map((s) => [...s, f]));
}

const dir = await mkdtemp(join(tmpdir(), 'pkc-sheets-'));

/**
 * The page Chrome prints: the real stylesheet and the chart, as with "Whole list" selected.
 * @param {string} chart
 * @param {'a4' | 'letter'} paper
 */
const printPage = (chart, paper) => [
  '<!doctype html><html lang="en" data-theme="seiji"><meta charset="utf-8">',
  `<link rel="stylesheet" href="${css}"><style>${paperCss(paper)}</style>`,
  '<body><main class="wrap"><div class="page"><section class="output">',
  `<p class="print-title">Jōyō Kanji Chart</p><div id="chart">${chart}</div><p class="print-credit">credit</p>`,
  '</section></div></main></body></html>',
].join('');

/**
 * @param {string} html path of the page
 * @param {string} pdf path of the PDF to write
 * @param {string} profile Chrome profile directory
 */
const printToPdf = (html, pdf, profile) => run(chrome, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer',
  `--user-data-dir=${profile}`, `--print-to-pdf=${pdf}`, `file://${html}`,
], { timeout: CHROME_TIMEOUT_MS });

/**
 * Kanji per sheet for one combination.
 * @param {'a4' | 'letter'} paper
 * @param {'grid' | 'table'} layout
 * @param {string[]} fields
 */
async function measure(paper, layout, fields) {
  const name = `${paper}-${layout}-${fields.join('') || 'none'}`;
  const html = join(dir, `${name}.html`);
  const pdf = join(dir, `${name}.pdf`);
  await writeFile(html, printPage(renderChart(list, { layout, fields, paper, part: ALL }), paper));
  await printToPdf(html, pdf, join(dir, `profile-${name}`));
  const pages = (await readFile(pdf, 'latin1')).match(/\/Type\s*\/Page(?!\w)/g)?.length ?? 0;
  if (!pages) {
    throw new Error(`Could not count pages for ${name}`);
  }
  return list.length / pages;
}

/**
 * Stores one result.
 * @param {Sheets} out
 * @param {{ paper: string, layout: string, fields: string[] }} job
 * @param {number} perSheet
 */
function record(out, job, perSheet) {
  const byLayout = (out[job.paper] ??= {});
  const byFields = (byLayout[job.layout] ??= {});
  byFields[job.fields.join(',')] = Math.round(perSheet * TENTHS) / TENTHS;
}

/** @type {Sheets} */
const out = {};
/** @type {{ paper: 'a4' | 'letter', layout: 'grid' | 'table', fields: string[] }[]} */
const queue = [];
for (const paper of /** @type {const} */ ([A4, LETTER])) {
  for (const layout of /** @type {const} */ ([GRID, TABLE])) {
    for (const fields of fieldSets) {
      queue.push({ paper, layout, fields });
    }
  }
}
await Promise.all(Array.from({ length: PARALLEL }, async () => {
  for (let job = queue.shift(); job; job = queue.shift()) {
    const perSheet = await measure(job.paper, job.layout, job.fields);
    record(out, job, perSheet);
    console.log(job.paper, job.layout, job.fields.join(',') || '(kanji only)', perSheet.toFixed(1));
  }
}));
await rm(dir, { recursive: true, force: true });

/**
 * The same object with its keys in a stable order, for readable diffs.
 * @template T
 * @param {Record<string, T>} obj
 * @param {(v: T) => T} [inner] how to treat each value
 * @returns {Record<string, T>}
 */
const sortKeys = (obj, inner = (v) => v) =>
  Object.fromEntries(Object.keys(obj).sort((a, b) => a.localeCompare(b)).map((k) => [k, inner(obj[k])]));

const sorted = sortKeys(out, (byLayout) => sortKeys(byLayout, (byFields) => sortKeys(byFields)));
const header = [
  '// Kanji per printed sheet, by paper, layout and shown fields (key: fields joined by ",").',
  '// Generated by `npm run measure-sheets` (scripts/measure-sheets.js) with headless Chrome; do not edit by',
  '// hand.',
  '/** @type {Record<string, Record<string, Record<string, number>>>} */',
].join('\n');
const body = JSON.stringify(sorted, null, 2);
await writeFile('src/assets/sheets.js', `${header}\nexport const KANJI_PER_SHEET = ${body};\n`);
console.log('Wrote src/assets/sheets.js');
