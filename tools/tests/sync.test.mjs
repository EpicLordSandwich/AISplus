import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.self = globalThis;

const store = () => {
  const local = {}, sync = {}, listeners = [], messages = [];
  const writes = { local: 0, sync: 0 };
  const area = (data, counter) => ({
    get: async (keys) => {
      if (keys == null || keys === '' || keys === true) return { ...data };
      const out = {};
      for (const k of (Array.isArray(keys) ? keys : [keys])) if (Object.hasOwn(data, k)) out[k] = data[k];
      return out;
    },
    set: async (obj) => { counter.n++; Object.assign(data, obj); },
    remove: async (keys) => { for (const k of (Array.isArray(keys) ? keys : [keys])) delete data[k]; },
  });
  const localArea = area(local, { get n() { return writes.local; }, set n(v) { writes.local = v; } });
  const syncArea = area(sync, { get n() { return writes.sync; }, set n(v) { writes.sync = v; } });
  return {
    storage: {
      local: localArea,
      sync: syncArea,
      onChanged: { addListener: (fn) => listeners.push(fn) },
    },
    commands: { onCommand: { addListener: () => {} } },
    runtime: { id: 'betterais', onInstalled: { addListener: () => {} }, onMessage: { addListener: (fn) => messages.push(fn) }, getManifest: () => ({ version: '1.5.0' }) },
    _local: local, _sync: sync, _writes: writes, _messages: messages,
    emit: async () => { for (const fn of listeners) await fn({ 'bu:sync:core': {} }, 'sync'); },
    reset: () => {
      for (const k of Object.keys(local)) delete local[k];
      for (const k of Object.keys(sync)) delete sync[k];
      writes.local = 0; writes.sync = 0;
    },
  };
};

const chrome = store();
globalThis.chrome = chrome;

await import('../../themes.js');
await import('../../fun-themes.js');
await import('../../text-utils.js');
await import('../../background.js');
const BU = globalThis.BU;

const seed = async (patch) => {
  await chrome.storage.local.set({ [BU.KEY]: BU.normalize(Object.assign({}, BU.normalize(null), patch)) });
};

test('(a) snippet nad 7000 B sa po save() nestratí z local', async () => {
  chrome.reset();
  const big = { id: 'big', name: 'Veľký snippet', css: '.x{color:red}'.repeat(700), on: true };
  const small = { id: 'small', name: 'Malý snippet', css: '.y{color:blue}', on: true };
  const res = await BU.save({ ...BU.normalize(null), snippets: [big, small] });
  assert.equal(res.truncated, true, 'veľký snippet mal byť zo syncu preskočený');
  assert.equal(chrome._sync['bu:sync:snip:big'], undefined);
  assert.ok(chrome._sync['bu:sync:snip:small']);
  await chrome.emit();
  const after = BU.normalize(chrome._local[BU.KEY]);
  assert.equal(after.snippets.length, 2, 'sync handler nesmie vymazať lokálny veľký snippet');
  assert.ok(after.snippets.some((x) => x.id === 'big'));
  const writes = chrome._writes.local;
  await chrome.emit();
  assert.equal(chrome._writes.local, writes, 'ozvena vlastného zápisu nesmie znovu zapisovať local');
});

test('(b) chýbajúci bu:sync:core nereštartuje nastavenia', async () => {
  chrome.reset();
  await seed({ theme: 'minimal', mode: 'dark', links: [{ name: 'Môj odkaz', url: '/auth/x.pl' }] });
  await chrome.storage.sync.set({ 'bu:sync:snip:s1': { id: 's1', name: 'Snippet', css: '.x{}', on: true } });
  await chrome.emit();
  const after = BU.normalize(chrome._local[BU.KEY]);
  assert.equal(after.theme, 'minimal');
  assert.equal(after.mode, 'dark');
  assert.deepEqual(after.links.map((l) => l.name), ['Môj odkaz']);
});

