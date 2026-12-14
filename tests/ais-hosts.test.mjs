// AIS+ runs on the sites that use the same university information system, and only on those.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore, read } from './helpers/core.mjs';
const manifest = JSON.parse(read('manifest.json'));
const load = (location) => loadCore(['src/core/ap.js', 'src/core/text.js', 'src/core/schedule.js'], { location });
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

// The quick links in the breadcrumb are for signed-in pages only.
const pub = (h, p) => load(undefined).text.isPublicAisPage(h, p);
test('public AIS pages hide the quick links', () => {
  assert.equal(pub('is.stuba.sk', '/'), true);
  assert.equal(pub('is.stuba.sk', '/system/login.pl'), true);
});
test('signed-in pages and other hosts keep them', () => {
  assert.equal(pub('is.stuba.sk', '/auth/'), false);
  assert.equal(pub('is.stuba.sk', '/auth/dok_server/index.pl'), false);
  assert.equal(pub('localhost', '/tests/fixtures/x.html'), false);
});
