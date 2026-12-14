// Regression tests for user-controlled settings that can create navigation targets or CSS themes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = process.env.AP_SRC || new URL('..', import.meta.url).pathname;
const ctx = { console, URL };
ctx.self = ctx;
vm.createContext(ctx);
for (const f of ['src/core/ap.js', 'src/core/themes.js', 'src/core/components.js', 'src/core/settings.js']) {
  vm.runInContext(fs.readFileSync(`${SRC}/${f}`, 'utf8'), ctx, { filename: f });
}
const AP = ctx.AP;

test('custom links reject executable and malformed schemes', () => {
  for (const value of ['javascript:alert(1)', 'data:text/html,hi', 'file:///etc/passwd', '//evil.example/path', 'https://bad host']) {
    assert.equal(AP.cleanUrl(value), null, value);
  }
});

test('custom links preserve relative AIS paths and explicit HTTP(S) URLs', () => {
  assert.equal(AP.cleanUrl('/auth/posta/slozka.pl?lang=sk'), '/auth/posta/slozka.pl?lang=sk');
  assert.equal(AP.cleanUrl('https://example.org/path'), 'https://example.org/path');
  assert.equal(AP.cleanUrl('example.org/path'), 'https://example.org/path');
});

test('invalid imported themes are rejected and user CSS is bounded/sanitized', () => {
  assert.equal(AP.validateTheme({ name: 'broken', colors: { dark: {}, light: {} } }), null);
  const palette = Object.fromEntries(AP.PALETTE_KEYS.map((k) => [k, '#112233']));
  const theme = AP.validateTheme({
    name: '<img src=x onerror=alert(1)>',
    colors: { dark: palette, light: palette },
    css: '@import url(https://evil.example/x.css); .x { background: url(https://evil.example/a.png); color: red; }'
  });
  assert.ok(theme);
  assert.ok(!theme.css.includes('@import'));
  assert.ok(!theme.css.includes('https://evil.example'));
  assert.ok(!theme.name.includes('<'));
});

test('component CSS is capped and strips script-like CSS constructs', () => {
  const clean = AP.sanitizeCss('a{background:url(https://evil.example/x);x:expression(alert(1));y:javascript:alert(1)}' + 'x'.repeat(30000), 120);
  assert.ok(clean.length <= 120);
  assert.ok(!/https:\/\/evil|expression\s*\(|javascript\s*:/i.test(clean));
});
