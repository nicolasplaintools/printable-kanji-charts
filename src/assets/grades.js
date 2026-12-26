// The school grades of the official table, as the data records carry them (`g`).
const FIRST_GRADE = 1;
const LAST_GRADE = 6; // grades 1-6 are the kyōiku kanji
export const SECONDARY_GRADE = 8; // the secondary-school remainder of the Jōyō list; KANJIDIC2's number for it

export const GRADES = Array.from({ length: LAST_GRADE - FIRST_GRADE + 1 }, (_, i) => FIRST_GRADE + i);

const EASIEST_JLPT = 5; // N5
const HARDEST_JLPT = 1; // N1
export const JLPT_LEVELS = Array.from({ length: EASIEST_JLPT - HARDEST_JLPT + 1 }, (_, i) => EASIEST_JLPT - i);

/** @param {number | null} g */
export const isElementaryGrade = (g) => g !== null && g >= FIRST_GRADE && g <= LAST_GRADE;
