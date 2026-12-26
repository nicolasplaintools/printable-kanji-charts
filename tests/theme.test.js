import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync('src/assets/styles.css', 'utf8');

/**
 * Token values of the first rule whose selector starts with `selector`.
 * @param {string} selector
 * @returns {Record<string, string>}
 */
function tokens(selector) {
  const open = css.indexOf('{', css.indexOf(selector));
  const block = css.slice(open + 1, css.indexOf('}', open));
  /** @type {Record<string, string>} */
  const found = {};
  for (const declaration of block.split(';')) {
    const [name, value] = declaration.trim().slice(2).split(':').map((part) => part.trim());
    if (name && value && declaration.trim().startsWith('--') && /^#[0-9a-f]{6}$/i.test(value)) {
      found[name] = value;
    }
  }
  return found;
}
/** @param {string} hex */
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/**
 * @param {string} a
 * @param {string} b
 */
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const themes = { seiji: tokens(':root[data-theme="seiji"]'), kon: tokens(':root[data-theme="kon"]') };

test('theme tokens match the spec', () => {
  assert.deepEqual(themes.seiji, {
    paper: '#e3ece6', cell: '#f3f7f4', ink: '#23323e', muted: '#55636e', accent: '#2e5a7a', 'on-accent': '#f3f7f4',
    guide: '#b8ccc0',
  });
  assert.deepEqual(themes.kon, {
    paper: '#1b2433', cell: '#222d3f', ink: '#e3e8f0', muted: '#a7b2c4', accent: '#e2a65a', 'on-accent': '#1b2433',
    guide: '#3a4a63',
  });
});

for (const [name, t] of Object.entries(themes)) {
  test(`${name}: text, readings and links reach 4.5:1 on --paper and --cell`, () => {
    for (const bg of ['paper', 'cell']) {
      for (const fg of ['ink', 'muted', 'accent']) {
        const ratio = contrast(t[fg], t[bg]);
        assert.ok(ratio >= 4.5, `${name}: --${fg} on --${bg} is ${ratio.toFixed(2)}:1`);
      }
    }
    const button = contrast(t['on-accent'], t.accent);
    assert.ok(button >= 4.5, `${name}: --on-accent on --accent is ${button.toFixed(2)}:1`);
  });
}

test('print ignores the theme', () => {
  const print = css.slice(css.indexOf('@media print'));
  assert.match(print, /:root\[data-theme="kon"\]/);
  assert.match(print, /--ink: #000/);
});
