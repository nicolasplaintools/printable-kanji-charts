// Normalizes data/raw/kanji.json into one small JSON file per list: data/lists/<list-id>.json
//
// Order (every list): the order Japanese elementary school children learn them, i.e. by school
// grade 1-6 and, within a grade, in the order of the 学年別漢字配当表 (data/raw/gakunen-haitou.wikitext).
// Kanji taught after grade 6 come last, by frequency.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { SECONDARY_GRADE } from '../src/assets/grades.js';
import { parseJson } from '../src/assets/json.js';
import { LISTS } from '../src/lists.js';

/** @typedef {import('../src/types.js').Kanji} Kanji */
/** @typedef {import('../src/types.js').RawKanji} RawKanji */

const ID_WIDTH = 9; // columns of the list id in the build log
const COUNT_WIDTH = 5;
const UNRANKED = 1e9; // frequency rank of a kanji without one: after all ranked kanji
const KATAKANA_OFFSET = 0x60; // code points between a hiragana and its katakana
const MEANINGS_KEPT = 3; // English meanings per kanji
const GRADE_COUNTS = { 1: 80, 2: 160, 3: 200, 4: 202, 5: 193, 6: 191 }; // 1,026 in total

/**
 * Parses the grade table: grade -> kanji in official order.
 * @param {string} wikitext
 * @returns {Map<string, { g: number, i: number }>} kanji -> grade and position in the table
 */
export function parseGradeTable(wikitext) {
  /** @type {Map<string, { g: number, i: number }>} */
  const table = new Map();
  for (const [grade, expected] of Object.entries(GRADE_COUNTS)) {
    const section = wikitext.split(new RegExp(`^== 第${grade}学年`, 'm'))[1]?.split(/^== /m)[0] ?? '';
    const chars = [...section.matchAll(/\[\[wikt:([^|\]]+)\|/gu)].map((m) => m[1]);
    if (chars.length !== expected) {
      throw new Error(`Grade ${grade}: expected ${expected} kanji, found ${chars.length}`);
    }
    chars.forEach((k, i) => table.set(k, { g: Number(grade), i }));
  }
  return table;
}

/** @param {string} s */
const toKatakana = (s) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + KATAKANA_OFFSET));
// kanji-data title-cases meanings ("Counter For Years"); lowercase them, keeping proper nouns.
const PROPER = new Set([
  'japan', 'japanese', 'china', 'chinese', 'korea', 'korean', 'buddha', 'buddhist', 'buddhism', 'europe', 'european',
  'america', 'american', 'england', 'english', 'france', 'french', 'germany', 'german', 'russia', 'russian', 'india',
  'asia', 'africa', 'mt', 'sanskrit', 'hindu', 'christ', 'christian', 'israel', 'rome', 'roman', 'tokyo', 'kyoto',
  'osaka',
]);
/** @param {string} m */
const tidyMeaning = (m) => m.replace(/[A-Za-z]+/g, (w) => (PROPER.has(w.toLowerCase()) ? w : w.toLowerCase()));

/** @param {string} m */
const isRadicalNote = (m) => /radical.*\(no\./i.test(m);

/**
 * @param {string} k
 * @param {RawKanji} e raw kanji-data entry
 * @returns {Kanji}
 */
export function normalize(k, e) {
  return {
    k,
    on: (e.readings_on ?? []).map(toKatakana),
    kun: e.readings_kun ?? [],
    m: (e.meanings ?? []).filter((m) => !isRadicalNote(m)).slice(0, MEANINGS_KEPT).map(tidyMeaning),
    s: e.strokes ?? null,
    g: e.grade ?? null,
    f: e.freq ?? null,
    jlpt: e.jlpt_new ?? null,
  };
}

/**
 * Builds the comparator for the school order. Grades 1-6 follow the official table; the rest
 * (secondary-school Jōyō, then non-Jōyō) follow by frequency, unranked last, then code point.
 * @param {Map<string, { g: number, i: number }>} table
 * @returns {(a: Kanji, b: Kanji) => number}
 */
export function schoolOrder(table) {
  /** @param {Kanji} r */
  const tier = (r) => (table.has(r.k) ? 0 : r.g === SECONDARY_GRADE ? 1 : 2);
  /** @type {((a: Kanji, b: Kanji) => number)[]} */
  const steps = [
    (a, b) => tier(a) - tier(b),
    (a, b) => (table.get(a.k)?.g ?? 0) - (table.get(b.k)?.g ?? 0),
    (a, b) => (table.get(a.k)?.i ?? 0) - (table.get(b.k)?.i ?? 0),
    (a, b) => (a.f ?? UNRANKED) - (b.f ?? UNRANKED),
    (a, b) => (a.k.codePointAt(0) ?? 0) - (b.k.codePointAt(0) ?? 0),
  ];
  return (a, b) => {
    for (const step of steps) {
      const d = step(a, b);
      if (d !== 0) {
        return d;
      }
    }
    return 0;
  };
}

/**
 * @param {Record<string, RawKanji>} raw
 * @param {Map<string, { g: number, i: number }>} table
 * @returns {Record<string, Kanji[]>}
 */
export function buildLists(raw, table) {
  // The official table is authoritative for grades: it moved 20 prefecture-name kanji into
  // grades 4-6 in 2020, which KANJIDIC2 still lists as secondary-school (8).
  const all = Object.entries(raw).map(([k, e]) => ({
    ...normalize(k, e),
    ...(table.has(k) ? { g: table.get(k)?.g ?? null } : {}),
  }));
  /** @type {Record<string, Kanji[]>} */
  const out = {};
  for (const list of LISTS) {
    out[list.id] = all.filter(list.filter).sort(schoolOrder(table));
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  /** @type {Record<string, RawKanji>} */
  const raw = parseJson(await readFile('data/raw/kanji.json', 'utf8'));
  const gradeTable = parseGradeTable(await readFile('data/raw/gakunen-haitou.wikitext', 'utf8'));
  const lists = buildLists(raw, gradeTable);
  await mkdir('data/lists', { recursive: true });
  for (const [id, records] of Object.entries(lists)) {
    const incomplete = records.filter((r) => !r.m.length || (!r.on.length && !r.kun.length)).length;
    await writeFile(`data/lists/${id}.json`, JSON.stringify(records));
    const count = String(records.length).padStart(COUNT_WIDTH);
    console.log(`${id.padEnd(ID_WIDTH)} ${count} kanji, ${incomplete} with missing meanings/readings`);
  }
}
