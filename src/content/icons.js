// AIS+ content script: the user's own icons for the home-page cards.
// The pictures live in the profile (profile.icons, keyed by the card's id) and apply in every
// theme. The page also records which cards there are and what their icons look like, so the
// settings page can show them next to the "Nahradiť" buttons.
(function () {
  'use strict';
  const AP = self.AP;
  const NS = 'http://www.w3.org/2000/svg';
  const CATALOG_KEY = 'cardIcons';
  const ORIG = 'ap-icon-orig';
  const IMG = 'ap-icon-img';

  const cards = () => [...document.querySelectorAll('#vsechny-polozky .polozky-obal[id]')];

  /* ---------- putting the pictures in ----------
     The picture goes inside the icon's own <svg> as an <image>, with the original drawing hidden
     next to it. The svg keeps whatever size and place AIS or the theme gives it, so nothing about
     the layout depends on the picture. An icon that is an <img> gets its src swapped instead. */
  function applyIcon(card, dataUrl) {
    const box = card.querySelector('.polozky-obr');
    if (!box) return;
    const svg = box.querySelector('svg');
    if (svg) {
      let image = svg.querySelector(':scope > image.' + IMG);
      if (dataUrl) {
        // Explicit state marker: the original drawing must stay hidden even when AIS
        // changes its sprite markup or applies its own collapsed-card styles.
        svg.classList.add('ap-icon-custom');
        if (!image) {
          for (const child of svg.children) child.classList.add(ORIG);
          image = document.createElementNS(NS, 'image');
          image.setAttribute('class', IMG);
          for (const [k, v] of [['x', '0'], ['y', '0'], ['width', '100%'], ['height', '100%'], ['preserveAspectRatio', 'xMidYMid meet']]) image.setAttribute(k, v);
          svg.appendChild(image);
        }
        if (image.getAttribute('href') !== dataUrl) image.setAttribute('href', dataUrl);
      } else if (image) {
        image.remove();
        for (const child of svg.querySelectorAll(':scope > .' + ORIG)) child.classList.remove(ORIG);
        svg.classList.remove('ap-icon-custom');
      }
      return;
    }
    const img = box.querySelector('img');
    if (!img) return;
    if (dataUrl) {
      if (!img.hasAttribute('data-ap-icon-src')) img.setAttribute('data-ap-icon-src', img.getAttribute('src') || '');
      if (img.getAttribute('src') !== dataUrl) img.setAttribute('src', dataUrl);
    } else if (img.hasAttribute('data-ap-icon-src')) {
      img.setAttribute('src', img.getAttribute('data-ap-icon-src'));
      img.removeAttribute('data-ap-icon-src');
    }
  }
  function applyAll(page) {
    const icons = page.profile.icons || {};
    for (const card of cards()) applyIcon(card, icons[card.id] || '');
  }

  /* ---------- recording the cards for the settings page ----------
     AIS draws the icons as <svg><use href="…#id"></svg>, which shows nothing once taken out of the
     page. The referenced symbol is copied in, from the page or from the sprite file it lives in. */
  const sprites = new Map();
  let watcher = null;
  function externalSymbol(url, id) {
    if (!sprites.has(url)) {
      sprites.set(url, fetch(url, { credentials: 'include' })
        .then((r) => (r.ok ? r.text() : ''))
        .then((text) => (text ? new DOMParser().parseFromString(text, 'image/svg+xml') : null))
        .catch(() => null));
    }
    return sprites.get(url).then((doc) => (doc ? doc.getElementById(id) : null));
  }
  async function standaloneSvg(svg) {
    const clone = svg.cloneNode(true);
    for (const own of clone.querySelectorAll('.' + IMG)) own.remove();
    for (const hidden of clone.querySelectorAll('.' + ORIG)) hidden.classList.remove(ORIG);
    for (const use of [...clone.querySelectorAll('use')]) {
      const ref = use.getAttribute('href') || use.getAttribute('xlink:href') || '';
      const hash = ref.indexOf('#');
      if (hash < 0) continue;
      const file = ref.slice(0, hash);
      const id = ref.slice(hash + 1);
      let symbol = null;
      if (!file) symbol = document.getElementById(id);
      else {
        let url;
        try { url = new URL(file, location.href); } catch (_) { continue; }
        if (url.origin !== location.origin) continue;
        symbol = await externalSymbol(url.href, id);
      }
      if (!symbol) continue;
      const g = document.createElementNS(NS, 'svg');
      for (const a of ['viewBox', 'preserveAspectRatio']) if (symbol.getAttribute(a)) g.setAttribute(a, symbol.getAttribute(a));
      for (const a of ['x', 'y', 'width', 'height', 'style', 'class', 'fill', 'stroke']) if (use.getAttribute(a)) g.setAttribute(a, use.getAttribute(a));
      for (const child of symbol.childNodes) g.appendChild(document.importNode(child, true));
      use.replaceWith(g);
    }
    if (!clone.getAttribute('viewBox')) {
      const r = svg.getBoundingClientRect();
      if (r.width && r.height) clone.setAttribute('viewBox', '0 0 ' + Math.round(r.width) + ' ' + Math.round(r.height));
    }
    clone.setAttribute('xmlns', NS);
    clone.setAttribute('width', '64');
    clone.setAttribute('height', '64');
    clone.removeAttribute('class');
    return new XMLSerializer().serializeToString(clone);
  }
  async function describeCard(card) {
    const title = (card.querySelector('.sekce-nadpis b') || card.querySelector('.sekce-nadpis') || {}).textContent || '';
    const box = card.querySelector('.polozky-obr');
    let icon = '';
    try {
      const svg = box && box.querySelector('svg');
      const img = box && box.querySelector('img');
      if (svg) icon = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(await standaloneSvg(svg));
      else if (img) icon = new URL(img.getAttribute('data-ap-icon-src') || img.getAttribute('src') || '', location.href).href;
    } catch (e) { AP.debug('card icon', e); }
    return { id: card.id, title: title.replace(/\s+/g, ' ').trim().slice(0, 80), icon };
  }
  let recorded = '';
  async function record() {
    const list = cards();
    const ids = list.map((c) => c.id).join(',');
    if (!ids || ids === recorded) return;
    recorded = ids;
    const entries = await Promise.all(list.map(describeCard));
    const prev = (await chrome.storage.local.get(CATALOG_KEY).catch(() => ({})))[CATALOG_KEY];
    if (prev && JSON.stringify(prev.cards) === JSON.stringify(entries)) return;
    chrome.storage.local.set({ [CATALOG_KEY]: { cards: entries, at: Date.now() } }).catch((e) => AP.debug('card icons', e));
  }

  AP.features.register({
    id: 'icons',
    top: true,
    design: true,
    enabled: () => !!document.getElementById('vsechny-polozky'),
    start(page) {
      // AIS redraws a card or its icon when it is minimised, restored or moved. The page-wide
      // observer would put the picture back only after its delay, so the original icon would
      // flash; this one runs before the next frame is painted.
      const grid = document.getElementById('vsechny-polozky');
      if (grid && !watcher) {
        watcher = new MutationObserver((records) => {
          if (records.some((r) => r.type === 'childList' && [...r.addedNodes].some((n) => n.nodeType === 1 && !(n.classList && n.classList.contains(IMG))))) applyAll(AP.page);
        });
        watcher.observe(grid, { childList: true, subtree: true });
      }
      this.update(page);
    },
    update(page) {
      // Recorded before anything is replaced, so the settings page sees AIS's own icons.
      if (!page.signedIn) { applyAll(page); return; }
      record().catch((e) => AP.debug('card icons', e)).finally(() => applyAll(page));
    },
    stop() { if (watcher) { watcher.disconnect(); watcher = null; } for (const card of cards()) applyIcon(card, ''); },
  });
})();
