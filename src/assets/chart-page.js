// The chart page in the browser: keeps the form, the chart and the print controls in step with the options, which
// live in the URL and (except `part`) in localStorage. The server-rendered page already shows the default options.
import { esc, paperCss, parseOptions, printChoices, renderChart, serializeOptions } from './chart.js';
import { parseJson } from './json.js';
import { ALL } from './words.js';

/** @typedef {import('../types.js').Kanji} Kanji */
/** @typedef {import('../types.js').Options} Options */

const STORE_KEY = 'pkc-options';

/** The ids this script looks up; tests/dom-ids.test.js checks that each one exists in a built list page. */
export const DOM_IDS = /** @type {const} */ ([
  'opts', 'chart', 'paper-style', 'print', 'print-title', 'print-warning', 'part', 'goto-part',
]);
/** @typedef {(typeof DOM_IDS)[number]} DomId */

/**
 * @typedef {object} PageElements
 * @property {HTMLElement} main carries data-list, data-base and data-title
 * @property {HTMLFormElement} form
 * @property {HTMLElement} chart
 * @property {HTMLElement} paperStyle
 * @property {HTMLElement} printBtn
 * @property {HTMLElement} printTitle
 * @property {HTMLElement} warning
 * @property {HTMLElement | null} goTo
 * @property {HTMLSelectElement | null} partSelect
 */

/** @returns {string | null} */
const read = () => {
  try {
    return localStorage.getItem(STORE_KEY);
  }
  catch {
    return null;
  }
};

/** @param {string} v */
const write = (v) => {
  try {
    localStorage.setItem(STORE_KEY, v);
  }
  catch { /* storage unavailable */ }
};

/** @param {HTMLFormElement} form */
const inputsOf = (form) => /** @type {HTMLInputElement[]} */ ([...form.elements]);

/**
 * @param {HTMLFormElement} form
 * @param {Options} o
 */
function syncForm(form, o) {
  for (const el of inputsOf(form)) {
    if (!el.name) {
      continue;
    }
    if (el.name === 'fields') {
      el.checked = o.fields.includes(el.value);
    }
    else if (el.name === 'part') {
      el.value = String(o.part ?? '');
    }
    else {
      el.value = String(o[/** @type {'layout' | 'paper'} */ (el.name)]);
    }
  }
}

/** @param {HTMLFormElement} form */
function readForm(form) {
  const p = new URLSearchParams();
  /** @type {string[]} */
  const fields = [];
  for (const el of inputsOf(form)) {
    if (!el.name) {
      continue;
    }
    if (el.name === 'fields') {
      if (el.checked) {
        fields.push(el.value);
      }
    }
    else if (el.value !== '') {
      p.set(el.name, el.value);
    }
  }
  p.set('fields', fields.join());
  return parseOptions(p);
}

/**
 * The page's elements, or null on a page without a chart.
 * @returns {PageElements | null}
 */
function findElements() {
  const byId = (/** @type {DomId} */ id) => document.getElementById(id);
  const main = document.querySelector('[data-list]');
  const form = byId('opts');
  const chart = byId('chart');
  const paperStyle = byId('paper-style');
  const printBtn = byId('print');
  const printTitle = byId('print-title');
  const warning = byId('print-warning');
  const partSelect = byId('part');
  if (!(main instanceof HTMLElement) || !(form instanceof HTMLFormElement)
    || !chart || !paperStyle || !printBtn || !printTitle || !warning) {
    return null;
  }
  return {
    main, form, chart, paperStyle, printBtn, printTitle, warning,
    goTo: byId('goto-part'),
    partSelect: partSelect instanceof HTMLSelectElement ? partSelect : null,
  };
}

export class ChartPage {
  /** @type {Kanji[] | null} */
  list = null;

  /** @param {PageElements} el */
  constructor(el) {
    this.el = el;
    // `part` is specific to one list, so it is never remembered across pages.
    const stored = new URLSearchParams(read() ?? '');
    stored.delete('part');
    this.opts = parseOptions(location.search || stored);
    syncForm(el.form, this.opts);
    el.paperStyle.textContent = paperCss(this.opts.paper);
  }

  /** @returns {ChartPage | null} the page controller, or null when this page has no chart */
  static find() {
    const el = findElements();
    return el ? new ChartPage(el) : null;
  }

  /** Wires the form and loads the list; the static chart stays visible until then. */
  async start() {
    const { form, printBtn, main } = this.el;
    form.addEventListener('input', () => this.update());
    form.addEventListener('submit', (e) => e.preventDefault());
    printBtn.addEventListener('click', () => window.print());
    const res = await fetch(`${main.dataset.base ?? ''}/data/${main.dataset.list}.json`);
    /** @type {Kanji[]} */
    const list = parseJson(await res.text());
    this.list = list;
    const q = serializeOptions(this.opts, list.length).toString();
    // The server-rendered chart and print controls already match the default options.
    if (q) {
      this.render();
      if (!location.search) {
        history.replaceState(null, '', `${location.pathname}?${q}`);
      }
    }
  }

  update() {
    const { form, paperStyle } = this.el;
    this.opts = readForm(form);
    paperStyle.textContent = paperCss(this.opts.paper);
    const q = serializeOptions(this.opts, this.list?.length).toString();
    history.replaceState(null, '', location.pathname + (q ? `?${q}` : ''));
    const keep = serializeOptions(this.opts);
    keep.delete('part');
    write(keep.toString());
    this.render();
  }

  render() {
    const { list, opts } = this;
    const { chart, main, printBtn, printTitle, warning } = this.el;
    if (!list) {
      return;
    }
    chart.innerHTML = renderChart(list, opts);
    const c = printChoices(list, opts);
    this.renderPartControls(c);
    printBtn.textContent = c.button;
    warning.textContent = c.warning;
    warning.hidden = !c.warning;
    printTitle.textContent = c.label ? `${main.dataset.title} · ${c.label}` : String(main.dataset.title);
  }

  /** @param {ReturnType<typeof printChoices>} c */
  renderPartControls(c) {
    const { partSelect, goTo } = this.el;
    if (partSelect && c.parts) {
      partSelect.innerHTML = c.options.map((x) => `<option value="${x.value}">${esc(x.label)}</option>`).join('');
      partSelect.value = String(c.selected);
    }
    if (goTo) {
      goTo.hidden = c.selected === ALL;
      if (c.selected !== ALL) {
        goTo.setAttribute('href', `#part-${c.selected}`);
        goTo.textContent = `Go to part ${c.selected}`;
      }
    }
  }
}

if (typeof document !== 'undefined') {
  ChartPage.find()?.start().catch(() => { /* static chart stays visible */ });
}
