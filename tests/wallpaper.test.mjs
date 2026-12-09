// Node tests for per-mode wallpapers and the contrast-driven palette choice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = process.env.AP_SRC || new URL('..', import.meta.url).pathname;
const ctx = { console };
ctx.self = ctx;
vm.createContext(ctx);
for (const f of ['src/core/ap.js', 'src/core/themes.js', 'src/core/components.js', 'src/core/settings.js']) {
  vm.runInContext(fs.readFileSync(`${SRC}/${f}`, 'utf8'), ctx, { filename: f });
}
const AP = ctx.AP;
const IMG = 'data:image/webp;base64,AAAA';

test('slots are independent and null dim falls back to the default', () => {
  const p = AP.normalizeProfile({ background: { light: { dataUrl: IMG, dim: null, stats: { lo: '#000000', hi: '#FFFFFF' } }, dark: {} } });
  assert.equal(p.background.light.dim, 55);
  assert.deepEqual({ ...p.background.light.stats }, { lo: '#000000', hi: '#ffffff' });
  assert.equal(p.background.dark.dataUrl, '');
  assert.equal(p.background.dark.stats, null);
});

const S = (theme, mode) => AP.normalize({ theme, mode });
const slot = (lo, hi, dim = 20) => ({ dataUrl: IMG, dim, tint: '', stats: { lo, hi } });

test('a light picture in light mode keeps the light palette', () => {
  const c = AP.computeWithWallpaper(S('classic', 'light'), () => slot('#d8d8d8', '#ffffff'));
  assert.equal(c.mode, 'light');
  assert.ok(!c.wallpaperFlipped);
  assert.ok(c.wallpaperContrast >= AP.WALLPAPER_MIN);
});

test('a dark picture in light mode switches to the dark palette', () => {
  const c = AP.computeWithWallpaper(S('classic', 'light'), () => slot('#050505', '#2a2a2a'));
  assert.equal(c.mode, 'dark');
  assert.equal(c.baseMode, 'light');
  assert.equal(c.wallpaperFlipped, true);
  assert.ok(c.wallpaperContrast >= AP.WALLPAPER_MIN, String(c.wallpaperContrast));
});

test('a bright picture in dark mode switches to the light palette', () => {
  const c = AP.computeWithWallpaper(S('minimal', 'dark'), () => slot('#e0e0e0', '#ffffff'));
  assert.equal(c.mode, 'light');
  assert.equal(c.baseMode, 'dark');
});

test('each mode reads its own slot', () => {
  const seen = [];
  AP.computeWithWallpaper(S('classic', 'dark'), (m) => { seen.push(m); return null; });
  assert.deepEqual(seen, ['dark']);
});

test('fixed-mode and skinless themes never switch', () => {
  for (const th of ['crt', 'console06', 'frosted', 'none']) {
    const c = AP.computeWithWallpaper(S(th, 'light'), () => slot('#000000', '#ffffff'));
    assert.ok(!c.wallpaperFlipped, th);
  }
});

test('no picture or no measurements leaves the theme alone', () => {
  const c = AP.computeWithWallpaper(S('classic', 'light'), () => ({ dataUrl: IMG, dim: 0, tint: '', stats: null }));
  assert.equal(c.mode, 'light');
  assert.equal(c.wallpaperContrast, null);
});

test('wallpapers go to general themes and the glass fun themes only', () => {
  const allowed = (th) => AP.compute(S(th, 'light')).allowsWallpaper;
  for (const th of ['classic', 'minimal', 'cloudcity', 'frosted']) assert.ok(allowed(th), th);
  for (const th of ['none', 'nostalgia', 'crt', 'console06', 'osy', 'retro95']) assert.ok(!allowed(th), th);
});

test('Cloud City has both modes and a dark picture switches it to Dark Aero', () => {
  assert.equal(AP.compute(S('cloudcity', 'dark')).mode, 'dark');
  assert.equal(AP.compute(S('cloudcity', 'dark')).fixedMode, false);
  assert.equal(AP.compute(S('frosted', 'dark')).fixedMode, true);
  const c = AP.computeWithWallpaper(S('cloudcity', 'light'), () => slot('#050505', '#2a2a2a'));
  assert.equal(c.mode, 'dark');
  assert.equal(c.wallpaperFlipped, true);
});
