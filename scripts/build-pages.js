// Generates dist/ from data/lists/*.json, data/intros.json and src/.
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { site } from '../site.config.js';
import { parseJson } from '../src/assets/json.js';
import { LISTS } from '../src/lists.js';
import { aboutPage, dataPage } from '../src/templates/about.js';
import { homePage } from '../src/templates/home.js';
import { listPage } from '../src/templates/list.js';

/**
 * @param {string} path
 * @param {string} content
 */
const write = async (path, content) => {
  const file = `dist${site.base}${path}`;
  await mkdir(file.slice(0, file.lastIndexOf('/')), { recursive: true });
  await writeFile(file, content);
};

await rm('dist', { recursive: true, force: true });
await mkdir(`dist${site.base}`, { recursive: true });
await cp('src/assets', `dist${site.base}`, { recursive: true });
await cp('data/lists', `dist${site.base}/data`, { recursive: true });

/** @type {Record<string, string>} */
const intros = parseJson(await readFile('data/intros.json', 'utf8'));
/** @type {Record<string, import('../src/types.js').Kanji[]>} */
const records = {};
for (const l of LISTS) {
  records[l.id] = parseJson(await readFile(`data/lists/${l.id}.json`, 'utf8'));
}
const counts = Object.fromEntries(Object.entries(records).map(([id, r]) => [id, r.length]));

const paths = ['/'];
await write('/index.html', homePage(counts, records['jlpt-n5']));

for (const l of LISTS) {
  if (!intros[l.id]) {
    throw new Error(`Missing intro for ${l.id} in data/intros.json`);
  }
  await write(`/${l.slug}/index.html`, listPage(l, records[l.id], intros[l.id]));
  paths.push(`/${l.slug}/`);
}

const sources = await readFile('data/raw/SOURCES.md', 'utf8');
const commit = /commit ([0-9a-f]{40})/.exec(sources)?.[1];
if (!commit) {
  throw new Error('No pinned commit found in data/raw/SOURCES.md');
}
const gakunenRevision = /revision (\d+)/.exec(sources)?.[1];
if (!gakunenRevision) {
  throw new Error('No grade table revision found in data/raw/SOURCES.md');
}
await write('/about/index.html', aboutPage({ commit, gakunenRevision }));
await write('/data/index.html', dataPage((await readdir('data/lists')).sort((a, b) => a.localeCompare(b))));
paths.push('/about/', '/data/');

await write('/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${site.url}${p}</loc></url>`).join('\n')}
</urlset>
`);
// robots.txt, privacy and contact pages live on the main site (the hub), which lists this sitemap.

console.log(`Built ${paths.length} pages into dist${site.base}/ (${site.url})`);
