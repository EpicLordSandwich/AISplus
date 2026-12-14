// AIS+ popup: on/off, theme, mode and the per-page switch for the active tab.
(async function () {
  'use strict';
  const AP = self.AP;
  const $ = (id) => document.getElementById(id);

  let S = await AP.load();
  const P = await AP.loadProfile();
  $('demoBanner').hidden = !P.demo;

  // The URL of the active tab is available through activeTab after the icon was clicked.
  let path = null;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url && /^https:\/\/is\.(?:stuba|uniag)\.sk\//.test(tab.url)) path = new URL(tab.url).pathname;
  } catch (e) { AP.debug('tab', e); }

  function fillThemes() {
    const sel = $('theme');
    sel.replaceChildren();
    const groups = [['general', 'Všeobecné'], ['fun', 'Zábavné']];
    for (const [group, label] of groups) {
      const og = document.createElement('optgroup');
      og.label = label;
      for (const [id, t] of Object.entries(AP.THEMES)) if ((t.group || 'general') === group) og.appendChild(new Option(t.name, id));
      sel.appendChild(og);
    }
    const custom = Object.entries(S.customThemes);
    if (custom.length) {
      const og = document.createElement('optgroup');
      og.label = 'Importované';
      for (const [id, t] of custom) og.appendChild(new Option(t.name, id));
      sel.appendChild(og);
    }
  }

  function render() {
    const c = AP.compute(S);
    for (const [k, v] of Object.entries(c.vars)) document.documentElement.style.setProperty(k, v);
    document.documentElement.style.colorScheme = c.mode;
    $('enabled').checked = S.enabled;
    $('theme').value = S.theme;
    const theme = AP.getTheme(S.theme, S.customThemes) || AP.THEMES.classic;
    $('modeField').hidden = !!(theme.mode || theme.skinless);
    for (const b of $('mode').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.value === S.mode));
    const toggle = $('pageToggle');
    if (!path) {
      toggle.disabled = true;
      toggle.textContent = 'Toto nie je stránka AIS';
      $('pagePath').textContent = '';
    } else {
      toggle.disabled = !S.enabled;
      toggle.textContent = S.disabledPages.includes(path) ? 'Zapnúť AIS+ na tejto stránke' : 'Vypnúť AIS+ na tejto stránke';
      $('pagePath').textContent = path;
    }
  }

  async function commit(patch) {
    S = AP.normalize(Object.assign({}, await AP.load(), patch));   // base on storage, not on a stale copy
    S = (await AP.save(S)).state;
    render();
  }

  $('enabled').addEventListener('change', (e) => commit({ enabled: e.target.checked }));
  $('theme').addEventListener('change', (e) => commit({ theme: e.target.value }));
  $('mode').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-value]');
    if (b) commit({ mode: b.dataset.value });
  });
  $('pageToggle').addEventListener('click', () => {
    if (!path) return;
    const off = S.disabledPages.includes(path);
    commit({ disabledPages: off ? S.disabledPages.filter((p) => p !== path) : S.disabledPages.concat(path) });
  });
  $('settings').addEventListener('click', () => { chrome.runtime.openOptionsPage(); window.close(); });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[AP.KEY] && changes[AP.KEY].newValue) { S = AP.normalize(changes[AP.KEY].newValue); fillThemes(); render(); }
  });

  fillThemes();
  render();
})();
