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

const DUAL = ['nostalgia', 'pocket'];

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

test('skinless téma zachováva toast a nostalgia header je bezpečný na mobile', () => {
  const css = readFileSync('base.css', 'utf8');
  assert.doesNotMatch(css, /html\[data-bu-skin="none"\] #bu-toast/, 'toast musí fungovať aj bez vzhľadu');
  assert.match(css, /@media \(max-width: 980px\) \{[\s\S]*?#bu-nostalgia-header \{ min-width: 0; overflow-x: auto; \}/);
  assert.doesNotMatch(css, /url\("data:image\/png;base64,[^"]{1000,}"\)/, 'veľký obrázok patrí do súboru');
  const pkg = readFileSync('tools/package.mjs', 'utf8');
  assert.match(pkg, /ais-nostalgia-header\.png/);
});

test('žiadna téma nepoužíva background-attachment ani prepísanie celého stacku OKien', () => {
  for (const id of ids) {
    const css = BU.THEMES[id].css || '';
    assert.ok(!/background-attachment/.test(css), id + ': background-attachment');
    assert.ok(!/z-index:\s*2147482000/.test(css), id + ': z-index nad ovládacími prvkami');
  }
  assert.match(BU.THEMES.synthwave.css, /::before \{ content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none/);
  assert.match(BU.THEMES.crt.css, /rgba\(0,0,0,\.22\)/);
});

test('téma CSS sa pri tlačí dočasne vypne', () => {
  const content = readFileSync('content.js', 'utf8');
  assert.match(content, /addEventListener\('beforeprint'/);
  assert.match(content, /addEventListener\('afterprint'/);
});

test('štýly tlačidiel nezasahujú do záložiek rozvrhu', () => {
  const src = readFileSync('fun-themes.js', 'utf8');
  assert.match(src, /:where\(\$\{BTNS\}\)/);
  assert.doesNotMatch(src, /:is\(\$\{BTNS\}\)/, 'všeobecné pravidlo by prepísalo input[type=submit]');
  for (const id of ids) {
    const css = BU.THEMES[id].css || '';
    assert.ok(!/button:not\(\.bu-mail-toggle\)(?!:not\(\.bu-sched-tab\))/.test(css), id + ': chýba výnimka pre .bu-sched-tab');
  }
});

test('amiga: text v mainách tabuliek je biely na modrom pozadí', () => {
  assert.match(BU.THEMES.amiga.css, /:is\(th, thead td\):not\(\.bu-keep\) \{ background: #0055aa !important; border: 2px solid #000000 !important; color: #ffffff !important; \}/);
});

test('macosx: biely text tlačidla má aspoň 4,5:1 na celom gradiente', () => {
  const css = BU.THEMES.macosx.css;
  for (const name of ['--m-p1', '--m-p2']) {
    const m = new RegExp(name + ':\\s*(#[0-9a-f]{6})', 'i').exec(css);
    assert.ok(m, name);
    assert.ok(BU.contrastRatio('#ffffff', m[1]) >= 4.5, name + ' ' + m[1]);
  }
});

test('frutiger: badge pošty nemá pod gradientom akcentové pozadie', () => {
  const rule = /#bu-mail \.bu-mail-badge \{[^}]*\}/.exec(BU.THEMES.frutiger.css);
  assert.ok(rule);
  assert.match(rule[0], /background-color: transparent !important/);
});

test('BIOS: odvodený --link je čitateľný aj na bg2 a bg3', () => {
  const v = BU.compute({ theme: 'bios', mode: 'dark' }).vars;
  for (const bg of ['--bg', '--bg-2', '--bg-3']) {
    assert.ok(BU.contrastRatio(v['--link'], v[bg]) >= 4.5, bg + ': ' + BU.contrastRatio(v['--link'], v[bg]).toFixed(2));
  }
});

test('farebná lišta fakúlt má text s kontrastom aspoň 4,5:1', () => {
  for (const [id, t] of Object.entries(BU.THEMES)) {
    if (!t.bar || !t.bar.color) continue;
    const r = BU.contrastRatio(t.bar.text || '#ffffff', t.bar.color);
    assert.ok(r >= 4.5, id + ': ' + (t.bar.text || '#ffffff') + '/' + t.bar.color + ' = ' + r.toFixed(2));
  }
});

test('predmet neprečítanej pošty používa --link, nie --accent', () => {
  const css = readFileSync('base.css', 'utf8');
  const rule = /\.bu-mail-unread \.bu-mail-subject \{[^}]*\}/.exec(css);
  assert.ok(rule, 'chýba pravidlo predmetu neprečítanej pošty');
  assert.match(rule[0], /color: var\(--link\) !important/);
  const check = readFileSync('tools/contrast-check.mjs', 'utf8');
  assert.match(check, /bar\.text.*bar\.color|bar\.color.*bar\.text/);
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

for (const id of ['retroxp', 'retro95', 'crtamber', 'gameboy', 'c64', 'synthwave', 'crt', 'newspaper', 'dos', 'ubuntu', 'macosx', 'liquidglass', 'wii', 'amiga', 'beos', 'frutiger', 'xmb', 'bios', 'eink', 'comic', 'pocket']) {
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

test('Nostalgia je kill-switch: iba pôvodný header je viditeľný', () => {
  const content = readFileSync('content.js', 'utf8');
  const css = readFileSync('base.css', 'utf8');
  assert.match(content, /offNow\(\).*S\.theme === 'nostalgia'/);
  assert.match(content, /dataset\.buOff = '1'/);
  assert.match(content, /if \(off\) \{\s*setOff\(true\);\s*if \(S\.theme === 'nostalgia'\) \{ markNostalgia\(\); ensureNostalgiaHeader\(\); \}/);
  assert.match(css, /html\[data-bu-theme="nostalgia"\] #bu-nostalgia-header/);
  assert.match(css, /html\[data-bu-theme="nostalgia"\] #header,\s*html\[data-bu-theme="nostalgia"\] \.sd-header,\s*html\[data-bu-theme="nostalgia"\] #bu-ctl \{ display: none !important; \}/);
  assert.doesNotMatch(css, /html\[data-bu-theme="nostalgia"\] #hlavicka/, 'natívna hlavička sa nesmie skryť');
  assert.ok(!BU.THEMES.nostalgia.css, 'Nostalgia nesmie mať vlastnú CSS vrstvu');
});

test('Nostalgia: markNostalgia nastaví buTheme aj v off vetve a zapíše cache', () => {
  const content = readFileSync('content.js', 'utf8');
  const mark = fnBody(content, 'markNostalgia');
  assert.match(mark, /root\.dataset\.buTheme = 'nostalgia'/);
  assert.match(mark, /root\.dataset\.buOff = '1'/);
  assert.match(mark, /localStorage\.setItem\('bu:cache', JSON\.stringify\(\{ theme: 'nostalgia', vars: \{\}, mode: 'light' \}\)\)/);
  assert.match(content, /if \(c\.theme === 'nostalgia'\) \{ markNostalgia\(\);/);
});

test('Nostalgia: hlavička sa vkladá nezávisle od offNow()', () => {
  const content = readFileSync('content.js', 'utf8');
  assert.ok(!/runLightContentPass\(\)[^\n]*nostalgiaHeader\(\)/.test(content), 'staré volanie v runLightContentPass');
  assert.match(content, /document\.addEventListener\('DOMContentLoaded', nostalgiaBoot\)/);
  assert.match(content, /window\.addEventListener\('load', nostalgiaBoot\)/);
  assert.match(content, /new MutationObserver\(\(\) => \{ if \(!document\.getElementById\('bu-nostalgia-header'\)\) nostalgiaBoot\(\); \}\)/);
  const boot = fnBody(content, 'nostalgiaBoot');
  assert.match(boot, /ensureNostalgiaHeader\(\)/);
  const ensure = fnBody(content, 'ensureNostalgiaHeader');
  assert.match(ensure, /if \(!document\.body\) return;/);
  assert.match(ensure, /if \(document\.getElementById\('hlavicka'\)\) return;/);
  assert.match(ensure, /if \(existing\) return;/);
  assert.match(ensure, /document\.body\.insertBefore\(el, document\.body\.firstChild\)/);
  assert.match(ensure, /buildNostalgiaHeaderHtml\(name\.trim\(\)\)/);
});

// Telo funkcie s vyváženými zátvorkami (bez @-pravidiel a bez JS v reťazcoch).
function fnBody(src, name) {
  const i = src.indexOf('function ' + name + '(');
  assert.ok(i >= 0, 'chýba funkcia ' + name);
  const open = src.indexOf('{', i);
  let depth = 0;
  for (let j = open; j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}' && --depth === 0) return src.slice(open + 1, j);
  }
  assert.fail('nevyvážené zátvorky v ' + name);
}

test('témy sú bez značkových názvov, ps2 a next sú odstránené', () => {
  assert.equal(BU.THEMES.ps2, undefined);
  assert.equal(BU.THEMES.next, undefined);
  assert.equal(BU.normalize({ theme: 'ps2' }).theme, 'classic');
  assert.equal(BU.normalize({ theme: 'next' }).theme, 'classic');
  const names = Object.values(BU.THEMES).map((t) => t.name);
  for (const brand of ['Retro XP', 'Game Boy', 'Commodore', 'Norton', 'Ubuntu', 'PlayStation', 'Liquid Glass', 'Wii', 'Amiga', 'BeOS', 'NeXTSTEP', 'Frutiger', 'XMB', 'FEI', 'FIIT', 'MTF', 'SvF', 'FCHPT', 'FAD', 'SjF']) {
    assert.ok(!names.some((n) => n.includes(brand)), 'zostala značka: ' + brand);
  }
});

test('BIOS: tmavá lesklá paleta s červeným akcentom', () => {
  const t = BU.THEMES.bios;
  assert.equal(t.mode, 'dark');
  assert.equal(t.name, 'BIOS');
  for (const pair of [['text', 'bg'], ['text', 'bg2'], ['muted', 'bg'], ['muted', 'bg2'], ['link', 'bg'], ['link', 'bg2']]) {
    assert.ok(BU.contrastRatio(t.dark[pair[0]], t.dark[pair[1]]) >= 4.5, pair.join('/'));
  }
  assert.match(t.css, /html\[data-bu-theme="bios"\]\[data-bu-mode\]:not\(\[data-bu-off\]\)::before \{ content: ""; position: fixed/);
  assert.match(t.css, /linear-gradient\(180deg, #0c0c0f/);
  assert.ok(!/backdrop-filter|background-attachment/.test(t.css));
});

test('BIOS: farbu podsvietenia určuje --bios-color', () => {
  const css = BU.THEMES.bios.css;
  assert.match(css, /var\(--bios-color\)/);
  assert.ok(!/#ff6b7a|#e11d35|rgba\(225,29,53/.test(css), 'BIOS CSS už nemá natvrdo starú červenú');
});

test('frutiger: pozadie je pevná vrstva bez backdrop-filter a bez background-attachment', () => {
  const css = BU.THEMES.frutiger.css;
  assert.equal(BU.THEMES.frutiger.mode, 'light');
  assert.match(css, /html\[data-bu-theme="frutiger"\]\[data-bu-mode\]:not\(\[data-bu-off\]\)::before \{ content: ""; position: fixed/);
  assert.ok(!/backdrop-filter|background-attachment/.test(css), 'drahé vlastnosti');
});

test('E-Ink: matný papier bez tieňov a gradientov', () => {
  const t = BU.THEMES.eink;
  assert.equal(t.mode, 'light');
  assert.equal(t.name, 'E-Ink');
  assert.ok(!/box-shadow: (?!none)/.test(t.css), 'E-Ink nesmie mať tiene');
  assert.ok(!/linear-gradient|radial-gradient/.test(t.css), 'E-Ink nesmie mať gradienty');
  assert.match(t.css, /background-color: #f4f4f0 !important/);
  assert.match(t.css, /font-family: Georgia, "Times New Roman", serif !important/);
  for (const pair of [['text', 'bg'], ['muted', 'bg'], ['link', 'bg2']]) {
    assert.ok(BU.contrastRatio(t.light[pair[0]], t.light[pair[1]]) >= 4.5, pair.join('/'));
  }
});

test('Pocket Terminal: oranžový LCD, D-pad a status bar v oboch režimoch', () => {
  const t = BU.THEMES.pocket;
  assert.equal(t.mode, undefined, 'Pocket Terminal je duálny');
  assert.equal(t.name, 'Pocket Terminal');
  assert.ok(t.dark && t.light);
  assert.equal(t.dark.accent, '#ff7900');
  assert.equal(t.light.bg, '#ff7900', 'svetlý režim má celé oranžové pozadie LCD');
  assert.equal(t.light.text, '#000000');
  assert.ok(BU.contrastRatio(t.light.text, t.light.bg) >= 4.5);
  assert.ok(BU.contrastRatio(t.light.link, t.light.bg3) >= 4.5);
  assert.match(t.css, /content: "▮▮▮  \(\(•\)\)  ▰"/);
  assert.match(t.css, /content: "◀  ●  ▶"/);
  assert.match(t.css, /content: "▶ "/);
  assert.match(t.css, /repeating-linear-gradient\(180deg, color-mix\(in srgb, var\(--text\) 5%, transparent\)/);
  assert.ok(!/url\s*\(|backdrop-filter|background-attachment/.test(t.css));
  for (const pair of [['text', 'bg'], ['muted', 'bg2'], ['link', 'bg'], ['accent', 'bg2']]) {
    assert.ok(BU.contrastRatio(t.dark[pair[0]], t.dark[pair[1]]) >= 4.5, pair.join('/'));
  }
});

test('Comic Pop: halftone a tri farby s čiernym inkoustom', () => {
  const t = BU.THEMES.comic;
  assert.equal(t.mode, 'light');
  assert.equal(t.name, 'Comic Pop');
  assert.equal(t.light.bg0, '#ffd23f');
  assert.equal(t.light.link, '#0b5fd6');
  assert.equal(t.light.accent, '#d11a26');
  assert.match(t.css, /radial-gradient\(circle at 1px 1px, rgba\(20,20,20,\.12\) 1px, transparent 1\.6px\)/);
  assert.match(t.css, /background-size: 8px 8px, auto, auto, auto !important/);
  assert.match(t.css, /border: 3px solid var\(--co-ink\) !important/);
  assert.ok(BU.contrastRatio(t.light.link, t.light.bg) >= 4.5);
  assert.ok(BU.contrastRatio('#ffffff', t.light.accent) >= 4.5);
});

test('frutiger: karty a mainpage sú priesvitné, nie biela platňa', () => {
  const css = BU.THEMES.frutiger.css;
  assert.doesNotMatch(css, /\.mainpage \{ background-color: rgba\(255,255,255,\.9/);
  assert.match(css, /\.mainpage \{ background-color: rgba\(255,255,255,\.18\)/);
  assert.match(css, /background-color: rgba\(255,255,255,\.76\)/);
  assert.match(css, /repeating-linear-gradient\(135deg/);
  assert.ok(!/backdrop-filter|background-attachment/.test(css));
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
  for (const id of ['xmb', 'liquidglass']) {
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
