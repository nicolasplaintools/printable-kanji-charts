// Chart rendering + options. Pure functions, shared by the build (server-side default chart) and the browser
// (chart-page.js, the live customization).
//
// Fixed, not user options: 4 kanji per row, large kanji (80 px, scaled down with the cell on
// phones), school order (the list order).

import { SECONDARY_GRADE, isElementaryGrade } from './grades.js';
import { KANJI_PER_SHEET } from './sheets.js';
import { A4, ALL, GRID, LETTER, TABLE } from './words.js';

/** @typedef {import('../types.js').Kanji} Kanji */
/** @typedef {import('../types.js').Options} Options */

/** @type {Readonly<Options>} */
export const DEFAULTS = Object.freeze({
  layout: GRID,
  fields: ['r', 'm'],
  paper: A4,
  part: null,
});

const FIELD_ORDER = ['r', 'm', 's', 't'];
const PART_SIZE = 100;
const WARN_SHEETS = 20;
const FALLBACK_KANJI_PER_SHEET = 20;
/** The measured kanji per sheet; a combination that was never measured has no entry. */
/** @type {Partial<Record<string, Partial<Record<string, Partial<Record<string, number>>>>>>} */
const MEASURED = KANJI_PER_SHEET;

/** @type {Record<string, string>} */
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
/** @param {unknown} s */
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ESCAPES[c]);
/** @param {number} n */
const num = (n) => n.toLocaleString('en-US');
/**
 * Returns `value` if it is one of `allowed`, otherwise `fallback`.
 * @template {string} T
 * @param {string | null} value
 * @param {readonly T[]} allowed
 * @param {T} fallback
 * @returns {T}
 */
const oneOf = (value, allowed, fallback) => /** @type {T | undefined} */ (allowed.find((a) => a === value)) ?? fallback;

/**
 * Parses a query string / URLSearchParams. Invalid values silently fall back to defaults.
 * @param {string | URLSearchParams} [query]
 * @returns {Options}
 */
export function parseOptions(query) {
  const p = query instanceof URLSearchParams ? query : new URLSearchParams(query ?? '');
  const o = { ...DEFAULTS, fields: [...DEFAULTS.fields] };

  o.layout = oneOf(p.get('layout'), [GRID, TABLE], o.layout);
  o.paper = oneOf(p.get('paper'), [A4, LETTER], o.paper);

  if (p.has('fields')) {
    const tokens = (p.get('fields') ?? '').split(',').filter(Boolean);
    // `fields=` (empty) means kanji only; unknown tokens make the whole value invalid.
    if (tokens.every((t) => FIELD_ORDER.includes(t))) {
      o.fields = FIELD_ORDER.filter((f) => tokens.includes(f));
    }
  }

  const part = p.get('part');
  if (part === ALL) {
    o.part = ALL;
  }
  else if (/^[1-9]\d{0,3}$/.test(part ?? '')) {
    o.part = Number(part);
  }
  return o;
}

/** Number of printable parts; 0 when the whole list is short enough not to be split. @param {number} total */
export const partCount = (total) => (total > PART_SIZE ? Math.ceil(total / PART_SIZE) : 0);

/**
 * The part that will print: 'all', or a part number. Lists of 100 kanji or fewer always print whole;
 * longer lists default to part 1, and an out-of-range part falls back to it.
 * @param {Options} o
 * @param {number} total
 * @returns {'all' | number}
 */
export function resolvePart(o, total) {
  const parts = partCount(total);
  if (!parts) {
    return ALL;
  }
  if (o.part === ALL) {
    return ALL;
  }
  return o.part !== null && o.part <= parts ? o.part : 1;
}

/**
 * Only non-default options, so shared URLs stay short.
 * @param {Options} o
 * @param {number} [total] list length, to know the default part
 */
export function serializeOptions(o, total) {
  const p = new URLSearchParams();
  if (o.layout !== DEFAULTS.layout) {
    p.set('layout', o.layout);
  }
  if (o.fields.join() !== DEFAULTS.fields.join()) {
    p.set('fields', o.fields.join());
  }
  if (o.paper !== DEFAULTS.paper) {
    p.set('paper', o.paper);
  }
  if (o.part !== null && (total === undefined || (partCount(total) > 0 && resolvePart(o, total) !== 1))) {
    p.set('part', String(resolvePart(o, total ?? Infinity)));
  }
  return p;
}

/** @param {string} paper */
export const paperCss = (paper) => `@page{size:${paper === LETTER ? LETTER : 'A4'};margin:14mm 12mm}`;

/** @param {number} total */
export const countText = (total) => `${num(total)} kanji`;

/**
 * @param {number} i part number (1-based)
 * @param {number} total
 */
const partRange = (i, total) => [(i - 1) * PART_SIZE + 1, Math.min(i * PART_SIZE, total)];

/** @param {number} count kanji to print @param {Options} o */
function sheetsFor(count, o) {
  const perSheet = MEASURED[o.paper]?.[o.layout]?.[o.fields.join(',')] ?? FALLBACK_KANJI_PER_SHEET;
  return Math.max(1, Math.ceil(count / perSheet));
}
/** @param {number} n */
const sheets = (n) => `${n} ${n === 1 ? 'sheet' : 'sheets'}`;

/**
 * Everything the print controls say, for the given list and options.
 * @param {Kanji[]} list
 * @param {Options} o
 */
