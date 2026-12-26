import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { test } from 'node:test';
import { site } from '../site.config.js';
import { parseJson } from '../src/assets/json.js';
import { LISTS } from '../src/lists.js';

const paths = ['/', '/about/', '/data/', ...LISTS.map((l) => `/${l.slug}/`)];
/** @param {string} p */
const out = (p) => `dist${site.base}${p}`;
/** @param {string} p */
const page = (p) => readFileSync(out(`${p}index.html`), 'utf8');
/**
 * @param {string} h
 * @param {RegExp} re
 */
const tag = (h, re) => re.exec(h)?.[1] ?? '';

test('every page exists and is in sitemap.xml', () => {
  const sitemap = readFileSync(out('/sitemap.xml'), 'utf8');
  for (const p of paths) {
    assert.ok(existsSync(out(`${p}index.html`)), `${p} missing`);
    assert.ok(sitemap.includes(`<loc>${site.url}${p}</loc>`), `${p} not in sitemap`);
  }
  assert.ok(!existsSync('dist/robots.txt'), 'robots.txt belongs to the hub');
  assert.ok(!existsSync(out('/privacy/index.html')), 'privacy belongs to the hub');
});

test('titles, descriptions and canonicals are unique; lengths are in range', () => {
  /** @type {Record<string, Set<string>>} */
  const seen = { title: new Set(), description: new Set(), canonical: new Set() };
  for (const p of paths) {
    const h = page(p);
    const title = tag(h, /<title>(.*?)<\/title>/);
    const description = tag(h, /<meta name="description" content="(.*?)">/);
    const canonical = tag(h, /<link rel="canonical" href="(.*?)">/);
    for (const [k, v] of Object.entries({ title, description, canonical })) {
      assert.ok(v, `${p}: no ${k}`);
      assert.ok(!seen[k].has(v), `${p}: duplicate ${k}`);
      seen[k].add(v);
    }
    assert.equal(canonical, site.url + p);
    assert.ok(title.length < 60, `${p}: title ${title.length} chars`);
    if (p.endsWith('-chart/')) {
      const n = description.length;
      assert.ok(n >= 140 && n <= 160, `${p}: description ${n} chars`);
    }
  }
});

test('list pages: h1, hand-written intro of 100-200 words, full list in HTML, credit, breadcrumb', () => {
  for (const l of LISTS) {
    const h = page(`/${l.slug}/`);
    assert.equal(tag(h, /<h1>(.*?)<\/h1>/), l.h1);
    assert.ok(tag(h, /<title>(.*?)<\/title>/).startsWith(l.h1));
    const words = tag(h, /<p class="intro">(.*?)<\/p>/).split(/\s+/).length;
    assert.ok(words >= 100 && words <= 200, `${l.id}: intro has ${words} words`);
    /** @type {unknown[]} */
    const records = parseJson(readFileSync(`data/lists/${l.id}.json`, 'utf8'));
    const count = records.length;
    assert.equal((h.match(/<li><span class="k"/g) ?? []).length, count, `${l.id}: kanji missing from HTML`);
    assert.match(h, /lang="en"/);
    assert.match(h, /lang="ja"/);
    assert.match(h, /BreadcrumbList/);
    assert.equal((h.match(/class="ad-slot"/g) ?? []).length, 2);
    assert.match(h, /Kanji data from KANJIDIC2/);
  }
});

test('source credit is on every page', () => {
  for (const p of paths) {
    const credit = /Kanji data from KANJIDIC2 by the Electronic Dictionary Research and Development Group, used under/;
    assert.match(page(p), credit, p);
  }
});

test('list pages stay under 100 KB transferred (gzip) excluding list JSON, except the Jōyō page', () => {
  for (const l of LISTS) {
    const kb = gzipSync(readFileSync(out(`/${l.slug}/index.html`))).length / 1024;
    if (l.id !== 'joyo') {
      assert.ok(kb < 100, `${l.id}: ${kb.toFixed(0)} KB`);
    }
  }
  const joyo = gzipSync(readFileSync(out('/joyo-kanji-chart/index.html'))).length / 1024;
  console.log(`Jōyō page: ${joyo.toFixed(0)} KB gzipped HTML`);
});

