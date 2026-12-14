// The documents link opens the document tree; an untouched old preset is moved, an edited one is not.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = new URL('..', import.meta.url).pathname;
const ctx = { console };
ctx.self = ctx;
vm.createContext(ctx);
for (const f of ['src/core/ap.js', 'src/core/themes.js', 'src/core/components.js', 'src/core/settings.js']) {
  vm.runInContext(fs.readFileSync(`${SRC}/${f}`, 'utf8'), ctx, { filename: f });
}
const AP = ctx.AP;
const TREE = '/auth/dok_server/index.pl?lang=sk';
const OLD = '/auth/dok_server/nove_dok.pl?lang=sk';
const docs = (s) => s.links.find((l) => l.id === 'preset-docs');

test('default documents link opens the document tree', () => {
  assert.equal(docs(AP.normalize({})).url, TREE);
});
test('saved old documents preset is moved to the tree', () => {
  assert.equal(docs(AP.normalize({ links: [{ id: 'preset-docs', name: 'Dokumentový server', url: OLD, icon: 'file' }] })).url, TREE);
});
test('a documents link the person changed is kept', () => {
  assert.equal(docs(AP.normalize({ links: [{ id: 'preset-docs', name: 'Dokumentový server', url: '/auth/dok_server/hladanie.pl?lang=sk', icon: 'file' }] })).url, '/auth/dok_server/hladanie.pl?lang=sk');
});
