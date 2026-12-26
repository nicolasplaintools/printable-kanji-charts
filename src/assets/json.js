/**
 * Parses JSON text into the shape the caller states (the data files are written by our own build, so the shape is
 * known; JSON.parse itself returns `any`).
 * @template T
 * @param {string} text
 * @returns {T}
 */
export function parseJson(text) {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-return -- the caller states the shape
  return JSON.parse(text);
}