test('theme: inline script before first paint, accessible toggle, theme.js on every page', () => {
  for (const p of paths) {
    const h = page(p);
    assert.match(h, /<script>try\{var t=localStorage\.getItem\('npt-theme'\)\}/, `${p}: no theme script`);
    assert.ok(h.indexOf('npt-theme') < h.indexOf('styles.css'), `${p}: theme script must run before the stylesheet`);
    assert.match(h, /<button type="button" id="theme-toggle"[^>]*aria-label="Switch to dark theme"/, p);
    assert.match(h, new RegExp(`src="${site.base}/theme\\.js"`), p);
  }
});

test('options: only layout, fields and paper; 4 per row fixed', () => {
  const h = page('/jlpt-n5-kanji-chart/');
  for (const name of ['layout', 'fields', 'paper']) {
    assert.match(h, new RegExp(`name="${name}"`));
  }
  for (const name of ['cols', 'size', 'sort', 'from', 'to', 'practice']) {
    assert.doesNotMatch(h, new RegExp(`name="${name}"`));
  }
});

test('the chart scripts are under 15 KB gzipped together; no third-party requests', () => {
  const names = ['chart', 'chart-page', 'json', 'sheets', 'words', 'grades'];
  const scripts = names.map((n) => readFileSync(out(`/${n}.js`)));
  assert.ok(gzipSync(Buffer.concat(scripts)).length < 15 * 1024);
  for (const p of paths) {
    const external = /<script[^>]+src="https?:|<link[^>]+rel="(?:stylesheet|preload|modulepreload)"[^>]+href="https?:/;
    assert.doesNotMatch(page(p), external, p);
  }
});

test('print controls: part select + go-to link on long lists only', () => {
  for (const l of LISTS) {
    const h = page(`/${l.slug}/`);
    /** @type {unknown[]} */
    const listed = parseJson(readFileSync(`data/lists/${l.id}.json`, 'utf8'));
    const count = listed.length;
    assert.equal(/<select name="part"/.test(h), count > 100, `${l.id}: part select`);
    assert.equal(/id="goto-part"/.test(h), count > 100, `${l.id}: go-to link`);
    const printButton = count > 100
      ? /id="print" class="button">Print part 1 \(\d+ sheets?\)</
      : /id="print" class="button">Print \/ Save as PDF</;
    assert.match(h, printButton, l.id);
    assert.equal((h.match(/class="theme-toggle"/g) ?? []).length, 2, `${l.id}: header and sticky-row theme switches`);
  }
  assert.match(page('/joyo-kanji-chart/'), /<label class="print-part">Print<select name="part"/);
});

test('internal links stay inside the tool path, or point to the hub (/, /privacy/, /contact/)', () => {
  const hub = new Set(['/', '/privacy/', '/contact/']);
  for (const p of paths) {
    for (const [, url] of page(p).matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const ok = url.startsWith(`${site.base}/`) || hub.has(url);
      assert.ok(ok, `${p}: link ${url} is outside ${site.base}/`);
    }
  }
});

test('header links to the hub and shows the tool name; footer links to hub privacy and contact', () => {
  const h = page('/jlpt-n5-kanji-chart/');
  assert.match(h, /<a class="brand" href="\/">Nicola's plain tools<\/a>/);
  assert.match(h, new RegExp(`<a class="tool" href="${site.base}/">Kanji Charts</a>`));
  assert.match(h, /<a href="\/privacy\/">Privacy<\/a> · <a href="\/contact\/">Contact<\/a>/);
});

test('the data fetch uses the tool path', () => {
  assert.match(page('/jlpt-n5-kanji-chart/'), new RegExp(`data-base="${site.base}"`));
});
