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
  const PREVIEW_THEME_ID = 'c-__live-preview';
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
    const components = clone(S.components || {});
    const componentDefaults = {};
    for (const comp of AP.COMPONENTS) {
      if (comp.variants.length < 2) continue;
      const current = AP.componentConfig(S, comp.id, S.theme).variant;
      componentDefaults[comp.id] = current;
      const entry = Object.assign({}, components[comp.id] || {});
      entry.themeVariants = Object.assign({}, entry.themeVariants || {}, { [PREVIEW_THEME_ID]: current });
      components[comp.id] = entry;
    }
    draft = {
      id: own ? S.theme : '',
      name: own ? own.name : 'Moja téma',
      baseTheme: own && own.baseTheme ? own.baseTheme : (base && base.group === 'general' && !base.skinless ? S.theme : 'classic'),
      colors,
      tokens: own && own.tokens ? clone(own.tokens) : {},
      css: own ? own.css || '' : '',
      radius: own ? own.radius : (source.radius != null ? source.radius : 12),
      font: own ? own.font || '' : (source.font || ''),
      components,
      componentDefaults,
      background: clone(page.profile.background),
      touched: new Set(),
    };
    mode = page.computed && page.computed.mode === 'dark' ? 'dark' : 'light';
  }

  function raw() {
    return { name: draft.name || 'Moja téma', tagline: 'Vlastná téma upravená na stránke AIS', radius: draft.radius, font: draft.font,
      baseTheme: draft.baseTheme, colors: clone(draft.colors), tokens: clone(draft.tokens), css: draft.css };
  }

  const BASE_THEMES = Object.entries(AP.THEMES)
    .filter(([id, theme]) => theme.group === 'general' && !theme.skinless && id !== 'none')
    .map(([id, theme]) => ({ id, name: theme.name }));

  function applyBaseTheme(id) {
    const preset = BASE_THEMES.some((theme) => theme.id === id) ? AP.THEMES[id] : null;
    if (!preset) return;
    draft.baseTheme = id;
    for (const m of ['light', 'dark']) draft.colors[m] = clone(preset[m] || preset.light || preset.dark);
    draft.tokens = clone(preset.tokens || {});
    draft.radius = Number.isFinite(preset.radius) ? preset.radius : 12;
    draft.font = preset.font || '';
    // Load the selected preset's component defaults into the live preview as well as its palette.
    // A user override stored for that exact preset wins; otherwise use the preset's baseline.
    const settings = page.S || AP.normalize(null);
    for (const comp of AP.COMPONENTS) {
      if (comp.variants.length < 2) continue;
      const saved = settings.components && settings.components[comp.id] || {};
      const baseVariant = saved.themeVariants && saved.themeVariants[id]
        ? saved.themeVariants[id] : (saved.variant || 'default');
      const entry = Object.assign({}, draft.components[comp.id] || {});
      entry.themeVariants = Object.assign({}, entry.themeVariants || {}, { [PREVIEW_THEME_ID]: baseVariant });
      draft.components[comp.id] = entry;
      draft.componentDefaults[comp.id] = baseVariant;
    }
    draft.touched = new Set(['light', 'dark']);
    paintFields();
    preview();
    AP.ui.toast('Základ témy: ' + preset.name);
  }

  function makeBaseThemeSection() {
    const section = el('div', 'ap-te-base-theme');
    const label = el('label', 'ap-te-control', 'Vychádzať z témy');
    const select = el('select', 'ap-input');
    select.dataset.role = 'baseTheme';
    for (const theme of BASE_THEMES) select.appendChild(new Option(theme.name, theme.id));
    select.value = BASE_THEMES.some((theme) => theme.id === draft.baseTheme) ? draft.baseTheme : 'classic';
    select.addEventListener('change', () => applyBaseTheme(select.value));
    label.append(select);
    section.append(label);
    return section;
  }

  function preview() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      page.themePreview = AP.validateTheme(raw());
      page.previewMode = mode;
      page.componentPreview = clone(draft.components);
      page.profilePreview = Object.assign({}, page.profile, { background: clone(draft.background) });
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
    const baseSelect = box.querySelector('[data-role=baseTheme]');
    if (baseSelect) baseSelect.value = draft.baseTheme;
    paintChecks();
    paintWallpaper();
    paintCardTint();
    paintComponentControls();
  }

  function paintCardTint() {
    if (!box) return;
    const tokens = draft.tokens[mode] || {};
    const color = box.querySelector('[data-role=cardTintCustom]');
    const value = tokens['card-bg'] || '';
    color.value = value || draft.colors[mode].bg2;
    color.disabled = false;
  }

  function paintWallpaper() {
    if (!box) return;
    const slot = draft.background[mode] || {};
    const img = box.querySelector('[data-role=wallpaperPreview]');
    img.hidden = !slot.dataUrl;
    if (slot.dataUrl) img.src = slot.dataUrl; else img.removeAttribute('src');
    box.querySelector('[data-role=wallpaperDim]').value = String(slot.dim == null ? 22 : slot.dim);
    box.querySelector('[data-role=wallpaperTint]').value = slot.tint || AP.compute(Object.assign({}, page.S, { mode })).vars['--bg'] || '#ffffff';
    box.querySelector('[data-role=wallpaperRemove]').disabled = !slot.dataUrl;
    box.querySelector('[data-role=glassEnabled]').checked = !!draft.background.glass;
    box.querySelector('[data-role=glassQuality]').value = draft.background.glassQuality || 'auto';
    box.querySelector('[data-role=glassQuality]').disabled = !draft.background.glass;
  }

  function paintComponentControls() {
    if (!box) return;
    for (const node of box.querySelectorAll('[data-component][data-setting="variant"]')) {
      const cfg = AP.componentConfig({ components: draft.components }, node.dataset.component, PREVIEW_THEME_ID);
      node.value = cfg.variant;
    }
  }

  function setCardTint(value) {
    draft.tokens[mode] = Object.assign({}, draft.tokens[mode] || {});
    if (value) draft.tokens[mode]['card-bg'] = value;
    else delete draft.tokens[mode]['card-bg'];
    if (!Object.keys(draft.tokens[mode]).length) delete draft.tokens[mode];
    draft.touched.add(mode);
    preview();
  }

  function updateComponentVariant(id, variant) {
    const comp = AP.COMPONENT_BY_ID[id];
    if (!comp || !comp.variants.some((item) => item.id === variant)) return;
    const cur = Object.assign({}, draft.components[id] || {});
    cur.themeVariants = Object.assign({}, cur.themeVariants || {}, { [PREVIEW_THEME_ID]: variant });
    draft.components[id] = cur;
    preview();
  }

  function makeWallpaperSection() {
    const section = el('section', 'ap-te-section');
    section.append(el('h3', '', 'Tapeta'));
    section.append(el('p', 'ap-te-note', 'Iba na domovskej stránke. Pre svetlý a tmavý režim zvlášť; JPG, PNG, WebP, GIF alebo AVIF.'));
    const previewRow = el('div', 'ap-te-wallpaper');
    const img = el('img', 'ap-te-wallpaper-preview');
    img.dataset.role = 'wallpaperPreview'; img.alt = 'Náhľad vlastnej tapety'; img.hidden = true;
    const controls = el('div', 'ap-te-wallpaper-controls');
    const file = el('input'); file.type = 'file'; file.accept = 'image/jpeg,image/png,image/webp,image/gif,image/avif,.jpg,.jpeg,.png,.webp,.gif,.avif'; file.hidden = true;
    const upload = el('button', 'ap-btn', 'Nahrať tapetu…'); upload.type = 'button'; upload.addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      const f = file.files && file.files[0]; file.value = '';
      if (!f) return;
      try {
        const prepared = await AP.prepareWallpaper(f);
        draft.background[mode] = Object.assign({}, draft.background[mode], { dataUrl: prepared.dataUrl, stats: prepared.stats });
        preview(); paintWallpaper();
      } catch (error) {
        AP.warn('theme wallpaper upload', error);
        AP.ui.toast(AP.wallpaperError(error));
      }
    });
    const remove = el('button', 'ap-btn', 'Odstrániť tapetu'); remove.type = 'button'; remove.dataset.role = 'wallpaperRemove';
    remove.addEventListener('click', () => { draft.background[mode] = Object.assign({}, draft.background[mode], { dataUrl: '', stats: null }); preview(); paintWallpaper(); });
    controls.append(upload, remove, file); previewRow.append(img, controls); section.append(previewRow);
    const dimLabel = el('label', 'ap-te-control', 'Intenzita prekrytia');
    const dim = el('input'); dim.type = 'range'; dim.min = '0'; dim.max = '90'; dim.step = '1'; dim.dataset.role = 'wallpaperDim';
    dim.addEventListener('input', () => { draft.background[mode].dim = Number(dim.value); preview(); });
    dimLabel.append(dim); section.append(dimLabel);
    const tintLabel = el('label', 'ap-te-control', 'Farba prekrytia');
    const tintWrap = el('span', 'ap-te-inline');
    const tint = el('input'); tint.type = 'color'; tint.dataset.role = 'wallpaperTint';
    tint.addEventListener('input', () => { draft.background[mode].tint = tint.value; preview(); });
    const resetTint = el('button', 'ap-btn', 'Farba témy'); resetTint.type = 'button';
    resetTint.addEventListener('click', () => { draft.background[mode].tint = ''; paintWallpaper(); preview(); });
    tintWrap.append(tint, resetTint); tintLabel.append(tintWrap); section.append(tintLabel);
    section.append(el('h3', 'ap-te-subhead', 'Priehľadnosť'));
    const glassLabel = el('label', 'ap-te-check');
    const glass = el('input'); glass.type = 'checkbox'; glass.dataset.role = 'glassEnabled';
    glass.addEventListener('change', () => { draft.background.glass = glass.checked; paintWallpaper(); preview(); });
    glassLabel.append(glass, document.createTextNode('Priehľadné karty a panely'));
    section.append(glassLabel);
    section.append(el('p', 'ap-te-note', 'Funguje aj bez tapety; s tapetou cez karty presvitá obrázok.'));
    const qualityLabel = el('label', 'ap-te-control', 'Rozostrenie priehľadných plôch');
    const quality = el('select'); quality.dataset.role = 'glassQuality';
    for (const [value, label] of [['auto','Automaticky'],['low','Nízke'],['medium','Stredné'],['high','Vysoké']]) quality.appendChild(new Option(label, value));
    quality.addEventListener('change', () => { draft.background.glassQuality = quality.value; preview(); });
    qualityLabel.append(quality); section.append(qualityLabel);
    return section;
  }

  function makeCardStyleSection() {
    const section = el('section', 'ap-te-section');
    section.append(el('h3', '', 'Odtieň kariet'));
    section.append(el('p', 'ap-te-note', 'Voliteľné. Mení iba farbu kariet, priehľadnosť sa nastavuje v záložke Pozadie.'));
    const row = el('div', 'ap-te-card-tint');
    const color = el('input'); color.type = 'color'; color.dataset.role = 'cardTintCustom';
    color.setAttribute('aria-label', 'Vlastná farba povrchu kariet');
    color.addEventListener('input', () => setCardTint(color.value));
    const reset = el('button', 'ap-btn', 'Použiť farbu témy'); reset.type = 'button';
    reset.addEventListener('click', () => { setCardTint(''); paintCardTint(); });
    row.append(color, reset);
    section.append(row);
    return section;
  }

  function makeComponentsSection() {
    const section = el('section', 'ap-te-section ap-te-components-section');
    section.append(el('p', 'ap-te-note', 'Vzhľad jednotlivých častí AIS pre túto tému. Zmenu hneď vidíš na stránke.'));
    const list = el('div', 'ap-te-component-list');
    for (const group of AP.COMPONENT_GROUPS) {
      const components = AP.COMPONENTS.filter((comp) => comp.group === group.id && comp.variants.length > 1);
      if (!components.length) continue;
      const groupDetails = el('details', 'ap-te-component-group');
      groupDetails.open = group.id === 'layout';
      const summary = el('summary', '', group.name);
      groupDetails.append(summary);
      const groupBody = el('div', 'ap-te-component-group-body');
      for (const comp of components) {
        const cfg = AP.componentConfig({ components: draft.components }, comp.id, PREVIEW_THEME_ID);
        const row = el('label', 'ap-te-component-row');
        const info = el('span', 'ap-te-component-info');
        info.append(el('strong', '', comp.name), el('small', '', comp.description));
        const select = el('select', 'ap-te-component-select');
        select.dataset.component = comp.id;
        select.dataset.setting = 'variant';
        select.setAttribute('aria-label', 'Vzhľad: ' + comp.name);
        for (const variant of comp.variants) select.appendChild(new Option(variant.label, variant.id));
        select.value = cfg.variant;
        select.addEventListener('change', () => updateComponentVariant(comp.id, select.value));
        row.append(info, select);
        groupBody.append(row);
      }
      groupDetails.append(groupBody);
      list.append(groupDetails);
    }
    section.append(list);
    return section;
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


    const nameField = el('label', 'ap-te-name');
    nameField.append(el('span', '', 'Názov témy'));
    const name = el('input', 'ap-input');
    name.maxLength = 40; name.value = draft.name;
    name.addEventListener('input', () => { draft.name = name.value; });
    nameField.appendChild(name);

    const modeRow = el('div', 'ap-te-mode-row');
    modeRow.append(el('span', '', 'Režim'));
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

    const baseThemeSection = makeBaseThemeSection();
    const wallpaperSection = makeWallpaperSection();
    const cardStyleSection = makeCardStyleSection();
    const componentsSection = makeComponentsSection();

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

    const more = el('p', 'ap-te-note ap-te-more');
    const link = el('a', '', 'Ďalšie možnosti v nastaveniach');
    link.href = '#';
    link.addEventListener('click', (e) => { e.preventDefault(); AP.ui.openSettings(); });
    more.append('Nič sa neuloží, kým nestlačíš Uložiť. ', link);

    // Layout: what the theme is (name, base, mode) stays on top, the three kinds of change are
    // tabs, and Uložiť / Zrušiť stay in view at the bottom however far a tab is scrolled.
    const top = el('div', 'ap-te-top');
    top.append(head, nameField, baseThemeSection, modeRow);
    const tabs = el('div', 'ap-te-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Časti témy');
    const body = el('div', 'ap-te-body');
    const colorsPanel = el('div', 'ap-te-tabpanel');
    colorsPanel.append(fields, cardStyleSection, checks);
    const pages = [['colors', 'Farby', colorsPanel], ['background', 'Pozadie', wallpaperSection], ['components', 'Komponenty', componentsSection]];
    const tabButtons = [];
    const select = (id) => {
      for (const [key, , node] of pages) node.hidden = key !== id;
      for (const b of tabButtons) {
        const on = b.dataset.tab === id;
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
      }
      body.scrollTop = 0;
    };
    for (const [key, label, node] of pages) {
      const b = el('button', 'ap-te-tab', label);
      b.type = 'button'; b.dataset.tab = key; b.id = 'ap-te-tab-' + key;
      b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'ap-te-panel-' + key);
      b.addEventListener('click', () => select(key));
      b.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const i = pages.findIndex(([k]) => k === key);
        const next = pages[(i + (e.key === 'ArrowRight' ? 1 : pages.length - 1)) % pages.length][0];
        select(next);
        tabButtons.find((t) => t.dataset.tab === next).focus();
      });
      node.id = 'ap-te-panel-' + key;
      node.setAttribute('role', 'tabpanel');
      node.setAttribute('aria-labelledby', b.id);
      tabButtons.push(b); tabs.appendChild(b); body.appendChild(node);
    }
    select('colors');
    const foot = el('div', 'ap-te-foot');
    foot.append(actions, more);

    panel.append(top, tabs, body, foot);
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
    page.componentPreview = null;
    page.profilePreview = null;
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
    const components = clone(draft.components);
    for (const comp of AP.COMPONENTS) {
      const cfg = components[comp.id];
      if (!cfg || !cfg.themeVariants) continue;
      const themeVariants = Object.assign({}, cfg.themeVariants);
      const selected = themeVariants[PREVIEW_THEME_ID];
      delete themeVariants[PREVIEW_THEME_ID];
      const sharedDefault = cfg.variant || 'default';
      // Back on the shared variant: drop this theme's own exception instead of keeping a stale one.
      if (selected && selected !== sharedDefault) themeVariants[id] = selected;
      else if (selected) delete themeVariants[id];
      if (Object.keys(themeVariants).length) cfg.themeVariants = themeVariants;
      else delete cfg.themeVariants;
      if (!Object.keys(cfg).length) delete components[comp.id];
    }
    // Two stores are written: the profile (wallpaper) and the settings (theme). If the second
    // write fails, the first is rolled back so a failed save leaves nothing half-applied.
    const previousProfile = clone(page.profile);
    const background = clone(draft.background);
    try { page.profile = await AP.saveProfile(Object.assign({}, page.profile, { background })); }
    catch (error) { AP.warn('theme background save', error); AP.ui.toast('Pozadie sa nepodarilo uložiť'); return; }
    try {
      await page.saveSettings({ customThemes, components, theme: id, mode: page.S.mode === 'auto' ? 'auto' : editedMode });
    } catch (error) {
      AP.warn('theme settings save', error);
      try { page.profile = await AP.saveProfile(previousProfile); }
      catch (rollbackError) { AP.warn('theme background rollback', rollbackError); }
      AP.ui.toast('Tému sa nepodarilo uložiť. Skontroluj úložisko a skús to znova.');
      return;
    }
    close();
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