export function printChoices(list, o) {
  const total = list.length;
  const parts = partCount(total);
  const selected = resolvePart(o, total);
  if (!parts) {
    return { parts, selected, options: [], button: 'Print / Save as PDF', warning: '', label: '' };
  }

  const wholeSheets = sheetsFor(total, o);
  const options = [{ value: ALL, label: `Whole list (${num(total)} kanji, about ${wholeSheets} sheets)` }];
  for (let i = 1; i <= parts; i++) {
    const [a, b] = partRange(i, total);
    const span = `kanji ${a}–${b}, ${list[a - 1].k} to ${list[b - 1].k}`;
    options.push({ value: String(i), label: `Part ${i}: ${span} (${sheets(sheetsFor(b - a + 1, o))})` });
  }
  if (selected === ALL) {
    return {
      parts,
      selected,
      options,
      button: `Print whole list (${sheets(wholeSheets)})`,
      warning: wholeSheets > WARN_SHEETS
        ? `That is a lot of paper: about ${wholeSheets} sheets. Choose a part above to print fewer.` : '',
      label: '',
    };
  }
  const [a, b] = partRange(selected, total);
  const button = `Print part ${selected} (${sheets(sheetsFor(b - a + 1, o))})`;
  return { parts, selected, options, button, warning: '', label: `Part ${selected} · kanji ${a}–${b}` };
}

/** @param {Kanji} r */
function level(r) {
  const t = [];
  if (r.jlpt) {
    t.push(`N${r.jlpt}`);
  }
  if (isElementaryGrade(r.g)) {
    t.push(`G${r.g}`);
  }
  else if (r.g === SECONDARY_GRADE) {
    t.push('Sec.');
  }
  return t.join(' · ');
}

/**
 * @param {string} cls
 * @param {string[]} list
 */
const reading = (cls, list) => `<span class="${cls}" lang="ja">${esc(list.join('・'))}</span>`;

/**
 * @param {Kanji} r
 * @param {Options} o
 */
function card(r, o) {
  const f = o.fields;
  let h = `<li><span class="k" lang="ja">${esc(r.k)}</span>`;
  if (f.includes('r')) {
    h += reading('on', r.on) + reading('kun', r.kun);
  }
  if (f.includes('m')) {
    h += `<span class="m">${esc(r.m.join(', '))}</span>`;
  }
  if (f.includes('s')) {
    h += `<span class="s">${r.s ?? '?'}</span>`;
  }
  if (f.includes('t')) {
    h += `<span class="t">${esc(level(r))}</span>`;
  }
  return h + '</li>';
}

/**
 * Table cells carry data-label so the phone layout can stack them with a label.
 * @param {Kanji} r
 * @param {Options} o
 */
function row(r, o) {
  const f = o.fields;
  let h = `<tr><th scope="row"><span class="k" lang="ja">${esc(r.k)}</span></th>`;
  if (f.includes('r')) {
    h += `<td lang="ja" data-label="On">${esc(r.on.join('・'))}</td>`;
    h += `<td lang="ja" data-label="Kun">${esc(r.kun.join('・'))}</td>`;
  }
  if (f.includes('m')) {
    h += `<td data-label="Meaning">${esc(r.m.join(', '))}</td>`;
  }
  if (f.includes('s')) {
    h += `<td data-label="Strokes">${r.s ?? '?'}</td>`;
  }
  if (f.includes('t')) {
    h += `<td data-label="Level">${esc(level(r))}</td>`;
  }
  return h + '</tr>';
}

/** @param {Options} o */
function head(o) {
  const f = o.fields;
  let h = '<tr><th scope="col">Kanji</th>';
  if (f.includes('r')) {
    h += '<th scope="col">On</th><th scope="col">Kun</th>';
  }
  if (f.includes('m')) {
    h += '<th scope="col">Meaning</th>';
  }
  if (f.includes('s')) {
    h += '<th scope="col">Strokes</th>';
  }
  if (f.includes('t')) {
    h += '<th scope="col">Level</th>';
  }
  return h + '</tr>';
}

/**
 * @param {Kanji[]} items
 * @param {Options} o
 */
function block(items, o) {
  return o.layout === TABLE
    ? `<table><thead>${head(o)}</thead><tbody>${items.map((r) => row(r, o)).join('')}</tbody></table>`
    : `<ul>${items.map((r) => card(r, o)).join('')}</ul>`;
}

/**
 * Returns the inner HTML of #chart for the given list (already in school order) and options.
 * Long lists are shown whole but split into numbered parts by a divider; the part chosen for
 * printing is marked `print`, and only it (or all parts) prints.
 * @param {Kanji[]} list
 * @param {Options} o
 */
export function renderChart(list, o) {
  const total = list.length;
  const parts = partCount(total);
  if (!parts) {
    return `<div class="chart" data-layout="${o.layout}">${block(list, o)}</div>`;
  }

  const selected = resolvePart(o, total);
  let h = `<div class="chart" data-layout="${o.layout}">`;
  for (let i = 1; i <= parts; i++) {
    const [a, b] = partRange(i, total);
    const on = selected === ALL || selected === i;
    const mark = selected === i ? '<span class="sel"> · selected for printing</span>' : '';
    const cls = `part${on ? ' print' : ''}${selected === i ? ' chosen' : ''}`;
    const divider = `<p class="part-divider"><span>Part ${i} · kanji ${a}–${b}</span>${mark}</p>`;
    h += `<section class="${cls}" id="part-${i}">${divider}${block(list.slice(a - 1, b), o)}</section>`;
  }
  return h + '</div>';
}
