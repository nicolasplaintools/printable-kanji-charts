// Layers of the project; run with `npm run deps`.
//   src/assets     pure code shared by the build and the browser: imports only itself
//   src/lists.js   the lists: imports src/assets
//   src/templates  build the pages: import src/assets, src/lists and site.config.js
//   scripts        build and tools: may import anything in src
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    { name: 'no-circular', severity: 'error', comment: 'Modules must not import each other in a ring.',
      from: {}, to: { circular: true } },
    { name: 'assets-self-contained', severity: 'error',
      comment: 'src/assets is loaded by the browser: it imports only itself (and node_modules never).',
      from: { path: '^src/assets/' }, to: { pathNot: '^src/assets/' } },
    { name: 'lists-only-assets', severity: 'error', comment: 'src/lists.js imports only src/assets.',
      from: { path: '^src/lists\\.js$' }, to: { pathNot: '^src/assets/' } },
    { name: 'templates-layer', severity: 'error',
      comment: 'Templates import src/assets, src/lists, site.config.js and each other.',
      from: { path: '^src/templates/' },
      to: { pathNot: '^(src/(assets|templates)/|src/lists\\.js$|site\\.config\\.js$)' } },
    { name: 'src-not-scripts-tests', severity: 'error', comment: 'Shipped code never depends on tests or scripts.',
      from: { path: '^src/' }, to: { path: '^(tests|scripts)/' } },
    { name: 'chart-page-is-browser-only', severity: 'error',
      comment: 'chart-page.js is the browser page: no module imports it.',
      from: {}, to: { path: '^src/assets/chart-page\\.js$' } },
  ],
  options: {
    tsConfig: { fileName: 'tsconfig.json' },
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '\\.d\\.ts$' },
  },
};
