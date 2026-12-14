import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const SRC = new URL('..', import.meta.url).pathname;
const ctx = { console }; ctx.self = ctx; vm.createContext(ctx);
for (const f of ['src/core/ap.js', 'src/core/themes.js', 'src/core/components.js', 'src/core/settings.js']) {
  vm.runInContext(fs.readFileSync(`${SRC}/${f}`, 'utf8'), ctx, { filename: f });
}

test('counter colours are valid and custom colour reaches every built-in theme', () => {
  const AP = ctx.AP;
  const luminance = (hex) => {
    const rgb = hex.slice(1).match(/../g).map((v) => parseInt(v, 16) / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
  };
  const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  for (const id of Object.keys(AP.THEMES)) {
    for (const badgeColor of ['off', 'accent', 'warn', 'crit', 'custom']) {
      const state = AP.normalize({ theme: id, ui: { badgeColor, badgeCustomColor: '#12abef' } });
      const computed = AP.compute(state);
      assert.ok(/^#[0-9a-f]{6}$/i.test(computed.vars['--badge']), `${id}/${badgeColor}: background`);
      assert.ok(/^#[0-9a-f]{6}$/i.test(computed.vars['--on-badge']), `${id}/${badgeColor}: text`);
      assert.ok(contrast(computed.vars['--badge'], computed.vars['--on-badge']) >= 4.5, `${id}/${badgeColor}: contrast`);
      if (badgeColor === 'custom') assert.equal(computed.vars['--badge'], '#12abef', id);
    }
  }
  const css = fs.readFileSync(`${SRC}/build/ais-plus.css`, 'utf8');
  const page = fs.readFileSync(`${SRC}/src/content/page.js`, 'utf8');
  assert.match(page, /data-ap-badge-override/);
  assert.match(css, /data-ap-badge-override\] \{ --badge-bg: var\(--badge\).*--badge-fg: var\(--on-badge\)/);
});

test('amber terminal is visually distinct from green CRT', () => {
  const css = fs.readFileSync(`${SRC}/build/ais-plus.css`, 'utf8');
  const themes = fs.readFileSync(`${SRC}/src/core/themes.js`, 'utf8');
  const amberSection = css.slice(css.indexOf('/* Jantárový terminál is a warm matte console'));
  assert.match(amberSection, /data-ap-theme="amber"\]\[?[^\n]*::after/);
  assert.match(amberSection, /text-shadow: none !important/);
  assert.match(themes, /Teplý monochromatický terminál bez CRT riadkovania/);
});


test('Gruvbox provides a paired light/dark palette with readable semantic roles', () => {
  const AP = ctx.AP;
  const theme = AP.THEMES.gruvbox;
  assert.ok(theme, 'built-in Gruvbox theme exists');
  assert.equal(theme.group, 'general', 'Gruvbox is available without unlocking fun themes');
  assert.equal(theme.mode, undefined, 'both modes remain selectable');
  assert.equal(theme.dark.bg, '#282828');
  assert.equal(theme.dark.text, '#ebdbb2');
  assert.equal(theme.dark.warn, '#fabd2f');
  assert.equal(theme.light.bg, '#fbf1c7');
  assert.equal(theme.light.text, '#3c3836');
  const darkState = AP.compute(AP.normalize({ theme: 'gruvbox', mode: 'dark' }));
  const lightState = AP.compute(AP.normalize({ theme: 'gruvbox', mode: 'light' }));
  assert.equal(darkState.mode, 'dark');
  assert.equal(lightState.mode, 'light');
  assert.equal(darkState.fixedMode, false);
  assert.equal(darkState.locked, false);
  assert.equal(darkState.allowsWallpaper, true);

  const options = fs.readFileSync(`${SRC}/options/options.js`, 'utf8');
  assert.match(options, /if \(!theme\.mode && theme\.light && theme\.dark\)/, 'picker previews both palettes for every dual-mode theme');

  const luminance = (hex) => {
    const rgb = hex.slice(1).match(/../g).map((v) => parseInt(v, 16) / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
  };
  const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  for (const mode of ['light', 'dark']) {
    const p = theme[mode];
    for (const key of ['bg', 'bg2', 'bg3']) {
      assert.ok(contrast(p.text, p[key]) >= 4.5, `${mode} text/${key}`);
      assert.ok(contrast(p.muted, p[key]) >= 4.5, `${mode} muted/${key}`);
      assert.ok(contrast(p.link, p[key]) >= 4.5, `${mode} link/${key}`);
    }
    for (const key of ['bg', 'bg2']) {
      for (const role of ['info', 'warn', 'crit']) assert.ok(contrast(p[role], p[key]) >= 4.5, `${mode} ${role}/${key}`);
      assert.ok(contrast(p.accent, p[key]) >= 3, `${mode} accent/${key}`);
    }
  }
});
