import { GRADES, JLPT_LEVELS, SECONDARY_GRADE, isElementaryGrade } from './assets/grades.js';
import { GRADE, JLPT, JOYO } from './assets/words.js';
// The lists published in v1. Adding a list = adding an entry here (plus an intro in data/intros.json).
// `filter` receives a normalized kanji record (see scripts/build-data.js).

/** @typedef {import('./types.js').KanjiList} KanjiList */
/** @typedef {import('./types.js').Kanji} Kanji */

/** @type {KanjiList[]} */
const jlpt = JLPT_LEVELS.map((n) => /** @type {KanjiList} */ ({
  id: `jlpt-n${n}`,
  slug: `jlpt-n${n}-kanji-chart`,
  h1: `JLPT N${n} Kanji Chart`,
  short: `N${n}`,
  group: JLPT,
  filter: (/** @type {Kanji} */ r) => r.jlpt === n,
}));

/** @type {KanjiList} */
const joyo = {
  id: 'joyo',
  slug: 'joyo-kanji-chart',
  h1: 'Jōyō Kanji Chart (2,136)',
  short: 'Jōyō',
  group: JOYO,
  // Grades 1-6 are the kyōiku kanji; grade 8 is the secondary-school remainder of the Jōyō list.
  filter: (r) => isElementaryGrade(r.g) || r.g === SECONDARY_GRADE,
};

/** @type {KanjiList[]} */
const grades = GRADES.map((n) => /** @type {KanjiList} */ ({
  id: `grade-${n}`,
  slug: `grade-${n}-kanji-chart`,
  h1: `Grade ${n} Kanji Chart`,
  short: `Grade ${n}`,
  group: GRADE,
  filter: (/** @type {Kanji} */ r) => r.g === n,
}));

/** @type {KanjiList[]} */
export const LISTS = [...jlpt, joyo, ...grades];

/**
 * @param {KanjiList} list
 * @returns {KanjiList[]}
 */
export function neighbours(list) {
  const same = LISTS.filter((l) => l.group === list.group);
  const i = same.indexOf(list);
  /** @type {KanjiList[]} */
  const out = [];
  if (same[i - 1]) {
    out.push(same[i - 1]);
  }
  if (same[i + 1]) {
    out.push(same[i + 1]);
  }
  if (list.group === JOYO) {
    out.push(...LISTS.filter((l) => l.id === 'jlpt-n5' || l.id === 'grade-1'));
  }
  return out;
}
