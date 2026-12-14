import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('theme helper offers a structure copy action and AI prompt requires an upload-ready ZIP', () => {
  const html = read('options/options.html');
  const js = read('options/options.js');
  const prompt = read('docs/theme-prompt.md');
  const template = read('docs/theme-template.md');
  assert.match(html, /id="copyThemeStructure"/);
  assert.match(js, /copyThemeStructure/);
  assert.match(prompt, /hotový ZIP súbor/);
  assert.match(prompt, /koreňovom priečinku archívu/);
  assert.match(template, /## theme\.json/);
  assert.match(template, /## theme\.css/);
});

test('resetting the theme editor draft drops custom component overrides and restores defaults', () => {
  const js = read('options/options.js');
  assert.match(js, /tokens\[mode\] = defaultThemeTokens\(palette\)/);
  assert.match(js, /THEME_PREVIEW_KEY = 'ap:theme-preview'/);
  assert.match(js, /publishThemePreview\(\)/);
  const page = read('src/content/page.js');
  assert.match(page, /changes\[THEME_PREVIEW_KEY\]/);
  assert.ok(page.includes('if (page.themePreview)'));
  assert.match(js, /radius: 12,[\s\S]*font: '', colors, tokens, css: ''/);
});

test('document server landing page is included in prerender rules', () => {
  const preload = read('src/content/preload.js');
  assert.match(preload, /\/auth\/dok_server\/index\.pl\?lang=sk/);
  assert.match(preload, /eagerness: 'immediate'/);
});
