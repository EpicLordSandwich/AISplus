// AIS+ runs on the sites that use the same university information system, and only on those.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const SRC = new URL('..', import.meta.url).pathname;
const manifest = JSON.parse(fs.readFileSync(`${SRC}/manifest.json`, 'utf8'));
const load = (location) => {
  const ctx = { console, location }; ctx.self = ctx; vm.createContext(ctx);
  for (const f of ['src/core/ap.js', 'src/core/text.js', 'src/core/schedule.js']) vm.runInContext(fs.readFileSync(`${SRC}/${f}`, 'utf8'), ctx, { filename: f });
  return ctx.AP;
};
test('manifest matches exactly the supported AIS sites', () => {
  for (const cs of manifest.content_scripts) assert.deepEqual(cs.matches, ['https://is.stuba.sk/*', 'https://is.uniag.sk/*']);
});
test('schedule requests stay on the site the page runs on', () => {
  const AP = load({ hostname: 'is.uniag.sk', origin: 'https://is.uniag.sk' });
  assert.ok(AP.schedule.buildScheduleUrl('999001', '01.01.2027', '07.01.2027', 'student').startsWith('https://is.uniag.sk/auth/katalog/rozvrhy_view.pl?'));
});
test('STU is the default outside an AIS page', () => {
  const AP = load(undefined);
  assert.ok(AP.schedule.buildScheduleUrl('999001', '01.01.2027', '07.01.2027', 'student').startsWith('https://is.stuba.sk/'));
});
test('only known AIS hosts are trusted', () => {
  const AP = load(undefined);
  assert.equal(AP.text.isAisHost('is.uniag.sk'), true);
  assert.equal(AP.text.isAisHost('is.stuba.sk.evil.example'), false);
  assert.equal(AP.text.isAisHost('evil.example'), false);
});
