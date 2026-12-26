import { DEFAULTS, renderChart } from '../assets/chart.js';
import { LISTS } from '../lists.js';
import { u } from '../../site.config.js';
import { esc, layout } from './layout.js';
import { GRADE, JLPT, JOYO } from '../assets/words.js';

const GROUPS = [
  [JLPT, 'JLPT kanji charts', 'Kanji grouped by Japanese-Language Proficiency Test level, N5 (easiest) to N1.'],
  [JOYO, 'Jōyō kanji chart', 'The 2,136 kanji in the official list of everyday-use kanji.'],
  [GRADE, 'School grade kanji charts', 'The 1,026 kanji taught in Japanese elementary school, grade by grade.'],
];

/**
 * @param {Record<string, number>} counts kanji per list id
 * @param {import('../types.js').Kanji[]} n5Records
 */
export function homePage(counts, n5Records) {
  const sections = GROUPS.map(([group, title, blurb]) => `<section id="${group === GRADE ? 'grades' : group}">
    <h2>${title}</h2>
    <p>${blurb}</p>
    <ul class="cards">${LISTS.filter((l) => l.group === group)
      .map((l) => `<li><a href="${u('/' + l.slug + '/')}"><strong>${esc(l.h1)}</strong><span>${counts[l.id].toLocaleString('en-US')} kanji</span></a></li>`)
      .join('')}</ul>
  </section>`).join('\n  ');

  const body = `<main id="main" class="wrap">
  <h1>Printable Kanji Charts</h1>
  <p class="intro">Free kanji charts you can customize and print. Choose a list, pick the layout and the details you want to see, then print the page or save it as a PDF. Everything happens in your browser; nothing is uploaded.</p>
  ${GROUPS.length ? sections : ''}
  <section>
    <h2>Preview: JLPT N5 kanji chart</h2>
    <p><a href="${u('/jlpt-n5-kanji-chart/')}">Open the full N5 chart with all options</a>.</p>
    <div class="preview">${renderChart(n5Records, { ...DEFAULTS, fields: ['r'] })}</div>
  </section>
</main>`;

  return layout({
    path: '/',
    title: 'Printable Kanji Charts – Free Kanji Chart PDFs',
    description: 'Free printable kanji charts for JLPT N5 to N1, the 2,136 Jōyō kanji and school grades 1 to 6. '
      + 'Customize the layout, then print or save as PDF.',
    body,
  });
}
