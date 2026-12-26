import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseJson } from '../src/assets/json.js';
import { DEFAULTS, parseOptions, renderChart, serializeOptions } from '../src/assets/chart.js';

/** @typedef {import('../src/types.js').Kanji} Kanji */

/** @type {Kanji[]} */
const list = parseJson(readFileSync('data/lists/joyo.json', 'utf8'));
/** @param {string} q */
const html = (q) => renderChart(list, parseOptions(q));
/** @param {string} s */
const itemCount = (s) => (s.match(/<li>/g) ?? []).length;

test('no params gives the defaults', () => {
  assert.deepEqual(parseOptions(''), DEFAULTS);
});

test('invalid values fall back to defaults silently', () => {
  assert.deepEqual(parseOptions('layout=x&fields=zz&paper=a3'), DEFAULTS);
});

test('removed options are ignored (4 per row, large kanji, school order are fixed)', () => {
  assert.deepEqual(parseOptions('cols=10&size=s&sort=freq&from=5&to=9&practice=m'), DEFAULTS);
  assert.equal(itemCount(html('cols=10&from=5&to=9')), list.length);
});

test('layout', () => {
  assert.match(html('layout=table'), /<table>/);
  assert.match(html('layout=grid'), /<ul>/);
});

test('fields', () => {
  assert.match(html('fields=r,m,s,t'), /class="s"/);
  assert.match(html('fields=r,m,s,t'), /class="t"/);
  assert.doesNotMatch(html('fields=s'), /class="on"/);
  assert.doesNotMatch(html('fields='), /class="m"/);
  assert.match(html('layout=table&fields=s'), /<th scope="col">Strokes<\/th>/);
});

test('paper', () => {
  assert.equal(parseOptions('paper=letter').paper, 'letter');
});

test('the chart keeps the list (school) order and shows every kanji', () => {
  const out = html('');
  assert.equal(itemCount(out), 2136);
  assert.ok(out.indexOf('>一<') < out.indexOf('>右<'));
});

test('serialize omits defaults and round-trips', () => {
  assert.equal(serializeOptions(DEFAULTS).toString(), '');
  const q = 'layout=table&fields=r%2Cs&paper=letter';
  assert.equal(serializeOptions(parseOptions(q)).toString(), new URLSearchParams(q).toString());
});

test('re-rendering all 2,136 kanji takes well under 100 ms', () => {
  const o = parseOptions('fields=r,m,s,t');
  renderChart(list, o); // warm up
  const t0 = performance.now();
  renderChart(list, o);
  assert.ok(performance.now() - t0 < 100);
});

test('output is HTML-escaped', () => {
  const out = renderChart([{ k: '<', on: [], kun: [], m: ['a&b'], s: 1, g: 1, f: 1, jlpt: null }], DEFAULTS);
  assert.match(out, /&lt;/);
  assert.match(out, /a&amp;b/);
});

/* ---- printing long lists in parts ---- */
import { partCount, printChoices, resolvePart } from '../src/assets/chart.js';

/** @type {Kanji[]} */
const n5 = parseJson(readFileSync('data/lists/jlpt-n5.json', 'utf8'));

test('part param: all, a number, or ignored', () => {
  assert.equal(parseOptions('part=all').part, 'all');
  assert.equal(parseOptions('part=3').part, 3);
  assert.equal(parseOptions('part=0').part, null);
  assert.equal(parseOptions('part=x').part, null);
});

test('lists of 100 or fewer kanji are never split; longer ones default to part 1', () => {
  assert.equal(partCount(80), 0);
  assert.equal(partCount(100), 0);
  assert.equal(partCount(101), 2);
  assert.equal(partCount(2136), 22);
  assert.equal(resolvePart(parseOptions('part=3'), 80), 'all');
  assert.equal(resolvePart(parseOptions(''), 2136), 1);
  assert.equal(resolvePart(parseOptions('part=all'), 2136), 'all');
  assert.equal(resolvePart(parseOptions('part=3'), 2136), 3);
  assert.equal(resolvePart(parseOptions('part=99'), 2136), 1, 'out of range falls back to part 1');
});

test('short lists have no part control and a plain print button', () => {
  const c = printChoices(n5, parseOptions(''));
  assert.equal(c.parts, 0);
  assert.deepEqual(c.options, []);
  assert.equal(c.button, 'Print / Save as PDF');
  assert.doesNotMatch(renderChart(n5, parseOptions('')), /part-divider/);
});

test('print choices name range, first and last kanji, and sheet count', () => {
  const c = printChoices(list, parseOptions(''));
  assert.equal(c.options.length, 23);
  assert.match(c.options[0].label, /^Whole list \(2,136 kanji, about \d+ sheets\)$/);
  const label = new RegExp(`^Part 1: kanji 1–100, ${list[0].k} to ${list[99].k} \\(\\d+ sheets?\\)$`);
  assert.match(c.options[1].label, label);
  assert.match(c.options[22].label, new RegExp(`^Part 22: kanji 2101–2136, ${list[2100].k} to ${list[2135].k} `));
  assert.match(c.button, /^Print part 1 \(\d+ sheets?\)$/);
  assert.equal(c.warning, '');
});

test('the button repeats the choice; whole list above 20 sheets shows a one-line warning', () => {
  const part = printChoices(list, parseOptions('part=2'));
  assert.match(part.button, /^Print part 2 \(/);
  const whole = printChoices(list, parseOptions('part=all'));
  assert.match(whole.button, /^Print whole list \(\d+ sheets\)$/);
  assert.match(whole.warning, /about \d+ sheets/);
  assert.doesNotMatch(whole.warning, /\n/);
});

test('sheet counts follow the paper, layout and fields', () => {
  const grid = printChoices(list, parseOptions('')).options[0].label;
  const table = printChoices(list, parseOptions('layout=table&fields=r,m,s,t')).options[0].label;
  assert.notEqual(grid, table);
});

test('the whole list stays on screen, split by dividers; the chosen part is marked for print', () => {
  const out = html('part=2');
  assert.equal((out.match(/<section class="part/g) ?? []).length, 22);
  assert.equal((out.match(/<li>/g) ?? []).length, 2136);
  assert.match(out, /Part 2 · kanji 101–200/);
  assert.equal((out.match(/class="part print chosen"/g) ?? []).length, 1);
  assert.match(out, /<section class="part print chosen" id="part-2">/);
  assert.equal((out.match(/class="part"/g) ?? []).length, 21, 'other parts do not print');
  const all = html('part=all');
  assert.equal((all.match(/class="part print"/g) ?? []).length, 22);
  assert.doesNotMatch(all, /chosen/);
});

test('serialize omits the default part', () => {
  assert.equal(serializeOptions(parseOptions('part=1'), 2136).toString(), '');
  assert.equal(serializeOptions(parseOptions('part=3'), 2136).toString(), 'part=3');
  assert.equal(serializeOptions(parseOptions('part=all'), 2136).toString(), 'part=all');
  assert.equal(serializeOptions(parseOptions('part=3'), 80).toString(), '', 'short lists ignore part');
});
