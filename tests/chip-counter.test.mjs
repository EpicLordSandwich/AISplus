// Counters (breadcrumb chips, panels, bell, AIS menu) follow the theme's accent unless a badge colour was chosen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const SRC = new URL('..', import.meta.url).pathname;
const ctx = { console }; ctx.self = ctx; vm.createContext(ctx);
for (const f of ['src/core/ap.js', 'src/core/themes.js', 'src/core/components.js', 'src/core/settings.js']) vm.runInContext(fs.readFileSync(`${SRC}/${f}`, 'utf8'), ctx, { filename: f });
const AP = ctx.AP;
const vars = (ui) => AP.compute(AP.normalize({ theme: 'classic', mode: 'light', ui })).vars;

test('counters use the theme accent by default, not the warning colour', () => {
  const v = vars({});
  assert.equal(v['--badge'], v['--accent']);
});
test('a chosen counter colour wins', () => {
  const v = vars({ badgeColor: 'crit' });
  assert.equal(v['--badge-bg'], v['--crit']);
});
