// Settings are stored only in this browser; nothing goes to chrome.storage.sync.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from './helpers/core.mjs';
function boot(local, sync) {
  const area = (data) => ({
    get: async (k) => (k == null ? { ...data } : Object.fromEntries([].concat(k).filter((x) => x in data).map((x) => [x, data[x]]))),
    set: async (items) => { Object.assign(data, items); },
    remove: async (keys) => { for (const k of [].concat(keys)) delete data[k]; },
  });
  return loadCore(undefined, { chrome: { storage: { local: area(local), sync: area(sync) } } });
}
test('saving writes only to this browser', async () => {
  const local = {}, sync = {};
  await boot(local, sync).save({ theme: 'minimal' });
  assert.equal(local.settings.theme, 'minimal');
  assert.deepEqual(sync, {});
});
