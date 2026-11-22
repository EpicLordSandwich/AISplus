import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.self = globalThis;
await import('../../themes.js');
await import('../../fun-themes.js');
const BU = globalThis.BU;

const ids = BU.FUN_THEME_IDS;

// Vráti dvojice [selektor, telo] pre pravidlá na najvyššej úrovni (bez @-pravidiel).
function topRules(css) {
  const out = [];
  let depth = 0, buf = '', sel = '';
  for (const ch of css) {
    if (ch === '{') { if (depth === 0) { sel = buf.trim(); buf = ''; } else buf += ch; depth++; continue; }
    if (ch === '}') { depth--; if (depth === 0) { out.push([sel, buf.trim()]); buf = ''; sel = ''; } else buf += ch; continue; }
    buf += ch;
  }
  assert.equal(depth, 0, 'nevyvážené zátvorky');
  return out.flatMap(([s, b]) => (s.startsWith('@') ? topRules(b) : [[s, b]]));
}
// Rozdelí zoznam selektorov na čiarkách mimo zátvoriek.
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

test('štýlové témy sú zaregistrované v skupine fun', () => {
  assert.ok(ids.length >= 10);
  for (const id of ids) assert.equal(BU.THEMES[id].group, 'fun', id);
});

test('normalize zachová id štýlovej témy a compute funguje v oboch režimoch', () => {
  for (const id of ids) {
    assert.equal(BU.normalize({ theme: id }).theme, id);
    for (const mode of ['dark', 'light']) {
      const out = BU.compute({ theme: id, mode });
      assert.equal(out.theme, id);
      assert.ok(out.vars['--accent']);
    }
  }
});

test('palety štýlových tém sú platné', () => {
  for (const id of ids) {
    const t = BU.THEMES[id];
    assert.ok(BU.validateTheme({ name: t.name, colors: { dark: t.dark, light: t.light } }), id);
  }
});

const DUAL = ['nostalgia'];

test('štýlové témy majú pevný režim alebo obe palety (DUAL)', () => {
  for (const id of ids) {
    const t = BU.THEMES[id];
    if (DUAL.includes(id)) {
      assert.equal(t.mode, undefined, id + ' nemá mať pevný režim');
      assert.ok(t.dark && t.light, id + ' potrebuje obe palety');
      for (const mode of ['dark', 'light']) assert.equal(BU.compute({ theme: id, mode }).mode, mode, id);
      continue;
    }
    assert.ok(t.mode === 'dark' || t.mode === 'light', id);
    for (const mode of ['dark', 'light']) assert.equal(BU.compute({ theme: id, mode }).mode, t.mode, id);
  }
});

test('material you bol odstránený', () => {
  assert.equal(BU.THEMES.material, undefined);
  assert.ok(!BU.FUN_THEME_IDS.includes('material'));
});

