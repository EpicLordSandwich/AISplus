// AIS+ content script: the controls on the home-page cards.
// AIS's own "–" box on a card closes it, though it looks like minimise, so in the restyled themes
// it is labelled for what it does. The OSY theme draws window lights on every card and panel
// heading; here they become buttons: red closes, yellow folds the card to its heading (AIS+ keeps
// that per card), green unfolds it and shows all of its items.
(function () {
  'use strict';
  const AP = self.AP;
  const FOLD_KEY = 'ap:folded-cards';
  const LIGHTS = 'ap-lights';
  const CLOSE_LABEL = 'Zavrieť kartu';

  let folded = new Set();
  let loaded = false;
  let watcher = null;

  const el = (tag, cls) => { const n = document.createElement(tag); if (cls) n.className = cls; return n; };
  const isOsy = (page) => page.restyle && page.computed && page.computed.theme === 'osy'
    && !(document.documentElement.getAttribute('data-ap-skip') || '').split(' ').includes('cards');
  const cards = () => [...document.querySelectorAll('#vsechny-polozky .polozky-obal[id]')];
  // STU and SPU run the same system, so card ids can repeat across them. The catalog and the
  // hidden list are kept per host: hidden ids are stored as "host:id". A bare id is an entry from
  // before 2.6.0, when the list was shared; it still applies on every host until it is toggled.
  const LEGACY_CATALOG_KEY = 'ais:home-cards';
  const CARD_CATALOG_KEY = 'ais:home-cards:' + location.hostname;
  const hostCardId = (id) => location.hostname + ':' + id;
  let lastCatalog = '';
  const hiddenCardOriginals = new WeakMap();

  function cardLabel(card) {
    const title = card.querySelector('.sekce-nadpis b, .sekce-nadpis strong, .sekce-nadpis');
    return String(title && title.textContent || card.id).replace(/\s+/g, ' ').trim().slice(0, 100);
  }
  function syncCardCatalog() {
    const items = cards().map((card) => ({ id: card.id, name: cardLabel(card) })).filter((item) => item.id);
    const json = JSON.stringify(items);
    if (!items.length || json === lastCatalog) return;
    lastCatalog = json;
    chrome.storage.local.get([CARD_CATALOG_KEY, LEGACY_CATALOG_KEY]).then((stored) => {
      const writes = [];
      if (JSON.stringify(stored[CARD_CATALOG_KEY] || []) !== json) writes.push(chrome.storage.local.set({ [CARD_CATALOG_KEY]: items }));
      if (LEGACY_CATALOG_KEY in stored) writes.push(chrome.storage.local.remove(LEGACY_CATALOG_KEY));
      return Promise.all(writes);
    }).catch((e) => AP.debug('home card catalog', e));
  }
  function setCardHidden(card, hide) {
    if (hide) {
      if (!hiddenCardOriginals.has(card)) {
        hiddenCardOriginals.set(card, {
          ariaHidden: card.hasAttribute('aria-hidden') ? card.getAttribute('aria-hidden') : null,
          inert: !!card.inert,
        });
      }
      card.classList.add('ap-user-hidden-card');
      card.setAttribute('aria-hidden', 'true');
      card.inert = true;
      return;
    }
    card.classList.remove('ap-user-hidden-card');
    const original = hiddenCardOriginals.get(card);
    if (!original) return;
    if (original.ariaHidden === null) card.removeAttribute('aria-hidden');
    else card.setAttribute('aria-hidden', original.ariaHidden);
    card.inert = original.inert;
    hiddenCardOriginals.delete(card);
  }
  function applyHiddenCards(page) {
    const hidden = new Set(page.S && page.S.ui && Array.isArray(page.S.ui.hiddenAisCards) ? page.S.ui.hiddenAisCards : []);
    for (const card of cards()) setCardHidden(card, hidden.has(hostCardId(card.id)) || hidden.has(card.id));
    syncCardCatalog();
  }
  function restoreHiddenCards() {
    for (const card of cards()) setCardHidden(card, false);
  }

  /* ---------- the close box ---------- */
  function labelClose(page) {
    for (const box of document.querySelectorAll('#vsechny-polozky .menusectionclose')) {
      const a = box.querySelector('a') || box;
      if (page.restyle) {
        if (!a.hasAttribute('data-ap-orig-title')) a.setAttribute('data-ap-orig-title', a.getAttribute('title') || '');
        a.title = CLOSE_LABEL;
        a.setAttribute('aria-label', CLOSE_LABEL);
      } else restoreClose(a);
    }
  }
  function restoreClose(a) {
    if (!a.hasAttribute('data-ap-orig-title')) return;
    const t = a.getAttribute('data-ap-orig-title');
    if (t) a.title = t; else a.removeAttribute('title');
    a.removeAttribute('aria-label');
    a.removeAttribute('data-ap-orig-title');
  }

  /* ---------- folding a card ---------- */
  async function loadFolded() {
    if (loaded) return;
    loaded = true;
    const r = await chrome.storage.local.get(FOLD_KEY).catch(() => ({}));
    folded = new Set(Array.isArray(r[FOLD_KEY]) ? r[FOLD_KEY].filter((x) => typeof x === 'string') : []);
  }
  function saveFolded() {
    chrome.storage.local.set({ [FOLD_KEY]: [...folded] }).catch((e) => AP.debug('fold', e));
  }
  function setFolded(card, on) {
    if (on) folded.add(card.id); else folded.delete(card.id);
    card.classList.toggle('ap-folded', on);
    saveFolded();
    syncLights(card);
  }
  // Only OSY has the lights to unfold with, so elsewhere every card shows in full.
  function applyFolds(page) {
    const osy = isOsy(page);
    for (const card of cards()) card.classList.toggle('ap-folded', osy && folded.has(card.id));
  }

  /* ---------- the lights ---------- */
  function light(kind, label, onClick) {
    const b = el('button', 'ap-light ap-light-' + kind);
    b.type = 'button';
    b.title = label;
    b.setAttribute('aria-label', label);
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); onClick(); });
    // The card heading is AIS's drag handle area; a press on a light must not start a drag.
    b.addEventListener('mousedown', (e) => e.stopPropagation());
    return b;
  }
  function cardLights(card) {
    const box = el('span', LIGHTS + ' ap-ui');
    box.append(
      light('close', CLOSE_LABEL, () => {
        const a = card.querySelector('.menusectionclose a') || card.querySelector('.menusectionclose');
        if (a) a.click();
      }),
      light('fold', 'Zbaliť kartu', () => setFolded(card, true)),
      light('open', 'Rozbaliť kartu a ukázať všetko', () => {
        setFolded(card, false);
        const more = card.querySelector('.sekce-drive a');
        if (more) more.click();
      }),
    );
    return box;
  }
  function panelLights(panel) {
    const toggle = () => panel.querySelector('.ap-panel-head > button[aria-expanded]');
    const box = el('span', LIGHTS + ' ap-ui');
    const key = panel.id.replace(/^ap-/, '');
    box.append(
      light('close', 'Skryť panel', () => {
        if (AP.toggleHomePanel) AP.toggleHomePanel(key);
        if (AP.ui && AP.ui.toast) AP.ui.toast('Panel je skrytý. Vrátiš ho v nastaveniach, časť Domovská stránka.');
      }),
      light('fold', 'Zbaliť panel', () => { const t = toggle(); if (t && t.getAttribute('aria-expanded') === 'true') t.click(); }),
      light('open', 'Rozbaliť panel', () => { const t = toggle(); if (t && t.getAttribute('aria-expanded') === 'false') t.click(); }),
    );
    return box;
  }
  function syncLights(card) {
    const box = card.querySelector('.sekce-nadpis > .' + LIGHTS);
    if (!box) return;
    box.querySelector('.ap-light-fold').disabled = card.classList.contains('ap-folded');
  }
  function placeLights(page) {
    if (!isOsy(page)) { removeLights(); return; }
    for (const card of cards()) {
      const head = card.querySelector('.sekce-nadpis');
      if (head && !head.querySelector(':scope > .' + LIGHTS)) head.insertBefore(cardLights(card), head.firstChild);
      syncLights(card);
    }
    for (const panel of document.querySelectorAll('#ap-home > .ap-panel[id]')) {
      const head = panel.querySelector(':scope > .ap-panel-head');
      if (head && !head.querySelector(':scope > .' + LIGHTS)) head.insertBefore(panelLights(panel), head.firstChild);
    }
  }
  function removeLights() {
    for (const n of document.querySelectorAll('.' + LIGHTS)) n.remove();
  }

  function applyAll(page) {
    labelClose(page);
    applyFolds(page);
    applyHiddenCards(page);
    placeLights(page);
  }

  AP.features.register({
    id: 'cardControls',
    top: true,
    design: true,
    enabled: () => !!(document.getElementById('vsechny-polozky') || document.getElementById('ap-home')),
    async start(page) {
      await loadFolded();
      // Panels redraw their heading on every refresh and AIS redraws cards; put the lights back
      // before the next frame rather than after the page-wide observer's delay.
      const root = document.getElementById('stranka') || document.body;
      if (root && !watcher) {
        watcher = new MutationObserver((records) => {
          if (records.some((r) => [...r.addedNodes].some((n) => n.nodeType === 1 && !n.classList.contains(LIGHTS) && !n.closest('.' + LIGHTS)))) applyAll(AP.page);
        });
        watcher.observe(root, { childList: true, subtree: true });
      }
      applyAll(page);
    },
    update(page) { applyAll(page); },
    stop() {
      if (watcher) { watcher.disconnect(); watcher = null; }
      removeLights();
      restoreHiddenCards();
      for (const card of cards()) card.classList.remove('ap-folded');
      for (const a of document.querySelectorAll('#vsechny-polozky .menusectionclose [data-ap-orig-title], #vsechny-polozky .menusectionclose[data-ap-orig-title]')) restoreClose(a);
    },
  });
})();
