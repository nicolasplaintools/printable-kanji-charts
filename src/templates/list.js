import { site, u } from '../../site.config.js';
import { DEFAULTS, countText, paperCss, printChoices, renderChart } from '../assets/chart.js';
import { neighbours } from '../lists.js';
import { CREDIT, esc, layout, themeButton } from './layout.js';
import { A4, ALL, GRID, LETTER, TABLE } from '../assets/words.js';

/** @typedef {import('../types.js').Kanji} Kanji */
/** @typedef {import('../types.js').KanjiList} KanjiList */

/** @param {number} n */
const AD_SLOT = (n) => `<div class="ad-slot" data-slot="${n}" aria-hidden="true"></div>`;

/**
 * @param {string} name
 * @param {string} label
 * @param {[string | number, string | number][]} options
 * @param {string | number} current
 */
function select(name, label, options, current) {
  return `<label>${label}<select name="${name}">${options
    .map(([v, t]) => `<option value="${v}"${String(v) === String(current) ? ' selected' : ''}>${t}</option>`)
    .join('')}</select></label>`;
}

/** @param {ReturnType<typeof printChoices>} c */
function partSelect(c) {
  const options = c.options
    .map((x) => `<option value="${x.value}"${x.value === String(c.selected) ? ' selected' : ''}>${esc(x.label)}</option>`)
    .join('');
  return `<label class="print-part">Print<select name="part" id="part">${options}</select></label>`;
}

/** @param {Kanji[]} records */
function optionsForm(records) {
  const d = DEFAULTS;
  const c = printChoices(records, d);
  /**
   * @param {string} v
   * @param {string} t
   */
  const check = (v, t) => `<label class="check"><input type="checkbox" name="fields" value="${v}"${d.fields.includes(v) ? ' checked' : ''}> ${t}</label>`;
  return `<form id="opts" class="options" aria-label="Chart options" method="get">
  <h2>Options</h2>
  ${select('layout', 'Layout', [[GRID, 'Grid (cards)'], [TABLE, 'Table (one row per kanji)']], d.layout)}
  <fieldset><legend>Show</legend>${check('r', 'Readings')}${check('m', 'Meaning')}${check('s', 'Strokes')}${check('t', 'Grade / JLPT')}</fieldset>
  ${select('paper', 'Paper', [[A4, 'A4'], [LETTER, 'US Letter']], d.paper)}
  ${c.parts ? `<a id="goto-part" href="#part-${c.selected}"${c.selected === ALL ? ' hidden' : ''}>Go to part ${c.selected}</a>` : ''}
  <div class="print-group">
    ${themeButton()}
    ${c.parts ? partSelect(c) : ''}
    <button type="button" id="print" class="button">${esc(c.button)}</button>
    <p id="print-warning" class="warning"${c.warning ? '' : ' hidden'}>${esc(c.warning)}</p>
  </div>
</form>`;
}

/**
 * @param {KanjiList} list
 * @param {Kanji[]} records
 * @param {string} intro
 */
export function listPage(list, records, intro) {
  const path = `/${list.slug}/`;
  const title = `${list.h1} – Free Printable PDF`;
  const description = `Free printable ${list.h1.replace(/ \(.*\)/, '')} with all ${records.length.toLocaleString('en-US')} kanji: readings, English meanings and stroke counts. Pick a layout, then print or save as PDF.`;
  const near = neighbours(list);

  const body = `<main id="main" class="wrap" data-list="${list.id}" data-base="${site.base}" data-title="${esc(list.h1)}">
  <div class="page">
    <div class="head">
      <h1>${esc(list.h1)}</h1>
      <p class="meta"><span id="count" aria-live="polite">${countText(records.length)}</span></p>
      <p class="intro">${esc(intro)}</p>
      ${AD_SLOT(1)}
    </div>
    ${optionsForm(records)}
    <section class="output" aria-label="Kanji chart">
      <p class="print-title" id="print-title" aria-hidden="true">${esc(list.h1)}${printChoices(records, DEFAULTS).label ? ` · ${esc(printChoices(records, DEFAULTS).label)}` : ''}</p>
      <div id="chart">${renderChart(records, DEFAULTS)}</div>
      <p class="print-credit">${esc(CREDIT)}</p>
      ${AD_SLOT(2)}
    </section>
  </div>
  <nav class="related" aria-label="Related charts">
    <h2>More kanji charts</h2>
    <ul>${near.map((l) => `<li><a href="${u('/' + l.slug + '/')}">${esc(l.h1)}</a></li>`).join('')}<li><a href="${u('/')}">All charts</a></li></ul>
  </nav>
</main>`;

  return layout({
    path,
    title,
    description,
    body,
    bodyClass: 'has-actions',
    scripts: `<style id="paper-style">${paperCss(DEFAULTS.paper)}</style>\n<script type="module" src="${u('/chart-page.js')}"></script>\n`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Printable Kanji Charts', item: `${site.url}/` },
        { '@type': 'ListItem', position: 2, name: list.h1, item: `${site.url}${path}` },
      ],
    },
  });
}
