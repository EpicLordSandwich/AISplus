// AIS+ background (Chrome service worker / Firefox event page).
// Relays keyboard commands to the active tab, opens the settings page, mirrors remote sync
// changes into local storage and, only when the user turned it on, checks GitHub for a newer release.

if (typeof importScripts === 'function') importScripts('core/ap.js', 'core/themes.js', 'core/components.js', 'core/settings.js');
(function () {
  'use strict';
  const AP = self.AP;

  const REPO = 'EpicLordSandwich/AISplus';
  const UPDATE_KEY = 'update';
  const UPDATE_TTL = 6 * 60 * 60 * 1000;

  /* ---------- commands ---------- */
  chrome.commands.onCommand.addListener(async (name) => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }).catch(() => []);
    if (!tab || tab.id == null) return;
    chrome.tabs.sendMessage(tab.id, { type: 'command', name }, { frameId: 0 }).catch(() => {});
  });

  /* ---------- update check (opt-in) ---------- */
  async function checkUpdate(force) {
    const S = await AP.load();
    if (!S.updateCheck) { await chrome.storage.local.remove(UPDATE_KEY); return { ok: false, status: 'off' }; }
    const hasPermission = await chrome.permissions.contains({ origins: ['https://api.github.com/*'] }).catch(() => false);
    if (!hasPermission) return { ok: false, status: 'permission' };
    const cached = (await chrome.storage.local.get(UPDATE_KEY).catch(() => ({})))[UPDATE_KEY];
    if (!force && cached && Date.now() - cached.at < UPDATE_TTL) return Object.assign({ ok: true }, cached);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch('https://api.github.com/repos/' + REPO + '/releases/latest', { cache: 'no-store', signal: ctrl.signal });
      if (!res.ok) return { ok: false, status: 'error' };
      const rel = await res.json();
      const current = chrome.runtime.getManifest().version_name || chrome.runtime.getManifest().version;
      const version = String(rel.tag_name || rel.name || '');
      const info = {
        version, current,
        available: AP.isNewerVersion(version, current),
        url: /^https:\/\/github\.com\//.test(rel.html_url) ? rel.html_url : 'https://github.com/' + REPO + '/releases/latest',
        at: Date.now(),
      };
      await chrome.storage.local.set({ [UPDATE_KEY]: info });
      return Object.assign({ ok: true }, info);
    } catch (e) {
      AP.debug('update check', e);
      return { ok: false, status: 'error' };
    } finally { clearTimeout(timer); }
  }

  /* ---------- install ---------- */
  chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') chrome.runtime.openOptionsPage().catch(() => {});
  });

  /* ---------- sync → local ---------- */
  // The background is the only writer that copies remote changes into local storage.
  // An echo of our own save produces identical settings and is ignored.
  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (area !== 'sync') return;
    try {
      const local = (await chrome.storage.local.get(AP.KEY))[AP.KEY];
      if (!local) return;
      const current = AP.normalize(local);
      const merged = AP.fromSyncItems(await AP.readSync(), current);
      if (merged && JSON.stringify(merged) !== JSON.stringify(current)) await chrome.storage.local.set({ [AP.KEY]: merged });
    } catch (e) { AP.debug('sync merge', e); }
  });

  /* ---------- messages ---------- */
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || typeof msg !== 'object' || sender.id !== chrome.runtime.id) return;
    if (msg.type === 'open-options') { chrome.runtime.openOptionsPage().catch(() => {}); return; }
    if (msg.type === 'update-check') {
      checkUpdate(!!msg.force).then(sendResponse, () => sendResponse({ ok: false, status: 'error' }));
      return true;
    }
  });
})();
