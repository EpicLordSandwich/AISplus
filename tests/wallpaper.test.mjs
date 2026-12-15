// Node tests for per-mode wallpapers and the contrast-driven palette choice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore, read } from './helpers/core.mjs';

const AP = loadCore();
const IMG = 'data:image/webp;base64,AAAA';

test('slots are independent and null dim falls back to the default', () => {
  const p = AP.normalizeProfile({ background: { light: { dataUrl: IMG, dim: null, stats: { lo: '#000000', hi: '#FFFFFF' } }, dark: {} } });
  assert.equal(p.background.light.dim, 22);
  assert.deepEqual({ ...p.background.light.stats }, { lo: '#000000', hi: '#ffffff' });
  assert.equal(p.background.dark.dataUrl, '');
  assert.equal(p.background.dark.stats, null);
});

const S = (theme, mode) => AP.normalize({ theme, mode });
const slot = (lo, hi, dim = 20, tint = '') => ({ dataUrl: IMG, dim, tint, stats: { lo, hi } });

test('the picked mode is always the mode shown, whatever the picture', () => {
  for (const [theme, mode, lo, hi] of [['classic', 'light', '#050505', '#2a2a2a'], ['minimal', 'dark', '#e0e0e0', '#ffffff'], ['cloudcity', 'light', '#000000', '#111111']]) {
    const c = AP.computeWithWallpaper(S(theme, mode), () => slot(lo, hi));
    assert.equal(c.mode, mode, theme);
    assert.ok(c.wallpaper, theme);
  }
});

test('a saved dim is kept as it is, including values the old default used', () => {
  // 55 % was once the default, but it is also a value the settings page recommends, so it must never be rewritten.
  for (const dim of [0, 22, 55, 63, 90]) {
    const p = AP.normalizeProfile({ background: { light: { dataUrl: IMG, dim }, dark: {} } });
    assert.equal(p.background.light.dim, dim);
  }
  assert.equal(AP.normalizeProfile({ background: { light: { dataUrl: IMG }, dark: {} } }).background.light.dim, 22);
});

test('each mode reads its own slot', () => {
  const seen = [];
  AP.computeWithWallpaper(S('classic', 'dark'), (m) => { seen.push(m); return null; });
  assert.deepEqual(seen, ['dark']);
});

test('advice: readable now, readable from some dim, or not with this tint', () => {
  const light = AP.compute(S('classic', 'light'));
  const bright = AP.wallpaperAdvice(light, slot('#d8d8d8', '#ffffff'));
  assert.ok(bright.ok);
  const dark = AP.wallpaperAdvice(light, slot('#050505', '#2a2a2a', 0));
  assert.ok(!dark.ok);
  assert.ok(dark.needDim > 0 && dark.needDim <= 90, String(dark.needDim));
  assert.ok(AP.wallpaperContrast(light, slot('#050505', '#2a2a2a'), dark.needDim) >= AP.WALLPAPER_MIN);
  assert.ok(AP.wallpaperContrast(light, slot('#050505', '#2a2a2a'), dark.needDim - 1) < AP.WALLPAPER_MIN);
  // A white tint in dark mode: no dim helps, and the theme colour is the way out.
  const white = AP.wallpaperAdvice(AP.compute(S('classic', 'dark')), slot('#d0c4dc', '#f8eefa', 40, '#ffffff'));
  assert.equal(white.needDim, null);
  assert.equal(white.tintOk, false);
});

test('the average colour is used when it was measured', () => {
  const c = AP.compute(S('classic', 'light'));
  const s1 = slot('#000000', '#ffffff', 0);
  const withMean = Object.assign({}, s1, { stats: { lo: '#000000', hi: '#ffffff', mean: '#f0f0f0' } });
  assert.ok(AP.wallpaperContrast(c, withMean) > AP.wallpaperContrast(c, s1));
});

test('no picture or no measurements gives no advice', () => {
  const c = AP.compute(S('classic', 'light'));
  assert.equal(AP.wallpaperAdvice(c, { dataUrl: IMG, dim: 0, tint: '', stats: null }), null);
});

test('wallpapers go to general themes and the glass fun themes only', () => {
  const allowed = (th) => AP.compute(S(th, 'light')).allowsWallpaper;
  for (const th of ['classic', 'minimal', 'cloudcity']) assert.ok(allowed(th), th);
  for (const th of ['none', 'nostalgia', 'crt', 'console06', 'osy', 'retro95']) assert.ok(!allowed(th), th);
});

test('Cloud City has both modes', () => {
  assert.equal(AP.compute(S('cloudcity', 'dark')).mode, 'dark');
  assert.equal(AP.compute(S('cloudcity', 'dark')).fixedMode, false);
  assert.equal(AP.compute(S('crt', 'light')).fixedMode, true);
});

test('background upload goes through the shared validator, which keeps 4K sharpness', () => {
  const options = read('options/options.js');
  const themes = read('src/core/themes.js');
  const manifest = JSON.parse(read('manifest.json'));
  const block = options.match(/async function encodeBackground\(file\) \{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(block, /return AP\.prepareWallpaper\(file\)/);
  assert.match(themes, /WALLPAPER_MAX_EDGE = 3840/);
  assert.match(themes, /file\.size > 20 \* 1024 \* 1024/);
  assert.ok(manifest.permissions.includes('unlimitedStorage'));
});

test('image type comes from the file signature, not File.type', async () => {
  const AP = loadCore(undefined, { TextDecoder });
  const file = (bytes, type = '') => new Blob([new Uint8Array(bytes)], { type });
  assert.equal(await AP.imageMime(file([0xff, 0xd8, 0xff, 0xe0, 0, 0]), ''), 'image/jpeg');
  assert.equal(await AP.imageMime(file([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 'application/octet-stream')), 'image/png');
  assert.equal(await AP.imageMime(file([...Buffer.from('GIF89a')])), 'image/gif');
  const svg = file([...Buffer.from('<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg"></svg>')]);
  await assert.rejects(AP.imageMime(svg), /unsupported-image-type/);
  assert.equal(await AP.imageMime(svg, { svg: true }), 'image/svg+xml');
  await assert.rejects(AP.imageMime(file([...Buffer.from('hello')]), { svg: true }), /unsupported-image-type/);
  await assert.rejects(AP.imageMime(file([])), /empty-image/);
});
