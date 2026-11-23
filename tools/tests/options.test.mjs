import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('options.html', 'utf8');
const css = readFileSync('options.css', 'utf8');
const js = readFileSync('options.js', 'utf8');
const popup = readFileSync('popup.html', 'utf8');
const base = readFileSync('base.css', 'utf8');
const content = readFileSync('content.js', 'utf8');

test('options.css má @charset na prvom riadku', () => {
  assert.equal(css.split('\n')[0], '@charset "UTF-8";');
  assert.ok(!/^\s*section h2\s*\{\s*text-align:\s*center/is.test(css));
});

test('HTML nemá inline štýly ani chýbajúcu ikonu', () => {
  assert.equal(/\sstyle\s*=/.test(html), false);
  assert.equal(/\sstyle\s*=/.test(popup), false);
  assert.equal(/<style\b/.test(popup), false);
  assert.equal(/icon48\.png/.test(html + css + js + popup), false);
});

test('navigácia zodpovedá panelom', () => {
  const nav = html.slice(html.indexOf('<nav class="nav"'), html.indexOf('</nav>'));
  const links = [...nav.matchAll(/<a href="#([\w-]+)"/g)].map((m) => m[1]);
  const panels = [...html.matchAll(/<section class="panel" id="([\w-]+)"/g)].map((m) => m[1]);
  assert.ok(links.length >= 5);
  assert.deepEqual([...links].sort(), [...panels].sort());
});

test('všetky ovládacie prvky používajú v JS existujúce ID', () => {
  for (const id of [
    'masterSwitch', 'mode', 'store', 'accent', 'link', 'radius', 'fontSel', 'fontCustom',
    'hideOperinfo', 'aisLogo', 'mailPreview', 'schedulePreview', 'scheduleView', 'schedView', 'schedGroups',
    'todoPreview', 'links', 'addLink', 'nick', 'pic', 'avUrl', 'avUpload', 'avOrig',
    'colorblindSel', 'snippets', 'addSnippet', 'experimentalOn', 'exportCfg', 'importCfg',
    'importTheme', 'copyDiag', 'reset', 'toast',
    'partTop', 'partCard', 'partBtn', 'partField', 'partTable', 'partMenu', 'resetParts',
    'keybinds', 'addKeybind', 'resetKeybinds', 'keybindStatus',
    'demoOn', 'demoBanner', 'demoName', 'demoCounts', 'demoAvatar',
    'customThemeCard', 'copyThemePrompt', 'toggleThemeExample', 'themeExample',
    'badgeHighlight', 'pickLogo', 'clearLogo', 'logoFile', 'logoPreview',
  ]) assert.ok(html.includes('id="' + id + '"'), 'chýba ID ' + id);

  assert.match(js, /if \(\$\('copyThemePrompt'\)\) \$\('copyThemePrompt'\)\.onclick = copyThemePrompt/);
  assert.match(js, /toggleThemeExample.*pre\.hidden/s);
  assert.match(html, /\[data-bu-theme="c-moja"\]\[data-bu-mode\]:not\(\[data-bu-off\]\)/);
  assert.match(html, /id="badgeHighlight"/);
  assert.match(js, /badgeHighlight.*onchange/s);
  assert.match(js, /customLogo: dataUrl/);
  assert.match(js, /id === .bios./);
});

test('demo režim je v hraničnom režime gated a je len lokálny', () => {
  assert.match(html, /Fungujú len pri zapnutom Demo režime/);
  assert.match(html, /platí len pri Demo režime/);
  assert.match(content, /function devGate\(\)/);
  assert.match(content, /if \(!devGate\(\)\) return;/);
  assert.match(content, /Demo: on/);
  assert.ok(!/notifcore\.js/.test(content), 'chybová správa už odkazuje na text-utils.js');
  const i18n = readFileSync('themes.js', 'utf8');
  assert.ok(!/Diagnostika: Ctrl\+Shift\+U|Diagnostics: Ctrl\+Shift\+U/.test(i18n));
});

test('AI prompt je opravený a dostupný z nastavení', () => {
  const prompt = readFileSync('PROMPT-vlastna-tema-pre-pouzivatela.md', 'utf8');
  assert.match(html, /id="copyAiPrompt"/);
  assert.match(js, /copyAiPrompt.*getURL|getURL\('PROMPT-vlastna-tema-pre-pouzivatela\.md'\)/);
  assert.match(prompt, /Nastavenia → Pokročilé → Zálohovanie a zdieľanie → Importovať tému…/);
  assert.ok(!/Nastavenia → Vzhľad → Témy → Importovať tému/.test(prompt));
  assert.match(prompt, /data-bu-top\|card\|btn\|field\|table\|menu/);
  assert.match(prompt, /--logo-filter/);
  assert.match(prompt, /60 000 znakov/);
  assert.match(prompt, /7 KB/);
  assert.match(prompt, /[Ii]mportované témy \(`c-…`\) nemajú vlastnú CSS vrstvu/);
});

test('Pomocník má všetky sekcie a odkazuje na existujúce panely', () => {
  const help = html.slice(html.indexOf('id="pomocnik"'), html.indexOf('id="nebezpecna"'));
  const topics = [...help.matchAll(/<summary>([^<]+)<\/summary>/g)].map((m) => m[1]);
  assert.equal(topics.length, 17, topics.join(', '));
  assert.ok(topics.includes('Vlastná téma cez AI'));
  assert.ok(topics.includes('Riešenie problémov'));
  const panels = [...html.matchAll(/<section class="panel" id="([\w-]+)"/g)].map((m) => m[1]);
  for (const m of html.matchAll(/href="#([\w-]+)"/g)) assert.ok(panels.includes(m[1]), 'neznámy panel ' + m[1]);
});

test('dispatcher skratiek je jediný a používa spoločný debounce', () => {
  assert.match(content, /function runAction\(action\)/);
  assert.match(content, /BU\.comboFromEvent\(e\)/);
  assert.match(content, /e\.repeat \|\| e\.isComposing/);
  assert.equal((content.match(/document\.addEventListener\('keydown', \(e\) => \{/g) || []).length, 1, 'jeden dispatcher');
  assert.ok(!/e\.code === 'KeyU'/.test(content), 'starý ručný handler chýba');
});

test('šablóna používa triedy z CSS a responzívnu mriežku tém', () => {
  for (const cls of ['setting-row', 'setting-info', 'field-grid', 'field-row', 'card', 'grid-themes', 'nav', 'panel', 'save-status', 'popup']) {
    assert.ok(css.includes('.' + cls), 'CSS chýba trieda ' + cls);
  }
  assert.ok(css.includes('repeat(auto-fill, minmax(180px, 1fr))'));
  assert.ok(css.includes('prefers-reduced-motion'));
  assert.ok(css.includes(':focus-visible'));
  assert.ok(css.includes(':disabled'));
  assert.ok(js.includes('hashchange'));
  assert.ok(js.includes('addEventListener(\'input\''));
});

test('mriežka rozvrhu používa premenné a vlastný scroll kontajner', () => {
  assert.ok(base.includes('--hour-w'));
  assert.ok(base.includes('--sched-pred'));
  assert.ok(base.includes('--sched-cvic'));
  assert.ok(base.includes('.bu-grid-scroll { overflow-x: auto'));
  assert.ok(base.includes('max-width: 700px'));
});

test('texty predvolených hodnôt zodpovedajú DEFAULTS', () => {
  assert.equal(/Všetky predvolene zapnuté/.test(html), false);
  assert.equal(/ne nahraný|zelena/.test(html + js), false);
});
