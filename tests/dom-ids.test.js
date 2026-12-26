import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { site } from '../site.config.js';
import { DOM_IDS } from '../src/assets/chart-page.js';

test('every id the page script looks up exists in a list page with parts', () => {
  const html = readFileSync(`dist${site.base}/joyo-kanji-chart/index.html`, 'utf8');
  for (const id of DOM_IDS) {
    assert.ok(html.includes(`id="${id}"`), `id="${id}" is missing from the page`);
  }
});
