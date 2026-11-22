import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('manifesty sa líšia len v povolených kľúčoch', () => {
  const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
  const { background: _b1, minimum_chrome_version: _m, ...chrome } = read('manifest.json');
  const { background: _b2, browser_specific_settings: _g, ...firefox } = read('manifest.firefox.json');
  assert.deepEqual(chrome, firefox);
});

test('kontrola aktualizácií má host permission pre GitHub API', () => {
  for (const f of ['manifest.json', 'manifest.firefox.json']) {
    const man = JSON.parse(readFileSync(f, 'utf8'));
    const hosts = man.host_permissions || [];
    assert.ok(hosts.some((h) => /^https:\/\/api\.github\.com(\/\*)?$/.test(h)), f + ': chýba api.github.com');
  }
  const bg = readFileSync('background.js', 'utf8');
  assert.match(bg, /fetch\(UPDATE_URL/);
});

test('ikony lišty sú štvorcové PNG a AIS logo ostáva web accessible', () => {
  const man = JSON.parse(readFileSync('manifest.json', 'utf8'));
  assert.deepEqual(Object.keys(man.icons), ['16', '32', '48', '128']);
  assert.deepEqual(man.action.default_icon, man.icons);
  for (const [size, file] of Object.entries(man.icons)) {
    const b = readFileSync(file);
    assert.equal(b.subarray(1, 4).toString(), 'PNG', file);
    assert.equal(b.readUInt32BE(16), Number(size), file + ' šírka');
    assert.equal(b.readUInt32BE(20), Number(size), file + ' výška');
  }
  assert.ok(man.web_accessible_resources.some((r) => r.resources.includes('ais-logo.png')));
  assert.ok(!/icon128\.png/.test(readFileSync('options.html', 'utf8')), 'nastavenia už používajú AIS logo');
});

test('demo.js je pred content.js v oboch manifestoch', () => {
  for (const f of ['manifest.json', 'manifest.firefox.json']) {
    const js = JSON.parse(readFileSync(f, 'utf8')).content_scripts[0].js;
    assert.ok(js.indexOf('demo.js') >= 0 && js.indexOf('demo.js') < js.indexOf('content.js'), f);
  }
});

test('verzia v package.json sa zhoduje s manifestom', () => {
  const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
  assert.equal(read('package.json').version, read('manifest.json').version);
});

test('package.mjs zahŕňa všetky súbory z manifestov a žiadne zmazané', () => {
  const pkg = readFileSync('tools/package.mjs', 'utf8');
  const listSrc = pkg.match(/const common = \[([\s\S]*?)\];/)[1];
  const files = [...listSrc.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'));
  const required = new Set([
    manifest.action.default_popup,
    manifest.options_ui.page,
    ...manifest.content_scripts.flatMap((c) => [...(c.js || []), ...(c.css || [])]),
    manifest.background.service_worker,
    ...manifest.web_accessible_resources.flatMap((r) => r.resources),
  ]);
  for (const f of required) assert.ok(files.includes(f), `package.mjs chýba: ${f}`);
  for (const f of files) assert.ok(!f.startsWith('grades'), `package.mjs obsahuje zmazaný súbor: ${f}`);
  assert.ok(files.includes('PROMPT-vlastna-tema-pre-pouzivatela.md'), 'package.mjs chýba AI prompt');
});