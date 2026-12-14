#!/usr/bin/env node
/**
 * Builds the installable extension zip from the files tracked in git: only what the browser
 * loads (manifest, scripts, styles, pages, icons, the two theme texts) plus the licence and the
 * privacy notice. Tests, tools and project notes stay out. Output: dist/ais-plus-<version>.zip
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const INCLUDE = ['manifest.json', 'LICENSE', 'PRIVACY.md', 'src/', 'build/', 'options/', 'popup/', 'icons/', 'docs/'];

execFileSync(process.execPath, ['tools/build-css.mjs', '--check'], { cwd: root, stdio: 'inherit' });
const files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n')
  .filter((f) => f && INCLUDE.some((p) => f === p || f.startsWith(p)) && fs.existsSync(path.join(root, f)));
const out = path.join(root, 'dist', `ais-plus-${version}.zip`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.rmSync(out, { force: true });
execFileSync('zip', ['-q', '-X', out, ...files], { cwd: root, stdio: 'inherit' });
console.log(`Wrote ${path.relative(root, out)} (${files.length} files).`);
