/**
 * @typedef {object} Kanji A normalized kanji record (see scripts/build-data.js).
 * @property {string} k character
 * @property {string[]} on on'yomi readings, katakana
 * @property {string[]} kun kun'yomi readings, hiragana
 * @property {string[]} m English meanings (first 3 kept)
 * @property {number | null} s stroke count
 * @property {number | null} g school grade per the official table (1-6), 8 = secondary-school Jōyō, null if none
 * @property {number | null} f frequency rank
 * @property {number | null} jlpt JLPT level 5-1
 */

/**
 * @typedef {object} RawKanji A raw kanji-data entry (data/raw/kanji.json), every field optional.
 * @property {string[]} [readings_on]
 * @property {string[]} [readings_kun]
 * @property {string[]} [meanings]
 * @property {number} [strokes]
 * @property {number | null} [grade]
 * @property {number | null} [freq]
 * @property {number | null} [jlpt_new]
 */

/**
 * @typedef {object} Options Chart options; the URL query string maps 1:1 onto these.
 * @property {'grid' | 'table'} layout
 * @property {string[]} fields any of 'r' (readings), 'm' (meaning), 's' (strokes), 't' (grade/JLPT tag)
 * @property {'a4' | 'letter'} paper
 * @property {'all' | number | null} part part of a long list to print (100 kanji each); null = default
 */

/**
 * @typedef {object} KanjiList A list definition (see src/lists.js).
 * @property {string} id
 * @property {string} slug
 * @property {string} h1
 * @property {string} short
 * @property {'jlpt' | 'joyo' | 'grade'} group
 * @property {(r: Kanji) => boolean} filter
 */

export {};
