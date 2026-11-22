import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.self = globalThis;
globalThis.matchMedia = globalThis.matchMedia || (() => ({ matches: false, addEventListener: () => {} }));
await import('../../themes.js');
await import('../../fun-themes.js');
const BU = globalThis.BU;
const css = readFileSync('parts.css', 'utf8');

const VARIANTS = {
  top: ['classic', 'accent', 'floating', 'underline', 'glass'],
  card: ['flat', 'soft', 'outline', 'solid', 'glass'],
  btn: ['flat', 'pill', 'outline', 'filled', 'raised'],
  field: ['box', 'underline', 'filled', 'pill', 'inset'],
  table: ['plain', 'lines', 'zebra', 'grid', 'rounded'],
  menu: ['flat', 'soft', 'outline', 'solid', 'glass'],
};

function topRules(source) {
  const out = [];
  let depth = 0, buf = '', sel = '';
  for (const ch of source) {
    if (ch === '{') { if (depth === 0) { sel = buf.trim(); buf = ''; } else buf += ch; depth++; continue; }
    if (ch === '}') { depth--; if (depth === 0) { out.push([sel, buf.trim()]); buf = ''; sel = ''; } else buf += ch; continue; }
    buf += ch;
  }
  assert.equal(depth, 0, 'nevyvážené zátvorky');
  return out.flatMap(([s, b]) => (s.startsWith('@') ? topRules(b) : [[s, b]]));
}
function splitSelectors(sel) {
  const parts = []; let d = 0, cur = '';
  for (const ch of sel) {
    if (ch === '(' || ch === '[') d++;
    if (ch === ')' || ch === ']') d--;
    if (ch === ',' && d === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch;
  }
  parts.push(cur.trim());
  return parts.filter(Boolean);
}

test('DEFAULTS.parts je prvý variant každého slotu', () => {
  for (const [slot, list] of Object.entries(VARIANTS)) assert.equal(BU.DEFAULTS.parts[slot], list[0], slot);
  assert.equal(Object.keys(BU.DEFAULTS.parts).length, 6);
});

test('normalize zahodí neplatný variant a zachová platný', () => {
  const n = BU.normalize({ parts: { top: 'accent', card: 'nonsense', btn: 'pill' } });
  assert.equal(n.parts.top, 'accent');
  assert.equal(n.parts.card, 'flat');
  assert.equal(n.parts.btn, 'pill');
  assert.equal(n.parts.field, 'box');
  assert.deepEqual(BU.normalize({ parts: 'nonsense' }).parts, BU.DEFAULTS.parts);
  assert.deepEqual(BU.normalize(BU.normalize({ parts: n.parts })).parts, n.parts);
});

test('compute vráti parts len pre témy bez css (okrem nostalgia)', () => {
  for (const id of Object.keys(BU.THEMES)) {
    const t = BU.THEMES[id];
    const locked = !!(t.css || id === 'nostalgia');
    const parts = BU.compute({ theme: id, mode: 'light' }).parts;
    assert.equal(parts === null, locked, id);
    if (!locked) assert.equal(Object.keys(parts).length, 6, id);
  }
  assert.equal(typeof BU.compute({ theme: 'pastel', mode: 'dark' }).parts, 'object');
});

test('karty .polozky-obal.bu-card používajú farbu fakulty, nie --info', () => {
  const base = readFileSync('base.css', 'utf8');
  assert.match(base, /border-left: 4px solid var\(--card-accent\)/);
  assert.match(base, /\.polozky-obal\.bu-card:hover \{ box-shadow: var\(--shadow-2\); border-left-color: var\(--card-accent\)/);
  for (const [id, t] of Object.entries(BU.THEMES)) {
    if (t.group !== 'stu') continue;
    for (const mode of ['dark', 'light']) {
      const v = BU.compute({ theme: id, mode }).vars;
      assert.equal(v['--card-accent'], t.bar.color, id + ' ' + mode);
      assert.notEqual(v['--card-accent'], v['--info'], id + ' ' + mode + ': nepatri sem --info');
    }
  }
  const classic = BU.compute({ theme: 'classic', mode: 'light' }).vars;
  assert.equal(classic['--card-accent'], classic['--info']);
});

test('compute odvodí --logo-filter z on-accent', () => {
  assert.equal(BU.compute({ theme: 'minimal', mode: 'dark' }).vars['--logo-filter'], 'none');
  assert.equal(BU.compute({ theme: 'minimal', mode: 'light' }).vars['--logo-filter'], 'invert(1) brightness(1.15)');
  assert.equal(BU.compute({ theme: 'minimal', mode: 'dark' }).vars['--on-accent'], '#000000');
});

test('applyVars nastaví atribúty len pri zmene a starý cache ich odstráni', () => {
  const root = { style: { setProperty() {}, removeProperty() {}, colorScheme: '' }, dataset: {} };
  const out = BU.compute({ theme: 'classic', mode: 'light', parts: { top: 'accent', card: 'soft', btn: 'flat', field: 'box', table: 'plain', menu: 'flat' } });
  BU.applyVars(out, root);
  assert.equal(root.dataset.buTop, 'accent');
  assert.equal(root.dataset.buCard, 'soft');
  assert.equal(root.dataset.buBtn, 'flat');
  assert.equal(root.dataset.buField, 'box');
  assert.equal(root.dataset.buTable, 'plain');
  assert.equal(root.dataset.buMenu, 'flat');
  BU.applyVars(BU.compute({ theme: 'frutiger', mode: 'light' }), root);
  for (const s of Object.keys(VARIANTS)) assert.equal(root.dataset['bu' + s[0].toUpperCase() + s.slice(1)], undefined, s);
  BU.applyVars({ vars: out.vars, mode: 'light', theme: 'classic' }, root);
  assert.equal(root.dataset.buTop, undefined, 'cache bez parts');
});

test('parts.css: zákazy, rozsah, kill-switch a všetky varianty', () => {
  assert.ok(!/#[0-9a-f]{6}\b/i.test(css), 'parts.css nesmie mať vlastné farby');
  assert.ok(!/url\s*\(/i.test(css), 'parts.css nesmie mať url()');
  assert.equal(BU.sanitizeCss(css), css);
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [sel] of topRules(clean)) {
    for (const part of splitSelectors(sel)) {
      assert.ok(part.startsWith('html[data-bu-'), 'selektor mimo komponentov: ' + part);
      assert.ok(part.includes(':not([data-bu-off])'), 'chýba kill-switch: ' + part);
    }
  }
  for (const [slot, list] of Object.entries(VARIANTS)) {
    for (const variant of list.slice(1)) assert.ok(css.includes('data-bu-' + slot + '="' + variant + '"'), slot + '/' + variant);
  }
});

test('export a import nastavení zachová parts', () => {
  const parts = { top: 'floating', card: 'outline', btn: 'filled', field: 'inset', table: 'zebra', menu: 'solid' };
  const exported = JSON.stringify(BU.normalize({ parts }), null, 2);
  assert.deepEqual(BU.normalize(JSON.parse(exported)).parts, parts);
  assert.ok(readFileSync('options.js', 'utf8').includes('JSON.stringify(BU.exportState(S)'), 'export používa celý S');
});
