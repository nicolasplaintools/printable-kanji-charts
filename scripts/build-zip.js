// Zips dist/ into dist.zip (files at the archive root) for a direct upload to Cloudflare Pages.
import { execFileSync } from 'node:child_process';
import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const out = resolve('dist.zip');
await rm(out, { force: true });
// the `zip` command from PATH is intended (README: needs the `zip` command)
// eslint-disable-next-line sonarjs/no-os-command-from-path
execFileSync('zip', ['-qr', '-X', out, '.'], { cwd: 'dist' });

console.log('Zipped dist/ into dist.zip');
