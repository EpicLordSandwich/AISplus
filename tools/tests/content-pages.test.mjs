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
