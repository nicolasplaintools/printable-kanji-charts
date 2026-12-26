// Minimal static server for previewing dist/ locally: npm run serve
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { site } from '../site.config.js';

/** @type {Record<string, string>} */
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
};
const root = 'dist';
const DEFAULT_PORT = 8080;
const OK = 200;
const REDIRECT = 302;
const NOT_FOUND = 404;
const SERVER_ERROR = 500;
const port = Number(process.env.PORT ?? DEFAULT_PORT);

/**
 * Sends the file for a request path, or 404.
 * @param {string} urlPath
 * @param {import('node:http').ServerResponse} res
 */
async function send(urlPath, res) {
  let file = join(root, urlPath);
  try {
    if ((await stat(file)).isDirectory()) {
      file = join(file, 'index.html');
    }
    const type = types[extname(file)] ?? 'application/octet-stream';
    res.writeHead(OK, { 'content-type': `${type}; charset=utf-8` });
    res.end(await readFile(file));
  }
  catch {
    res.writeHead(NOT_FOUND).end('Not found');
  }
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 */
async function handle(req, res) {
  const target = decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/');
  const path = normalize(target).replace(/^(\.\.[/\\])+/, '');
  if (path === '/' && site.base) {
    res.writeHead(REDIRECT, { location: `${site.base}/` }).end();
    return;
  }
  await send(path, res);
}

createServer((req, res) => {
  handle(req, res).catch(() => res.writeHead(SERVER_ERROR).end('Error'));
}).listen(port, () => console.log(`http://localhost:${port}/`));
