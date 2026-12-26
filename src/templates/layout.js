import { site, u } from '../../site.config.js';

import { esc } from '../assets/chart.js';
import { LISTS } from '../lists.js';
import { GRADE } from '../assets/words.js';

const NAV = LISTS.filter((l) => l.group !== GRADE);

/**
 * ` name="value"`, or nothing without a value.
 * @param {string} name
 * @param {string} [value]
 */
const attr = (name, value) => (value ? ` ${name}="${value}"` : '');

/**
 * A link of the main navigation; the page it points at is marked as current.
 * @param {string} href
 * @param {string} label
 * @param {boolean} current
 */
const navLink = (href, label, current) => `<a href="${href}"${current ? ' aria-current="page"' : ''}>${label}</a>`;

export { esc };

export const CREDIT = 'Kanji data from KANJIDIC2 by the Electronic Dictionary Research and Development Group, '
  + 'used under CC BY-SA. JLPT levels are unofficial estimates.';
const LICENCE_URL = 'https://www.edrdg.org/edrdg/licence.html';

// Sets the theme before first paint (no flash): the saved choice wins, else the system setting.
const THEME_SCRIPT = `try{var t=localStorage.getItem('npt-theme')}catch(e){}document.documentElement.dataset.theme=t==='kon'||t==='seiji'?t:matchMedia('(prefers-color-scheme: dark)').matches?'kon':'seiji'`;

/**
 * The theme switch; its accessible label (kept current by theme.js) names the theme it switches to.
 * @param {string} [id]
 */
export const themeButton = (id) => `<button type="button"${attr('id', id)} class="theme-toggle" aria-label="Switch to dark theme" title="Switch to dark theme"><svg class="to-dark" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg><svg class="to-light" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2 M12 20v2 M2 12h2 M20 12h2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4"/></svg></button>`;

/**
 * @typedef {object} Page
 * @property {string} path URL path, e.g. "/about/"
 * @property {string} title
 * @property {string} description
 * @property {string} body
 * @property {string} [scripts]
 * @property {object | null} [jsonLd]
 * @property {boolean} [noindex]
 * @property {string} [bodyClass]
 */

/**
 * Wraps page content in the shared document shell.
 * @param {Page} page
 */
export function layout({
  path, title, description, body, scripts = '', jsonLd = null, noindex = false, bodyClass = '',
}) {
  const url = site.url + path;
  const links = NAV.map((l) => navLink(u('/' + l.slug + '/'), esc(l.short), path === '/' + l.slug + '/')).join(' ');
  const about = navLink(u('/about/'), 'About', path === '/about/');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="google-site-verification" content="L_8YsHif8akV420pL1hFJy8zwoRvucfo_T4Wf4R8FFM" />
<link rel="canonical" href="${url}">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="${u('/favicon.svg')}" type="image/svg+xml">
<script>${THEME_SCRIPT}</script>
<link rel="stylesheet" href="${u('/styles.css')}">
<script type="module" src="${u('/theme.js')}"></script>
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>\n` : ''}${scripts}</head>
<body${attr('class', bodyClass)}>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap">
    <div class="crumbs"><a class="brand" href="/">${esc(site.hubName)}</a><span aria-hidden="true">›</span><a class="tool" href="${u('/')}">Kanji Charts</a></div>
    <nav aria-label="Main">${links} <a href="${u('/#grades')}">Grades</a> ${about}
      ${themeButton('theme-toggle')}</nav>
  </div>
</header>
${body}
<footer class="site-footer">
  <div class="wrap">
    <p>${esc(CREDIT)} <a href="${LICENCE_URL}">EDRDG licence</a> · <a href="${u('/about/')}">About &amp; data sources</a> · <a href="/privacy/">Privacy</a> · <a href="/contact/">Contact</a></p>
  </div>
</footer>
</body>
</html>
`;
}
