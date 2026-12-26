import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { test } from 'node:test';
import { parseJson } from '../src/assets/json.js';
import { LISTS } from '../src/lists.js';

/** @typedef {import('../src/types.js').Kanji} Kanji */

/**
 * @param {string} id
 * @returns {Kanji[]}
 */
const load = (id) => parseJson(readFileSync(`data/lists/${id}.json`, 'utf8'));

test('Jōyō list has 2,136 entries', () => {
  assert.equal(load('joyo').length, 2136);
});

test('grade lists 1-6 follow the official table and sum to 1,026', () => {
  const sizes = [1, 2, 3, 4, 5, 6].map((g) => load(`grade-${g}`).length);
  assert.deepEqual(sizes, [80, 160, 200, 202, 193, 191]);
  assert.equal(sizes.reduce((a, b) => a + b, 0), 1026);
});

test('every record has k and s, and no list has duplicates', () => {
  for (const { id } of LISTS) {
    const list = load(id);
    assert.ok(list.length > 0, `${id} is empty`);
    for (const r of list) {
      assert.ok(r.k, `${id}: record without k`);
      assert.ok(Number.isInteger(r.s), `${id}: ${r.k} has no stroke count`);
    }
    assert.equal(new Set(list.map((r) => r.k)).size, list.length, `${id} has duplicates`);
  }
});

test('lists are in school order: grade table order for grades 1-6, then the rest by frequency', () => {
  assert.equal(load('grade-1').slice(0, 12).map((r) => r.k).join(''), '一右雨円王音下火花貝学気');
  const joyo = load('joyo');
  assert.deepEqual(joyo.slice(0, 80), load('grade-1'));
  const grades = joyo.map((r) => r.g ?? 99);
  assert.deepEqual(grades, [...grades].sort((a, b) => a - b), 'grades must not decrease');
  assert.equal(grades.indexOf(8), 1026, 'secondary-school kanji start right after grade 6');
  const rest = joyo.slice(1026).map((r) => r.f ?? 1e9);
  assert.deepEqual(rest, [...rest].sort((a, b) => a - b), 'post-grade-6 kanji sorted by frequency');
  // JLPT lists use the same order; non-Jōyō kanji come last.
  const n1 = load('jlpt-n1').map((r) => r.g ?? 99);
  assert.deepEqual(n1.filter((g) => g <= 6), n1.filter((g) => g <= 6).sort((a, b) => a - b));
  assert.ok(n1.indexOf(9) === -1 || n1.indexOf(9) > n1.lastIndexOf(8));
});

test('the 20 prefecture kanji moved into grades 4-6 in 2020 are graded per the official table', () => {
  const grade4 = load('grade-4').map((r) => r.k);
  for (const k of '茨媛岡潟岐熊香佐埼崎滋鹿縄井沖栃奈梨阪阜富') {
    if (!grade4.includes(k)) {
      assert.fail(`${k} not in grade 4`);
    }
  }
});

test('records use the documented shape; on readings are katakana', () => {
  const sun = load('grade-1').find((r) => r.k === '日');
  assert.ok(sun, 'grade 1 has 日');
  assert.deepEqual(sun.on.slice(0, 2), ['ニチ', 'ジツ']);
  assert.ok(sun.m.length <= 3);
  assert.equal(sun.jlpt, 5);
});

test('Jōyō JSON stays under 150 KB gzipped', () => {
  const kb = gzipSync(readFileSync('data/lists/joyo.json')).length / 1024;
  assert.ok(kb < 150, `${kb.toFixed(1)} KB`);
});
