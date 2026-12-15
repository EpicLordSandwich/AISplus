import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore, read } from './helpers/core.mjs';

const AP = loadCore();

function palette(fill) { return Object.fromEntries(AP.PALETTE_KEYS.map((key) => [key, fill])); }

test('notification blocks normalise to supported unique ids and can be intentionally empty', () => {
  const defaults = AP.normalize(null);
  assert.deepEqual(Array.from(defaults.ui.notificationBlocks), ['alerts', 'schedule', 'tasks']);
  const saved = AP.normalize({ ui: { notificationBlocks: ['mail', 'tasks', 'mail', 'unknown', 'schedule'] } });
  assert.deepEqual(Array.from(saved.ui.notificationBlocks), ['mail', 'tasks', 'schedule']);
  const none = AP.normalize({ ui: { notificationBlocks: [] } });
  assert.deepEqual(Array.from(none.ui.notificationBlocks), []);
});

test('notice visibility setting is validated and defaults to showing all notices', () => {
  assert.equal(AP.normalize(null).ui.noticesVisibility, 'show');
  assert.equal(AP.normalize({ ui: { noticesVisibility: 'hide-warnings' } }).ui.noticesVisibility, 'hide-warnings');
  assert.equal(AP.normalize({ ui: { noticesVisibility: 'hide-all' } }).ui.noticesVisibility, 'hide-all');
  assert.equal(AP.normalize({ ui: { noticesVisibility: 'unexpected' } }).ui.noticesVisibility, 'show');
  const page = read('src/content/page.js');
  const css = read('src/styles/base.css');
  assert.match(page, /data-ap-notices.*S\.ui\.noticesVisibility/);
  assert.match(css, /data-ap-notices=\"hide-all\".*zasadky-container/);
  assert.match(css, /data-ap-notices=\"hide-warnings\".*zasadky-warning/);
  assert.match(css, /:not\(\.zasadky-crit\)/);
  assert.doesNotMatch(read('src/styles/components/notices.css'), /data-ap-notices/); // independent of component style opt-out
  const options = read('options/options.js');
  assert.match(options, /function renderNoticePriorityOptions\(\)/);
  for (const label of ['Kritické oznamy', 'Upozornenia', 'Informačné správy']) assert.ok(options.includes(label), label);
  // Per-kind visibility replaces the old three-way choice; old saved choices carry over.
  assert.deepEqual(Array.from(AP.normalize(null).ui.hiddenNoticeTypes), []);
  assert.deepEqual(Array.from(AP.normalize({ ui: { noticesVisibility: 'hide-warnings' } }).ui.hiddenNoticeTypes), ['warning']);
  assert.deepEqual(Array.from(AP.normalize({ ui: { noticesVisibility: 'hide-all' } }).ui.hiddenNoticeTypes), ['critical', 'warning', 'info']);
  assert.deepEqual(Array.from(AP.normalize({ ui: { hiddenNoticeTypes: ['info', 'bogus', 'info'] } }).ui.hiddenNoticeTypes), ['info']);
  assert.match(css, /data-ap-notices-hidden~="critical"/);
});

test('custom theme validator accepts only whitelisted component tokens and strict hex colours', () => {
  const raw = {
    name: 'Moja téma', radius: 8,
    colors: { light: palette('#eeeeee'), dark: palette('#222222') },
    tokens: {
      light: { 'header-bg': '#123456', 'nav-bg': '#abcdef', 'card-head-fg': '#101010', '__proto__': '#ffffff', bad: 'url(x)' },
      dark: { 'header-bg': '#112233', 'table-hover': '#445566', 'button-fg': 'red' },
    },
  };
  const theme = AP.validateTheme(raw);
  assert.ok(theme);
  assert.equal(theme.tokens.light['header-bg'], '#123456');
  assert.equal(theme.tokens.light['nav-bg'], '#abcdef');
  assert.equal(theme.tokens.dark['table-hover'], '#445566');
  assert.equal(theme.tokens.dark['button-fg'], undefined);
  assert.equal(theme.tokens.light.bad, undefined);
  for (const key of ['surface', 'surface-raised', 'surface-hover', 'heading', 'border-strong', 'chip-bg', 'focus-ring-color', 'ctl-bg', 'ctl-fg', 'ctl-border', 'seg-bg', 'seg-border', 'seg-item-fg', 'button-hover-border', 'accent-soft', 'overlay-bg']) {
    assert.ok(AP.THEME_TOKEN_KEYS.includes(key), `missing theme token: ${key}`);
  }
  assert.equal(Object.hasOwn(theme.tokens.light, '__proto__'), false);
});

test('custom theme typography and radius are not silently overridden by global appearance settings', () => {
  const theme = AP.validateTheme({
    name: 'Moja vlastná', radius: 21, font: 'Georgia, serif',
    colors: { light: palette('#eeeeee'), dark: palette('#222222') },
  });
  const computed = AP.compute(AP.normalize({
    theme: 'c-own', customThemes: { 'c-own': theme },
    custom: { radius: 4, font: 'monospace' },
  }));
  assert.equal(computed.vars['--radius'], '21px');
  assert.equal(computed.font, 'Georgia, serif');
  const options = read('options/options.js');
  assert.match(options, /'--radius': themeDraft\.radius \+ 'px'/);
  assert.match(options, /preview\.style\.fontFamily = themeDraft\.font \|\| 'inherit'/);
});

test('component theme tokens become CSS variables for both modes and badge override remains authoritative', () => {
  const theme = AP.validateTheme({
    name: 'Test',
    colors: { light: palette('#eeeeee'), dark: palette('#222222') },
    tokens: {
      light: { 'header-bg': '#123456', 'nav-bg': '#234567', 'card-bg': '#345678', 'badge-bg': '#456789', 'badge-fg': '#ffffff', surface: '#111111', 'surface-hover': '#222222', 'ctl-bg': '#333333', 'seg-bg': '#444444', 'focus-ring-color': '#555555', 'overlay-bg': '#666666', 'accent-soft': '#777777' },
      dark: { 'header-bg': '#654321', 'nav-bg': '#543210', 'card-bg': '#432109' },
    },
  });
  const customThemes = { 'c-test': theme };
  const light = AP.compute(AP.normalize({ theme: 'c-test', customThemes, mode: 'light' }));
  assert.equal(light.vars['--header-bg'], '#123456');
  assert.equal(light.vars['--nav-bg'], '#234567');
  assert.equal(light.vars['--card-bg'], '#345678');
  assert.equal(light.vars['--surface'], '#111111');
  assert.equal(light.vars['--surface-hover'], '#222222');
  assert.equal(light.vars['--ctl-bg'], '#333333');
  assert.equal(light.vars['--seg-bg'], '#444444');
  assert.equal(light.vars['--focus-ring-color'], '#555555');
  assert.equal(light.vars['--overlay-bg'], '#666666');
  assert.equal(light.vars['--accent-soft'], '#777777');
  const dark = AP.compute(AP.normalize({ theme: 'c-test', customThemes, mode: 'dark' }));
  assert.equal(dark.vars['--header-bg'], '#654321');
  assert.equal(dark.vars['--nav-bg'], '#543210');
  const overridden = AP.compute(AP.normalize({ theme: 'c-test', customThemes, ui: { badgeColor: 'custom', badgeCustomColor: '#aabbcc' } }));
  assert.equal(overridden.vars['--badge-bg'], '#aabbcc');
});

test('settings UI exposes an integrated component theme editor and notification block ordering', () => {
  const html = read('options/options.html');
  const js = read('options/options.js');
  assert.match(html, /id="customThemeEditor"/);
  assert.match(html, /id="customThemeMode"/);
  assert.match(html, /id="customThemePreview"/);
  assert.match(html, /theme-preview-notice is-crit/);
  assert.match(html, /theme-preview-table-head/);
  assert.match(html, /Ukážkový vzhľad rozhrania/);
  assert.match(html, /id="customThemeFont"/);
  assert.match(html, /id="customThemeRadius"/);
  assert.match(html, /id="customThemeContrast"/);
  assert.match(js, /function updateThemePreview\(\)/);
  assert.match(js, /AP\.contrastRatio/);
  assert.match(html, /id="saveCustomTheme"/);
  assert.match(js, /function defaultThemeTokens\(palette\)/);
  assert.match(js, /AP\.THEME_TOKEN_GROUPS/);
  assert.match(js, /function saveThemeDraft\(\)/);
  assert.match(js, /themeDraft\.font = \$\('customThemeFont'\)\.value/);
  assert.match(js, /themeDraft\.radius = Math\.max\(0, Math\.min\(28/);
  assert.match(html, /id="notificationBlockList"/);
  assert.match(js, /function renderNotificationBlocks\(\)/);
  assert.match(js, /notificationBlocks: clean/);
});

test('notification drawer includes optional schedule, task, mail and alert blocks using existing local/AIS data', () => {
  const notifications = read('src/content/notifications.js');
  const settings = read('src/core/settings.js');
  assert.match(settings, /notificationBlocks: \['alerts', 'schedule', 'tasks'\]/);
  for (const id of ['alerts', 'schedule', 'tasks', 'mail']) assert.match(notifications, new RegExp(`render${id[0].toUpperCase()}${id.slice(1)}\\(\\)`));
  assert.match(notifications, /AP\.schedulePanel\.snapshot/);
  assert.match(notifications, /AP\.mailPanel\.snapshot/);
  assert.match(notifications, /chrome\.storage\.local\.get\(taskKey\)/);
  assert.match(notifications, /function blockOrder\(\)/);
  assert.match(notifications, /AP\.normalizeTask/);
});

test('notification shortcut is allowed inside editable controls and the drawer CSS is independent of apPanels opt-out', () => {
  const paletteSource = read('src/content/palette.js');
  const sourceCss = read('src/styles/components/apPanels.css');
  const builtCss = read('build/ais-plus.css');
  assert.match(paletteSource, /kb\.action !== 'toggleNotifications'/);
  assert.match(sourceCss, /:root\[data-ap-ui\] \.ap-notice-overlay/);
  assert.doesNotMatch(sourceCss, /\$ \.ap-notice/);
  assert.match(builtCss, /:root\[data-ap-ui\] \.ap-notice-overlay/);
  assert.doesNotMatch(builtCss, /:root\[data-ap-ui\]:not\(\[data-ap-skip~="apPanels"\]\) \.ap-notice/);
});

test('notification shortcut canonicalises Mod+Shift+P and is not swallowed when notifications are disabled', () => {
  assert.equal(AP.comboFromEvent({ code: 'KeyP', altKey: false, shiftKey: true, ctrlKey: true, metaKey: false }), 'Mod+Shift+P');
  // Untouched 2.5 defaults move to the new ones; a user's own shortcut is kept.
  const upgraded = AP.normalize({ keybinds: [{ id: 'a', combo: 'Alt+Shift+N', action: 'toggleNotifications' }, { id: 'b', combo: 'Alt+Shift+D', action: 'toggleMode' }, { id: 'c', combo: 'Alt+Shift+Q', action: 'palette' }] });
  assert.deepEqual(upgraded.keybinds.map((k) => k.combo), ['Mod+Shift+P', 'Shift+M', 'Alt+Shift+Q']);
  const palette = read('src/content/palette.js');
  assert.match(palette, /kb\.action === 'toggleNotifications' && !page\.S\.ui\.notifications/);
});