test('(c) chýbajúce shardy nezmažú lokálne snippety, témy ani odkazy', async () => {
  chrome.reset();
  const theme = BU.validateTheme({ name: 'Moja', colors: { dark: BU.THEMES.classic.dark, light: BU.THEMES.classic.light } });
  await seed({
    snippets: [{ id: 's1', name: 'Snippet', css: '.x{}', on: true }],
    customThemes: { 'c-moja': theme },
    links: [{ name: 'Môj odkaz', url: '/auth/y.pl' }],
  });
  await chrome.storage.sync.set({ 'bu:sync:core': { theme: 'cool', mode: 'light' } });
  await chrome.emit();
  const after = BU.normalize(chrome._local[BU.KEY]);
  assert.equal(after.snippets.length, 1);
  assert.ok(after.customThemes && after.customThemes['c-moja']);
  assert.deepEqual(after.links.map((l) => l.name), ['Môj odkaz']);
  assert.equal(after.theme, 'cool', 'prítomný core sa má preniesť');
});

test('(d) pastel sa prenesie cez sync', async () => {
  chrome.reset();
  await seed({ pastel: '#be185d' });
  await chrome.storage.sync.set({ 'bu:sync:core': { pastel: '#123abc', theme: 'pastel' } });
  await chrome.emit();
  const after = BU.normalize(chrome._local[BU.KEY]);
  assert.equal(after.pastel, '#123abc');
  assert.equal(after.theme, 'pastel');
});

test('(e) keybinds sa prenesú cez sync core', async () => {
  chrome.reset();
  const keybinds = [{ id: 'k1', combo: 'Alt+Shift+G', action: 'palette' }];
  await BU.save(BU.normalize({ ...BU.normalize(null), keybinds }));
  assert.deepEqual(chrome._sync['bu:sync:core'].keybinds, keybinds, 'core musí obsahovať keybinds');

  chrome.reset();
  await seed({ keybinds: [] });
  await chrome.storage.sync.set({ 'bu:sync:core': { keybinds } });
  await chrome.emit();
  const after = BU.normalize(chrome._local[BU.KEY]);
  assert.deepEqual(after.keybinds, keybinds, 'sync handler musí preniesť keybinds do local');
});

test('(f) kontrola aktualizácií nevolá GitHub API pri každom otvorení', async () => {
  chrome.reset();
  await seed({ experimental: true });
  let fetches = 0;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    fetches++;
    return { ok: true, json: async () => ({ tag_name: 'v9.9.9', html_url: 'https://github.com/EpicLordSandwich/BetterAIS/releases/tag/v9.9.9' }) };
  };
  const waitFor = async (fn) => { for (let i = 0; i < 100 && !fn(); i++) await new Promise((r) => setTimeout(r, 1)); };
  const check = async () => {
    let result;
    chrome._messages[0]({ type: 'bu-update-check' }, { id: chrome.runtime.id }, (r) => { result = r; });
    await waitFor(() => result != null);
    assert.ok(result, 'background musí odpovedať');
    return result;
  };
  try {
    const first = await check();
    assert.equal(first.ok, true);
    assert.equal(first.available, true);
    assert.equal(fetches, 1, 'prvé otvorenie musí načítať API');
    const second = await check();
    assert.equal(second.version, 'v9.9.9');
    assert.equal(fetches, 1, 'druhé otvorenie nesmie znova volať API');
  } finally { globalThis.fetch = realFetch; }
});

test('(g) bios a ui.badgeHighlight sa prenesú cez sync core', async () => {
  chrome.reset();
  const patch = { bios: '#ff7900', ui: { ...BU.normalize(null).ui, badgeHighlight: 'crit' } };
  await BU.save(BU.normalize({ ...BU.normalize(null), ...patch }));
  assert.equal(chrome._sync['bu:sync:core'].bios, '#ff7900');
  assert.equal(chrome._sync['bu:sync:core'].ui.badgeHighlight, 'crit');
  assert.equal(chrome._sync['bu:sync:core'].customLogo, undefined, 'logo sa nesyncuje');
});
