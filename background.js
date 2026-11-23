// betterAIS – background (MV3 service worker / Firefox event page).
// Úlohy: relay príkazov (open-options, chrome.commands) + kontrola aktualizácií
// (experimental, iba na výslovnú žiadosť) + welcome po prvej inštalácii.

if (typeof importScripts === 'function') importScripts('themes.js', 'fun-themes.js', 'text-utils.js'); // Chrome SW; Firefox ich má v manifeste
(function () {
  'use strict';
  const BU = self.BU;
  if (!BU || !BU.notif) throw new Error('betterAIS core not loaded (themes.js/text-utils.js missing)');

const UPDATE_URL = 'https://api.github.com/repos/EpicLordSandwich/BetterAIS/releases/latest';
const UPDATE_ZIP = 'https://github.com/EpicLordSandwich/BetterAIS/releases/latest';
const UPDATE_TTL = 30 * 60 * 1000;

/* ================= relay ================= */

chrome.commands.onCommand.addListener((name) => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (!tab || tab.id == null) return;
    const p = chrome.tabs.sendMessage(tab.id, { type: 'bu-cmd', name }, { frameId: 0 });
    if (p && typeof p.catch === 'function') p.catch(() => {});   // Firefox vráti undefined, MV3 promise
  });
});

function settings() {
  return chrome.storage.local.get(BU.KEY).then((r) => BU.normalize(r[BU.KEY])).catch((e) => { swallow(e); return BU.normalize(null); });
}

function isNewer(a, b) {
  const p = (v) => String(v || '').replace(/^v/, '').split('.').map((n) => Number(n) || 0);
  const [x, y] = [p(a), p(b)];
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}

/* ================= aktualizácie (experimental, iba na klik) ================= */

async function checkUpdate() {
  try {
    const S = await settings();
    if (!S.experimental) { await chrome.storage.local.remove('bu-update'); return { ok: false, status: 'off' }; }
    const cached = await chrome.storage.local.get('bu-update').catch((e) => { swallow(e); return {}; });
    const hit = cached && cached['bu-update'];
    if (hit && Number.isFinite(hit.at) && Date.now() - hit.at < UPDATE_TTL) return { ok: true, ...hit };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    let resp, m;
    try {
      resp = await fetch(UPDATE_URL, { cache: 'no-store', signal: ctrl.signal });
      if (!resp.ok) return { ok: false, status: 'error' };
      m = await resp.json();
    } finally { clearTimeout(timer); }
    const cur = chrome.runtime.getManifest().version;
    const remoteVer = m && m.tag_name ? m.tag_name : (m && m.name ? m.name : '');
    const newer = isNewer(remoteVer, cur);
    const url = (m && m.html_url) ? m.html_url : UPDATE_ZIP;
    const info = { version: remoteVer, current: cur, available: newer, url, at: Date.now() };
    await chrome.storage.local.set({ 'bu-update': info });
    return { ok: true, ...info };
  } catch (e) { swallow(e); return { ok: false, status: 'error' }; }
}

chrome.runtime.onInstalled.addListener((details) => {
  if (details && details.reason === 'install') {           // vitaj: raz otvor nastavenia po prvej inštalácii
    chrome.storage.local.get('bu-welcomed').then((r) => {
      if (!r || !r['bu-welcomed']) {
        chrome.storage.local.set({ 'bu-welcomed': true }).catch((e) => swallow(e));
        try { chrome.runtime.openOptionsPage(); } catch (e) { swallow(e); }
      }
    }).catch((e) => swallow(e));
  }
});

// Sync → local: jeden zapisovateľ (B2). Iba background prenáša vzdialené zmeny do local.
// Zlučuj len kľúče, ktoré v syncu naozaj sú – BU.normalize() by inak dosadil predvolené
// hodnoty a zmazal lokálne dáta. Ozvenu vlastného zápisu spoznáme podľa zhody s local.
chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'sync') return;
  try {
    const all = await chrome.storage.sync.get(null);
    const items = {};
    for (const [k, v] of Object.entries(all || {})) {
      if (k === 'bu:sync:core' || k.startsWith('bu:sync:snip:') || k.startsWith('bu:sync:theme:')) items[k] = v;
    }
    if (!Object.keys(items).length) return;
    const core = items['bu:sync:core'];
    const snippets = [];
    const customThemes = {};
    for (const [k, v] of Object.entries(items)) {
      if (k.startsWith('bu:sync:snip:')) snippets.push(v);
      else if (k.startsWith('bu:sync:theme:')) customThemes[k.slice('bu:sync:theme:'.length)] = v;
    }
    const lr = await chrome.storage.local.get(BU.KEY).catch(() => ({}));
    if (!lr || !lr[BU.KEY]) return;
    const local = BU.normalize(lr[BU.KEY]);

    const syncKeys = ['theme', 'mode', 'pastel', 'bios', 'parts', 'keybinds', 'custom', 'links', 'enabled', 'ui', 'disabledPages', 'experimental', 'rename'];
    const incoming = {};
    if (core && typeof core === 'object') {
      for (const k of Object.keys(core)) if (syncKeys.includes(k)) incoming[k] = core[k];
    }
    if (Object.keys(customThemes).length) incoming.customThemes = customThemes;
    if (snippets.length) incoming.snippets = snippets;

    // Položky nad SYNC_MAX_ITEM sa nikdy neoteslali – kratšou množinou local neprepíš.
    if (incoming.snippets && local.snippets.length > incoming.snippets.length) delete incoming.snippets;
    const localThemeCount = local.customThemes ? Object.keys(local.customThemes).length : 0;
    if (incoming.customThemes && localThemeCount > Object.keys(incoming.customThemes).length) delete incoming.customThemes;

    const candidate = BU.normalize({ ...local, ...incoming });
    const changed = {};
    for (const k of Object.keys(incoming)) {
      if (JSON.stringify(candidate[k]) !== JSON.stringify(local[k])) changed[k] = incoming[k];
    }
    if (!Object.keys(changed).length) return;
    await chrome.storage.local.set({ [BU.KEY]: BU.normalize({ ...local, ...changed }) });
  } catch (e) { swallow(e); }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg !== 'object' || sender.id !== chrome.runtime.id) return;
  if (msg.type === 'open-options') { chrome.runtime.openOptionsPage(); return; }
  if (msg.type === 'bu-update-check') {
    checkUpdate().then((r) => sendResponse(r));
    return true;                        // async sendResponse
  }
});

})();