test('liquidglass má zálohy pre @supports a prefers-reduced-transparency', () => {
  const css = BU.THEMES.liquidglass.css;
  assert.match(css, /@supports not \(\(backdrop-filter/);
  assert.match(css, /@media \(prefers-reduced-transparency: reduce\)/);
});

test('lisa a aero už nie sú v katalógu, staré id sa migrujú', () => {
  assert.equal(BU.THEMES.lisa, undefined);
  assert.equal(BU.THEMES.aero, undefined);
  assert.equal(BU.normalize({ theme: 'lisa' }).theme, 'classic');
  assert.equal(BU.normalize({ theme: 'aero' }).theme, 'frutiger');
});

for (const id of ['retroxp', 'retro95', 'crtamber', 'gameboy', 'c64', 'synthwave', 'crt', 'newspaper', 'dos', 'ubuntu', 'ps2', 'macosx', 'liquidglass', 'wii', 'amiga', 'beos', 'next', 'frutiger', 'xmb']) {
  test('CSS témy ' + id + ' je bezpečné a v rozsahu témy', () => {
    const css = BU.THEMES[id].css;
    assert.ok(css && css.length > 200, 'prázdne css');
    assert.ok(!/url\s*\(/i.test(css), 'url() nie je povolené');
    assert.ok(!css.includes('&'), 'nenahradené &');
    assert.equal(BU.sanitizeCss(css), css, 'sanitizeCss zmenil CSS');
    const scopeStart = 'html[data-bu-theme="' + id + '"]';
    for (const [sel, body] of topRules(css)) {
      assert.ok(body.length > 0, 'prázdne pravidlo: ' + sel);
      for (const part of splitSelectors(sel)) {
        assert.ok(part.startsWith(scopeStart), 'selektor mimo rozsahu témy: ' + part);
      }
    }
  });
}

test('Nostalgia má injektovaný pôvodný header a nie je kill-switch', () => {
  const content = readFileSync('content.js', 'utf8');
  const css = readFileSync('base.css', 'utf8');
  assert.match(content, /function nostalgiaHeader\(\)/);
  assert.match(content, /nostalgiaHeader\(\);/);
  assert.match(css, /html\[data-bu-theme="nostalgia"\] #bu-nostalgia-header/);
  assert.match(css, /html\[data-bu-theme="nostalgia"\] #header,\s*\n?html\[data-bu-theme="nostalgia"\] \.sd-header/);
  assert.ok(!/offNow\(\).*S\.theme === 'nostalgia'/.test(content), 'Nostalgia nesmie byť v offNow');
  assert.ok(!/data-bu-off.*nostalgia|nostalgia.*data-bu-off/.test(content.slice(0, 3000)), 'Nostalgia nesmie nastavovať buOff');
  assert.ok(!BU.THEMES.nostalgia.css, 'Nostalgia nesmie mať vlastnú CSS vrstvu');
});

test('frutiger: pozadie je pevná vrstva bez backdrop-filter a bez background-attachment', () => {
  const css = BU.THEMES.frutiger.css;
  assert.equal(BU.THEMES.frutiger.mode, 'light');
  assert.match(css, /html\[data-bu-theme="frutiger"\]\[data-bu-mode\]:not\(\[data-bu-off\]\)::before \{ content: ""; position: fixed/);
  assert.ok(!/backdrop-filter|background-attachment/.test(css), 'drahé vlastnosti');
});

test('frutiger: tmavý text na modrom gradiente spĺňa 4,5:1', () => {
  // Text leží na gradiente #7fd0ff → #2b97e6; #0e6bb8 je len rám (--fa-deep), nie plocha pod textom.
  for (const bg of ['#7fd0ff', '#2b97e6']) {
    assert.ok(BU.contrastRatio('#05233d', bg) >= 4.5, bg + ': ' + BU.contrastRatio('#05233d', bg));
  }
  assert.ok(BU.contrastRatio('#05233d', '#0e6bb8') >= 2.8);
  const css = BU.THEMES.frutiger.css;
  assert.ok(!/img\.bu-logo-ais \{ filter: invert/.test(css), 'logo zostáva čierne');
  assert.match(css, /#bu-ctl \.bu-btn svg \{ stroke: #05233d/);
});

test('ťažké témy používajú jednu pevnú vrstvu bez background-attachment', () => {
  for (const id of ['ps2', 'xmb', 'liquidglass']) {
    const css = BU.THEMES[id].css;
    assert.ok(!/background-attachment/.test(css), id + ': background-attachment');
    assert.match(css, /::before \{ content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none/);
  }
  const glass = BU.THEMES.liquidglass.css;
  assert.ok(!/saturate\(/.test(glass), 'liquidglass: saturate');
  assert.ok(!/fieldset/.test(glass), 'liquidglass: fieldset v skle');
  const blurry = topRules(glass).filter(([, body]) => /backdrop-filter:\s*blur/.test(body) || /-webkit-backdrop-filter:\s*blur/.test(body));
  assert.equal(blurry.length, 2, 'blur len na #header a oknách');
});

test('pravidlá štýlových tém rešpektujú kill-switch', () => {
  for (const id of ids) {
    const css = BU.THEMES[id].css;
    if (!css) continue;
    for (const [sel] of topRules(css)) {
      for (const part of splitSelectors(sel)) {
        if (/^html\[data-bu-theme="[a-z0-9]+"\]\[data-bu-mode="(dark|light)"\]\s*$/.test(part)) continue; // definície premenných
        assert.ok(part.includes(':not([data-bu-off])'), 'chýba kill-switch: ' + part);
      }
    }
  }
});
