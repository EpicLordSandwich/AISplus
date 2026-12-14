// Settings are stored only in this browser; nothing goes to chrome.storage.sync.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const SRC = new URL('..', import.meta.url).pathname;
function boot(local, sync) {
  const area = (data) => ({
    get: async (k) => (k == null ? { ...data } : Object.fromEntries([].concat(k).filter((x) => x in data).map((x) => [x, data[x]]))),
    set: async (items) => { Object.assign(data, items); },
    remove: async (keys) => { for (const k of [].concat(keys)) delete data[k]; },
  });
  const ctx = { console, chrome: { storage: { local: area(local), sync: area(sync) } } };
  ctx.self = ctx; vm.createContext(ctx);
  for (const f of ['src/core/ap.js', 'src/core/themes.js', 'src/core/components.js', 'src/core/settings.js']) vm.runInContext(fs.readFileSync(`${SRC}/${f}`, 'utf8'), ctx, { filename: f });
  return ctx.AP;
}
test('saving writes only to this browser', async () => {
  const local = {}, sync = {};
  await boot(local, sync).save({ theme: 'minimal' });
  assert.equal(local.settings.theme, 'minimal');
  assert.deepEqual(sync, {});
});
