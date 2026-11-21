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
