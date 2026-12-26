// Downloads the pinned source files into data/raw/. Only needed to refresh the data;
// the files are committed so `npm run build` works offline.
import { mkdir, writeFile } from 'node:fs/promises';
import { SHORT_SHA } from '../site.config.js';

const BYTES_PER_KB = 1024;

const KANJI_DATA_COMMIT = '00fd7079c3890f430759536f91aa5e854ec0ca4f';
const url = `https://raw.githubusercontent.com/davidluzgouveia/kanji-data/${KANJI_DATA_COMMIT}/kanji.json`;

// 学年別漢字配当表 (MEXT grade table, 1,026 kanji, in official within-grade order), via Japanese Wikipedia.
// KANJIDIC2 does not store this order. Pinned to a revision so builds are reproducible.
const GAKUNEN_REVISION = 110351977; // 2026-07-20
const gakunenUrl = `https://ja.wikipedia.org/w/index.php?title=%E5%AD%A6%E5%B9%B4%E5%88%A5%E6%BC%A2%E5%AD%97%E9%85%8D%E5%BD%93%E8%A1%A8&oldid=${GAKUNEN_REVISION}&action=raw`;

const res = await fetch(url);
if (!res.ok) {
  throw new Error(`Download failed: ${res.status} ${url}`);
}
const text = await res.text();
JSON.parse(text); // fail early on a bad download

const gakunenRes = await fetch(gakunenUrl, { headers: { 'user-agent': 'printable-kanji-charts-build/1.0' } });
if (!gakunenRes.ok) {
  throw new Error(`Download failed: ${gakunenRes.status} ${gakunenUrl}`);
}
const gakunen = await gakunenRes.text();

await mkdir('data/raw', { recursive: true });
await writeFile('data/raw/kanji.json', text);
await writeFile('data/raw/gakunen-haitou.wikitext', gakunen);
await writeFile(
  'data/raw/SOURCES.md',
  `# Raw data sources

| File | Source | Version | License |
| --- | --- | --- | --- |
| kanji.json | https://github.com/davidluzgouveia/kanji-data | commit ${KANJI_DATA_COMMIT} | Repo MIT; KANJIDIC2 data CC BY-SA (EDRDG); JLPT lists by Jonathan Waller (verify before launch) |
| gakunen-haitou.wikitext | https://ja.wikipedia.org/wiki/学年別漢字配当表 (MEXT 学年別漢字配当表, 2017 curriculum, in official order) | revision ${GAKUNEN_REVISION} | CC BY-SA 4.0 (Wikipedia contributors) |

Refresh with \`npm run fetch-data\`, then \`npm run build-data\`.
`,
);
const kb = (text.length / BYTES_PER_KB).toFixed(0);
console.log(`Saved data/raw/kanji.json (${kb} KB) @ ${KANJI_DATA_COMMIT.slice(0, SHORT_SHA)}`);
