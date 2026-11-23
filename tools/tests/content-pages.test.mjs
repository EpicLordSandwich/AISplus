import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const content = readFileSync('content.js', 'utf8');
const body = (name) => {
  const m = new RegExp('function ' + name + '\\(\\) \\{([\\s\\S]*?)\\n  \\}').exec(content);
  assert.ok(m, 'chýba funkcia ' + name);
  return m[1];
};

test('náhľady pošty, úloh a rozvrhu sú len na domovskej stránke', () => {
  const anchor = body('homeAnchor');
  assert.match(anchor, /getElementById\('menitko'\)/);
  assert.doesNotMatch(anchor, /mainpage/);
});

test('téma s pevným režimom skryje prepínač v hlavičke', () => {
  assert.match(content, /modeBtn\.hidden = !!\(BU\.THEMES\[S\.theme\] && BU\.THEMES\[S\.theme\]\.mode\)/);
  assert.match(content, /if \(BU\.THEMES\[S\.theme\] && BU\.THEMES\[S\.theme\]\.mode\) return;/);
});

test('vlastné odkazy v lište sa na prihlasovacej stránke skryjú', () => {
  assert.match(content, /function isLoginPage\(\)/);
  assert.match(body('linksBar'), /isLoginPage\(\)/);
});

test('karty používajú vlastnú minimalizáciu namiesto nefunkčných AIS ovládacích prvkov', () => {
  assert.match(content, /function setupCardControls\(card, head, index\)/);
  assert.match(content, /setupCardControls\(card, head, index\)/);
  assert.match(content, /\.menusectionclose, \.menusectionsetup, \.menusectiondown, \.sekce-drive/);
  assert.match(content, /bu-legacy-ctl/);
  assert.match(content, /CARD_MIN_KEY = 'bu:card-min'/);
  assert.match(content, /card\.dataset\.buMin = '1'/);
  assert.match(content, /card\.classList\.toggle\('bu-card-min', min\)/);
  assert.match(content, /e\.preventDefault\(\); e\.stopPropagation\(\)/);
  const css = readFileSync('base.css', 'utf8');
  assert.match(css, /\.bu-card \.bu-legacy-ctl \{ display: none !important/);
  assert.match(css, /\.bu-card-head > \.bu-card-actions/);
  assert.match(css, /\.bu-card\[data-bu-min="1"\] \.bu-card-head/);
});

test('téma none vypne skin, ale funkcie (pošta, rozvrh) zostanú', () => {
  assert.match(content, /function markNone\(\)/);
  assert.match(content, /const skinless = S\.theme === 'none';/);
  assert.match(content, /if \(skinless\) \{\s*setOff\(true\);\s*markNone\(\);/);
  assert.doesNotMatch(content, /offNow\(\).*S\.theme === 'none'/);
  const css = readFileSync('base.css', 'utf8');
  assert.match(css, /html\[data-bu-skin="none"\]/);
  assert.match(css, /html\[data-bu-skin="none"\] #bu-ctl/);
});

test('Palette 2.0: kategórie, prefixy a všetky zdroje', () => {
  assert.match(content, /BU\.ACTIONS\.forEach\(\(a\) => out\.push\(\{ label: a\.name, action: a\.id/);
  assert.match(content, /mailState\.items \|\| \[\]\)\.forEach/);
  assert.match(content, /if \(schedData\) schedData\.events/);
  assert.match(content, /recentLinks\(\)\.forEach\(\(href\)/);
  assert.match(content, /raw\.startsWith\('>'\) \? '>' : raw\.startsWith\('#'\) \? '#' : ''/);
  assert.match(content, /pref === '>' \? it\.kind === 'action' : pref === '#' \? it\.kind === 'recent'/);
  assert.match(content, /bu-pal-group/);
  assert.match(content, /it\.kind === 'action'\) runAction\(it\.action\)/);
});

test('guest stránka, export rozvrhu a vlastné logo', () => {
  assert.match(content, /function updateGuestFlag\(\)/);
  assert.match(content, /BU\.notif\.isGuestPage\(pagePath\(\)\) && !loggedIn/);
  assert.match(content, /runLightContentPass\(\) \{ updateGuestFlag\(\)/);
  assert.match(content, /BU\.schedule\.eventsToCsv\(data\.events, from\)/);
  assert.match(content, /BU\.schedule\.eventsToIcs\(data\.events, from\)/);
  assert.ok(content.includes('const src = (S.customLogo'));
  const css = readFileSync('base.css', 'utf8');
  assert.match(css, /#bu-schedule \.bu-sched-event[\s\S]{0,240}background-color: var\(--bg\) !important/);
  assert.match(css, /html\[data-bu-guest\]:not\(\[data-bu-off\]\) #header a\[href\*="\/auth\/posta"\]/);
  assert.match(css, /@media print/);
  assert.match(css, /--badge-color, var\(--warn\)/);
  assert.match(css, /img\.bu-logo-ais[\s\S]{0,120}height: 40px !important/);
});

test('demo režim prepisuje aj skutočnú fotku v hlavičke', () => {
  assert.match(content, /function avatarCandidates\(\)/);
  assert.match(content, /if \(demo && ownPlace\) return true;/);
  assert.match(content, /BU\.demo\.profile\.avatar/);
});
