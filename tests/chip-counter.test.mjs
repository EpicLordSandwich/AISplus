// Counters in the breadcrumb chips follow the theme's accent unless a badge colour was chosen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const SRC = new URL('..', import.meta.url).pathname;
const ctx = { console }; ctx.self = ctx; vm.createContext(ctx);
for (const f of ['src/core/ap.js', 'src/core/themes.js', 'src/core/components.js', 'src/core/settings.js']) vm.runInContext(fs.readFileSync(`${SRC}/${f}`, 'utf8'), ctx, { filename: f });
const AP = ctx.AP;
const vars = (ui) => AP.compute(AP.normalize({ theme: 'classic', mode: 'light', ui })).vars;

test('default counters use the accent, not the warning colour', () => {
  const v = vars({});
  assert.ok(v['--chip-count-bg']);
  assert.equal(v['--chip-count-bg'], v['--accent']);
});
test('a chosen badge colour wins', () => {
  const v = vars({ badgeColor: 'crit' });
  assert.equal(v['--chip-count-bg'], undefined);
  assert.ok(v['--badge-bg']);
});
