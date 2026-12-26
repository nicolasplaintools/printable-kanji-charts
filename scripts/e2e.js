// Browser check of the chart page (src/assets/chart-page.js): npm run build && npm run e2e
// Serves dist/ with scripts/serve.js and drives Chrome (set CHROME_PATH if it is not /usr/bin/google-chrome).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';
import { site } from '../site.config.js';

const E2E_PORT = '8099';
const SLUG = 'joyo-kanji-chart';
const STORE_KEY = 'pkc-options';

/**
 * Starts the preview server and resolves once it listens.
 * @returns {Promise<import('node:child_process').ChildProcess>}
 */
function startServer() {
  const env = { ...process.env, PORT: E2E_PORT };
  const child = spawn(process.execPath, ['scripts/serve.js'], { env, stdio: ['ignore', 'pipe', 'inherit'] });
  return new Promise((resolve, reject) => {
    child.on('error', reject);
    child.stdout.once('data', () => resolve(child));
  });
}

/** @type {Record<string, (page: import('playwright-core').Page, url: string) => Promise<void>>} */
const cases = {
  async 'options in the URL show in the form and the chart'(page, url) {
    await page.goto(`${url}?layout=table&fields=r,m&part=2`);
    await page.waitForSelector('#chart table');
    assert.equal(await page.inputValue('select[name=layout]'), 'table');
    assert.equal(await page.inputValue('#part'), '2');
    assert.equal(await page.isChecked('input[value=r]'), true);
    assert.equal(await page.isChecked('input[value=s]'), false);
    assert.match(await page.textContent('#print') ?? '', /Print part 2/);
  },
  async 'changing an option updates the URL, the chart and the stored options'(page, url) {
    await page.goto(url);
    await page.waitForSelector('#chart');
    await page.selectOption('select[name=layout]', 'table');
    await page.waitForSelector('#chart table');
    assert.match(page.url(), /layout=table/);
    const stored = await page.evaluate((k) => localStorage.getItem(k), STORE_KEY);
    assert.match(stored ?? '', /layout=table/);
    assert.doesNotMatch(stored ?? '', /part=/);
  },
  async 'the part select moves the print choice and the Go to link'(page, url) {
    await page.goto(url);
    await page.waitForSelector('#part');
    await page.selectOption('#part', '3');
    assert.match(await page.textContent('#print') ?? '', /Print part 3/);
    assert.equal(await page.getAttribute('#goto-part', 'href'), '#part-3');
  },
};

const server = await startServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
});
const only = process.argv[2] ?? '';
let failed = 0;
try {
  for (const [name, run] of Object.entries(cases)) {
    if (!name.includes(only)) {
      continue;
    }
    const page = await browser.newPage();
    /** @type {string[]} */
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    try {
      await run(page, `http://localhost:${E2E_PORT}${site.base}/${SLUG}/`);
      assert.deepEqual(errors, [], 'page errors');
      console.log(`ok   ${name}`);
    }
    catch (e) {
      failed += 1;
      console.log(`FAIL ${name}\n     ${e instanceof Error ? e.message : String(e)}`);
    }
    await page.close();
  }
}
finally {
  await browser.close();
  server.kill();
}
process.exitCode = failed ? 1 : 0;
