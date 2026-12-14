// The quick links in the breadcrumb are for signed-in pages only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const SRC = new URL('..', import.meta.url).pathname;
const ctx = { console }; ctx.self = ctx; vm.createContext(ctx);
for (const f of ['src/core/ap.js', 'src/core/text.js']) vm.runInContext(fs.readFileSync(`${SRC}/${f}`, 'utf8'), ctx, { filename: f });
const pub = (h, p) => ctx.AP.text.isPublicAisPage(h, p);
test('public AIS pages hide the quick links', () => {
  assert.equal(pub('is.stuba.sk', '/'), true);
  assert.equal(pub('is.stuba.sk', '/system/login.pl'), true);
});
test('signed-in pages and other hosts keep them', () => {
  assert.equal(pub('is.stuba.sk', '/auth/'), false);
  assert.equal(pub('is.stuba.sk', '/auth/dok_server/index.pl'), false);
  assert.equal(pub('localhost', '/tests/fixtures/x.html'), false);
});
