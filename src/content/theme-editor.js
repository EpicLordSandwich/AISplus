// AIS+ content script: editing your own theme on the AIS page itself.
// A side panel offers the few colours that shape the page (header, page, cards, text, links,
// accent). Every change is shown on this page at once, without saving anything; "Uložiť" stores it
// as one of your own themes, "Zrušiť" puts the page back. The detailed editor stays in settings.
// Opened from settings (a new AIS tab with #ap-theme-editor), from search (Ctrl+K) or AP.themeEditor.open().
(function () {
  'use strict';
  const AP = self.AP;
  const page = AP.page;
  const HASH = '#ap-theme-editor';
  const ORIGIN_KEY = 'ap:last-origin';
  const ID = 'ap-theme-editor';
  const FIELDS = [
    ['bg0', 'Hlavička', 'Pás s logom a ovládaním navrchu.'],
    ['bg', 'Pozadie stránky', 'Plocha za kartami a panelmi.'],
    ['bg2', 'Karty a panely', 'Povrch kariet, panelov a tabuliek.'],
    ['text', 'Text', 'Bežné písmo na kartách a stránke.'],
    ['link', 'Odkazy', 'Odkazy v kartách a v texte.'],
    ['accent', 'Akcent', 'Hlavné tlačidlá, výber a zvýraznenie.'],
  ];

  let box = null;
  let draft = null;       // { id, name, colors: { light, dark }, tokens, css, radius, font, touched: Set }
  let mode = 'light';
  let frame = 0;

  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const clone = (x) => JSON.parse(JSON.stringify(x));

  /** Fills in the colours the panel does not ask for from the six it does. */
  function derive(p) {
    const out = Object.assign({}, p);
    out.bg3 = AP.blend(p.bg2, p.text, 0.06);
    out.border = AP.blend(p.bg2, p.text, 0.2);
    out.muted = AP.readable(AP.blend(p.text, p.bg, 0.4), p.bg2, 4.5);
    out.info = p.link;
    return out;
  }

  function start() {
    const S = page.S;
    const own = S.theme.startsWith('c-') ? S.customThemes[S.theme] : null;
    const base = own || AP.getTheme(S.theme, S.customThemes);
    // Fun and retro themes carry most of their look in CSS a palette cannot hold; start those
    // from the default theme rather than from colours that would not look like what you see.
    const source = own || (base && base.group === 'general' && !base.skinless ? base : AP.THEMES.classic);
    const colors = {};
    for (const m of ['light', 'dark']) colors[m] = clone(source[m] || source.light || source.dark);
    draft = {
      id: own ? S.theme : '',
      name: own ? own.name : 'Moja téma',
      colors,
      tokens: own && own.tokens ? clone(own.tokens) : {},
      css: own ? own.css || '' : '',
      radius: own ? own.radius : (source.radius != null ? source.radius : 12),
      font: own ? own.font || '' : (source.font || ''),
      touched: new Set(),
    };
    mode = page.computed && page.computed.mode === 'dark' ? 'dark' : 'light';
  }

  function raw() {
    return { name: draft.name || 'Moja téma', tagline: 'Vlastná téma upravená na stránke AIS', radius: draft.radius, font: draft.font,
      colors: clone(draft.colors), tokens: clone(draft.tokens), css: draft.css };
  }

  function preview() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      page.themePreview = AP.validateTheme(raw());
      page.previewMode = mode;
      page.apply();
      paintChecks();
    });
  }

  /* ---------- the panel ---------- */
  function check(label, fg, bg) {
    const ratio = AP.contrastRatio(fg, bg) || 0;
    const ok = ratio >= 4.5;
    const row = el('li', ok ? 'is-ok' : 'is-low');
    row.append(el('span', '', label), el('strong', '', ratio.toFixed(1) + ' : 1'), el('small', '', ok ? 'čitateľné' : 'málo kontrastné'));
    return row;
  }
  function paintChecks() {
    if (!box) return;
    const p = draft.colors[mode];
    const list = box.querySelector('.ap-te-checks');
    list.replaceChildren(check('Text na kartách', p.text, p.bg2), check('Text na pozadí', p.text, p.bg), check('Odkazy na kartách', p.link, p.bg2));
  }
  function paintFields() {
    const p = draft.colors[mode];
    for (const [key] of FIELDS) {
      const input = box.querySelector('input[data-key="' + key + '"]');
      input.value = p[key];
      box.querySelector('code[data-key="' + key + '"]').textContent = p[key].toUpperCase();
    }
    for (const b of box.querySelectorAll('.ap-te-mode button')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    paintChecks();
  }

  function build() {
    const panel = el('aside', 'ap-ui ap-te');
    panel.id = ID;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Úprava vlastnej témy');

    const head = el('header', 'ap-te-head');
    head.append(el('h2', '', 'Vlastná téma'));
    const x = el('button', 'ap-te-x');
    x.type = 'button'; x.title = 'Zrušiť úpravy'; x.setAttribute('aria-label', 'Zrušiť úpravy a zavrieť');
    x.appendChild(AP.ui.icon('x'));
    x.addEventListener('click', cancel);
    head.appendChild(x);

    const intro = el('p', 'ap-te-note', 'Zmeny vidíš hneď na tejto stránke. Nič sa neuloží, kým nestlačíš Uložiť.');

    const nameField = el('label', 'ap-te-name');
    nameField.append(el('span', '', 'Názov témy'));
    const name = el('input', 'ap-input');
    name.maxLength = 40; name.value = draft.name;
    name.addEventListener('input', () => { draft.name = name.value; });
    nameField.appendChild(name);

    const modeRow = el('div', 'ap-te-mode-row');
    modeRow.append(el('span', '', 'Upravuješ'));
    const seg = el('div', 'ap-seg ap-te-mode');
    for (const [m, label] of [['light', 'Svetlý režim'], ['dark', 'Tmavý režim']]) {
      const b = el('button', '', label);
      b.type = 'button'; b.dataset.mode = m;
      b.addEventListener('click', () => { mode = m; paintFields(); preview(); });
      seg.appendChild(b);
    }
    modeRow.appendChild(seg);

    const fields = el('div', 'ap-te-fields');
    for (const [key, label, hint] of FIELDS) {
      const row = el('label', 'ap-te-field');
      const text = el('span', 'ap-te-label');
      text.append(el('strong', '', label), el('small', '', hint));
      const input = el('input');
      input.type = 'color'; input.dataset.key = key;
      input.setAttribute('aria-label', label);
      const hex = el('code', '');
      hex.dataset.key = key;
      input.addEventListener('input', () => {
        const p = Object.assign({}, draft.colors[mode], { [key]: input.value.toLowerCase() });
        draft.colors[mode] = derive(p);
        // Detailed per-part colours from the settings editor were made for the old colours.
        if (draft.tokens[mode]) delete draft.tokens[mode];
        draft.touched.add(mode);
        hex.textContent = input.value.toUpperCase();
        preview();
      });
      row.append(text, input, hex);
      fields.appendChild(row);
    }

    const checks = el('ul', 'ap-te-checks');
    checks.setAttribute('aria-label', 'Kontrast textu');
    checks.setAttribute('aria-live', 'polite');

    const actions = el('div', 'ap-te-actions');
    const save = el('button', 'ap-btn ap-btn-primary', 'Uložiť tému');
    save.type = 'button';
    save.addEventListener('click', commit);
    const back = el('button', 'ap-btn', 'Zrušiť');
    back.type = 'button';
    back.addEventListener('click', cancel);
    actions.append(save, back);

    const more = el('p', 'ap-te-note');
    const link = el('a', '', 'Podrobné nastavenie v nastaveniach AIS+');
    link.href = '#';
    link.addEventListener('click', (e) => { e.preventDefault(); AP.ui.openSettings(); });
    more.append('Hlavičku, tlačidlá, tabuľky a ďalšie časti zvlášť doladíš v časti Vzhľad. ', link);

    panel.append(head, intro, nameField, modeRow, fields, checks, actions, more);
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); cancel(); } });
    return panel;
  }

  /* ---------- open, save, cancel ---------- */
  function open() {
    if (!page.isTop || !page.S.enabled) return;
    if (box) { box.querySelector('input').focus(); return; }
    start();
    box = build();
    document.body.appendChild(box);
    paintFields();
    preview();
    box.querySelector('.ap-te-name input').focus();
  }
  function close() {
    cancelAnimationFrame(frame);
    if (box) box.remove();
    box = null;
    draft = null;
    page.themePreview = null;
    page.previewMode = null;
    page.apply();
  }
  function cancel() { close(); }

  async function commit() {
    const name = String(draft.name || '').trim().replace(/[<>]/g, '').slice(0, 40);
    if (!name) { AP.ui.toast('Zadaj názov témy'); box.querySelector('.ap-te-name input').focus(); return; }
    draft.name = name;
    const fresh = await AP.load();
    const customThemes = Object.assign({}, fresh.customThemes);
    let id = draft.id && customThemes[draft.id] ? draft.id : '';
    if (!id) {
      const slug = name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 16) || 'tema';
      id = 'c-' + slug;
      for (let n = 2; customThemes[id] && n < 100; n++) id = 'c-' + slug.slice(0, 16 - String(n).length - 1) + '-' + n;
    }
    if (!customThemes[id] && Object.keys(customThemes).length >= 20) { AP.ui.toast('Máš uložených 20 vlastných tém. Najprv jednu odstráň v nastaveniach.'); return; }
    const valid = AP.validateTheme(raw());
    if (!valid) { AP.ui.toast('Tému sa nepodarilo uložiť. Skontroluj farby.'); return; }
    customThemes[id] = valid;
    const editedMode = mode;
    close();
    await page.saveSettings({ customThemes, theme: id, mode: page.S.mode === 'auto' ? 'auto' : editedMode });
    AP.ui.toast('Téma „' + name + '“ je uložená a zapnutá');
  }

  AP.themeEditor = { open, close, isOpen: () => !!box };

  AP.features.register({
    id: 'themeEditor',
    top: true,
    design: true,
    start(p) {
      // Settings opens AIS on the last school site used, so it remembers which one that was.
      if (p.signedIn && AP.text.isAisHost(location.hostname)) {
        chrome.storage.local.get(ORIGIN_KEY).then((r) => { if (r[ORIGIN_KEY] !== location.origin) chrome.storage.local.set({ [ORIGIN_KEY]: location.origin }); }).catch(() => {});
      }
      if (location.hash === HASH) {
        history.replaceState(null, '', location.pathname + location.search);
        open();
      }
    },
    stop() { if (box) close(); },
  });
})();
