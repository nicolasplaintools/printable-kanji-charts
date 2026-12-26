import { SHORT_SHA, u } from '../../site.config.js';
import { layout } from './layout.js';

/** @param {{ commit: string, gakunenRevision: string }} meta */
export function aboutPage(meta) {
  const body = `<main id="main" class="wrap prose">
  <h1>About and data sources</h1>
  <p>Printable Kanji Charts makes it easy to print the kanji lists learners actually study. It is a static website: charts are built in your browser and printed with the browser's own print dialog.</p>

  <h2>Sources and licences</h2>
  <ul>
    <li><a href="https://www.edrdg.org/wiki/index.php/KANJIDIC_Project">KANJIDIC2</a> by the Electronic Dictionary Research and Development Group (EDRDG): characters, readings, meanings, stroke counts, school grades and frequency ranks. Licensed under <a href="https://www.edrdg.org/edrdg/licence.html">CC BY-SA</a>.</li>
    <li><a href="https://github.com/davidluzgouveia/kanji-data">kanji-data</a> by David Gouveia (commit <code>${meta.commit.slice(0, SHORT_SHA)}</code>): KANJIDIC2 fields merged with JLPT levels in one file. Repository under the MIT licence; the underlying data keeps its own licences.</li>
    <li>JLPT lists compiled by Jonathan Waller, distributed through kanji-data.</li>
    <li>School grades and their order come from the Ministry of Education's 学年別漢字配当表 (grade table of 1,026 kanji), transcribed on <a href="https://ja.wikipedia.org/wiki/%E5%AD%A6%E5%B9%B4%E5%88%A5%E6%BC%A2%E5%AD%97%E9%85%8D%E5%BD%93%E8%A1%A8">Japanese Wikipedia</a> (revision ${meta.gakunenRevision}, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>). Every chart lists kanji in the order Japanese children learn them: by grade, in table order within each grade, then the remaining kanji by frequency.</li>
  </ul>
  <p>The JLPT has not published official kanji lists since the test was revised in 2010, so JLPT levels on this site are unofficial estimates.</p>

  <h2>Reusing the data</h2>
  <p>The charts and the list files derived from the KANJIDIC2 data are shared under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA</a>. Download them from the <a href="${u('/data/')}">data page</a>.</p>

  <h2>Contact</h2>
  <p>See the <a href="/contact/">contact page</a>. This tool is part of <a href="/">Nicola's plain tools</a>.</p>
</main>`;
  return layout({
    path: '/about/',
    title: 'About and Data Sources – Printable Kanji Charts',
    description: 'Where the kanji data on Printable Kanji Charts comes from, how it is licensed, and how to reuse it.',
    body,
  });
}

/** @param {string[]} files */
export function dataPage(files) {
  const body = `<main id="main" class="wrap prose">
  <h1>Kanji list data</h1>
  <p>The list files behind the charts, published under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA</a>. Derived from KANJIDIC2 by the Electronic Dictionary Research and Development Group (<a href="https://www.edrdg.org/edrdg/licence.html">licence</a>). Fields: <code>k</code> character, <code>on</code>/<code>kun</code> readings, <code>m</code> meanings, <code>s</code> strokes, <code>g</code> school grade, <code>f</code> frequency rank, <code>jlpt</code> level.</p>
  <ul>${files.map((f) => `<li><a href="${u('/data/' + f)}">${f}</a></li>`).join('')}</ul>
</main>`;
  return layout({
    path: '/data/',
    title: 'Kanji List Data (CC BY-SA) – Printable Kanji Charts',
    description: 'Download the JSON kanji lists used by Printable Kanji Charts, shared under CC BY-SA.',
    body,
  });
}
