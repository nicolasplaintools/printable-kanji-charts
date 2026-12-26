export const SHORT_SHA = 7; // characters of a commit id shown on the page and in logs

// Deployment settings. The tool lives under a path of the main site (nicolasplaintools.com/kanji-charts/);
// override with environment variables at build time, e.g. SITE_ORIGIN=https://example.pages.dev BASE_PATH=
const origin = (process.env.SITE_ORIGIN ?? 'https://nicolasplaintools.com').replace(/\/$/, '');
const rawBase = process.env.BASE_PATH ?? '/kanji-charts';
/** '' (served at the root) or '/path' without a trailing slash. */
const base = rawBase === '' || rawBase === '/' ? '' : `/${rawBase.split('/').filter(Boolean).join('/')}`;

export const site = {
  name: 'Printable Kanji Charts',
  hubName: "Nicola's plain tools",
  origin,
  base,
  /** Absolute URL of this tool's home page, without a trailing slash. */
  url: origin + base,
};

/**
 * Site-relative URL of a path inside this tool, e.g. u('/about/') -> '/kanji-charts/about/'.
 * @param {string} path
 */
export const u = (path) => base + path;
