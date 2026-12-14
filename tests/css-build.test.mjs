import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('compiled extension CSS is reproducible from checked-in style sources', () => {
  const result = spawnSync(process.execPath, ['tools/build-css.mjs', '--check'], { encoding: 'utf8' });
  assert.equal(result.status, 0, (result.stdout || '') + (result.stderr || ''));
  const css = read('build/ais-plus.css');
  assert.doesNotMatch(css, /(^|\s)\$(?=\s|\[)/m, 'no unexpanded component scope macro should ship');
});
