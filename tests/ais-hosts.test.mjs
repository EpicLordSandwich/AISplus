// AIS+ runs on the sites that use the same university information system, and only on those.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore, read } from './helpers/core.mjs';
const manifest = JSON.parse(read('manifest.json'));
const load = (location) => loadCore(['src/core/ap.js', 'src/core/text.js', 'src/core/schedule.js'], { location });
test('manifest matches exactly the school sites listed in the core', () => {
  const AP = load({ hostname: 'is.stuba.sk', origin: 'https://is.stuba.sk' });
  // Array.from rebuilds the list in this realm; the core runs in its own.
  const expected = Array.from(AP.text.AIS_HOSTS, (host) => `https://${host}/*`);
  assert.ok(expected.length >= 2, 'the core lists the school sites');
  for (const cs of manifest.content_scripts) assert.deepEqual(cs.matches, expected);
  for (const entry of manifest.web_accessible_resources || []) assert.deepEqual(entry.matches, expected);
});

test('a school added to the core list is trusted and keeps requests on its own site', () => {
  const AP = load({ hostname: 'is.mendelu.cz', origin: 'https://is.mendelu.cz' });
  assert.equal(AP.text.isAisHost('is.mendelu.cz'), true);
  assert.equal(AP.text.aisOrigin(), 'https://is.mendelu.cz');
  assert.ok(AP.schedule.buildScheduleUrl('999001', '01.01.2027', '07.01.2027', 'student').startsWith('https://is.mendelu.cz/'));
  assert.equal(AP.text.aisLabel('is.mendelu.cz'), 'MENDELU');
});

test('a site that only looks like one stays untrusted', () => {
  const AP = load({ hostname: 'is.stuba.sk', origin: 'https://is.stuba.sk' });
  for (const host of ['is.mendelu.cz.evil.example', 'is-czu.cz', 'insis.vse.cz.attacker.test', '']) {
    assert.equal(AP.text.isAisHost(host), false, host);
  }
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

test('every school prints its own name, an unknown site only its address', () => {
  const AP = load({ hostname: 'is.stuba.sk', origin: 'https://is.stuba.sk' });
  for (const school of AP.text.AIS_SCHOOLS) {
    assert.ok(Array.isArray(school.name) && school.name.length && school.name.every((line) => line.trim()),
      `${school.host} has a name to print`);
    assert.deepEqual(Array.from(AP.text.aisName(school.host)), Array.from(school.name));
    assert.equal(AP.text.aisLabel(school.host), school.label);
  }
  assert.deepEqual(Array.from(AP.text.aisName('example.org')), ['example.org']);
});

test('every school points at its own mark, and nothing else does', async () => {
  const AP = await load({ hostname: 'is.stuba.sk', origin: 'https://is.stuba.sk' });
  // A school with no mark of its own in UIS (TUZVO) asks for nothing rather than a broken file.
  const withMark = AP.text.AIS_SCHOOLS.filter((s) => s.logo);
  const marks = withMark.map((s) => AP.text.aisMark(s.host));
  // One file per school: a shared address would put another school's logo in the banner.
  assert.equal(new Set(marks).size, marks.length, 'each school has a mark of its own');
  for (const [i, school] of withMark.entries()) {
    // The mark is served by that school's own AIS, so no request leaves the site the user is on.
    assert.equal(new URL(marks[i]).hostname, school.host);
    assert.match(marks[i], /^https:\/\/[^/]+\/img\/loga\/[a-z]+\/main\.png$/);
  }
  assert.equal(AP.text.aisMark('is.tuzvo.sk'), '', 'a school without a mark asks for none');
  assert.equal(AP.text.aisMark('is.uniag.sk'), 'https://is.uniag.sk/img/loga/spu/main.png');
  assert.equal(AP.text.aisMark('is.mendelu.cz'), 'https://is.mendelu.cz/img/loga/mzlu/main.png');
  assert.equal(AP.text.aisMark('is.stuba.sk'), 'https://is.stuba.sk/img/loga/stuba/main.png');
  // An unknown site gets nothing rather than a guessed address.
  assert.equal(AP.text.aisMark('is.stuba.sk.evil.test'), '');
  assert.equal(AP.text.aisMark(''), '');
});
