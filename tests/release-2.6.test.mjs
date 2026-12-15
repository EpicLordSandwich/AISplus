// Regression checks for the 2.6.0 stabilisation fixes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read } from './helpers/core.mjs';

test('sign-in follows the AIS header flag and falls back to /auth/ only while it is missing', () => {
  const page = read('src/content/page.js');
  assert.match(page, /#header \.info\[data-a\]/);
  assert.match(page, /if \(info\) return info\.getAttribute\('data-a'\) === '1';/);
  assert.match(page, /return AP\.text\.isAuthPage\(this\.path\);/);
});

test('DOM changes re-apply the theme only when sign-in or dashboard state changes', () => {
  const page = read('src/content/page.js');
  assert.match(page, /if \(context !== lastContext\) \{ lastContext = context; apply\(\); return; \}/);
  // The boot cache never flashes a translucent card colour onto a detail page.
  assert.match(page, /if \(cached\.baseCardBg\) cached\.vars\['--card-bg'\] = cached\.baseCardBg;/);
});

test('theme editor drops a stale per-theme variant and rolls back the wallpaper on a failed save', () => {
  const editor = read('src/content/theme-editor.js');
  assert.match(editor, /else if \(selected\) delete themeVariants\[id\];/);
  assert.match(editor, /const previousProfile = clone\(page\.profile\);/);
  assert.match(editor, /page\.profile = await AP\.saveProfile\(previousProfile\);/);
});

test('native card catalog and hidden cards are kept per AIS host', () => {
  const cards = read('src/content/cards.js');
  const options = read('options/options.js');
  assert.match(cards, /CARD_CATALOG_KEY = 'ais:home-cards:' \+ location\.hostname/);
  assert.match(cards, /hidden\.has\(hostCardId\(card\.id\)\) \|\| hidden\.has\(card\.id\)/);
  assert.match(options, /CARD_CATALOG_PREFIX = 'ais:home-cards:'/);
});

test('avatar and icon uploads check the file signature instead of File.type', () => {
  const options = read('options/options.js');
  assert.doesNotMatch(options, /\/\^image\\\/\/\.test\(file\.type\)/);
  assert.doesNotMatch(options, /ICON_TYPES\.test\(file\.type\)/);
  assert.match(options, /AP\.imageMime\(file, \{ svg: true \}\)/);
  assert.match(options, /AP\.imageMime\(file\)\.catch/);
});

test('the glass rules exist once, with the blur taken from the quality level', () => {
  const css = read('src/styles/base.css');
  assert.equal((css.match(/--ap-glass-blur: blur\(6px\)/g) || []).length, 1);
  assert.doesNotMatch(css, /audit fixes/);
});

test('wallpapers stay under the 2 MB a CSS custom property can carry in Chromium', () => {
  const themes = read('src/core/themes.js');
  const page = read('src/content/page.js');
  assert.match(themes, /WALLPAPER_MAX_DATA_URL = 1900000/);
  assert.match(page, /AP\.wallpaperFits\(wall\.dataUrl\)/);
  // The wallpaper is for the dashboard only; there is no all-pages option any more.
  assert.match(page, /const backgroundScope = isHomeDashboard\(path\);/);
  assert.doesNotMatch(read('options/options.html'), /id="bgScope"/);
});

test('the mode button uses the same SVG icons on AIS pages and in settings', () => {
  assert.match(read('src/core/ap.js'), /const MODE_ICONS = \{/);
  assert.match(read('src/content/ui.js'), /sun: AP\.MODE_ICONS\.sun/);
  assert.match(read('options/options.js'), /AP\.MODE_ICONS\[name\]/);
  assert.doesNotMatch(read('options/options.html'), /☾|☀/);
});

test('home panels are managed only in the layout editor, not duplicated in optional features', () => {
  const html = read('options/options.html');
  const optional = (html.match(/<section\b[^>]*id="volitelne"[\s\S]*?<\/section>/) || [''])[0];
  for (const key of ['today', 'mail', 'schedule', 'todo', 'pomodoro']) assert.doesNotMatch(optional, new RegExp('data-optional-setting="' + key + '"'));
});

test('demo mode respects the widgets the user removed, and their own name and photo', () => {
  for (const file of ['mail', 'todo', 'pomodoro', 'schedule-panel']) assert.doesNotMatch(read('src/content/' + file + '.js'), /\|\| p(age)?\.demo\)/, file);
  const header = read('src/content/header.js');
  assert.match(header, /const shown = page\.profile\.nick \|\| \(page\.demo \? AP\.demo\.profile\.name : ''\);/);
  assert.match(header, /const src = ownPhoto \|\| \(page\.demo \? AP\.demo\.profile\.avatar : ''\);/);
  assert.doesNotMatch(read('src/content/today.js'), /'DEMO'/);
});

test('settings: Ctrl+Z / Ctrl+Y work after clicking a control, AIS search and help are hidden by default', () => {
  const options = read('options/options.js');
  assert.match(options, /const redo = key === 'y' \|\| \(key === 'z' && event\.shiftKey\);/);
  assert.match(read('src/core/settings.js'), /hideCrumbButtons: true/);
  assert.match(read('options/options.html'), /placeholder="napr\. Akademik"/);
});
