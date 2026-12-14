// AIS+ settings: schema, validation, storage and sync.
//
// chrome.storage.local
//   settings      – normalized settings (source of truth, mirrored to sync)
//   profile       – nickname, avatar and demo mode; never synced or exported
// chrome.storage.sync
//   sync:core     – everything except component CSS and imported themes
//   sync:comp:<id>, sync:theme:<id> – one item each, so a large one cannot block the rest
(function (g) {
  'use strict';
  const AP = g.AP;

  const SCHEMA = 1;
  const KEY = 'settings';
  const PROFILE_KEY = 'profile';
  const SYNC_CORE = 'sync:core';
  const SYNC_COMP = 'sync:comp:';
  const SYNC_THEME = 'sync:theme:';
  const SYNC_ITEM_MAX = 8000;   // chrome.storage.sync QUOTA_BYTES_PER_ITEM is 8192

  /* ---------- keybinds ---------- */
  const ACTIONS = [
    { id: 'palette', name: 'Otvoriť alebo zavrieť hľadanie', group: 'Všeobecné' },
    { id: 'toggleNotifications', name: 'Otvoriť alebo zavrieť notifikačný panel', group: 'Všeobecné' },
    { id: 'toggleMode', name: 'Prepnúť tmavý a svetlý režim', group: 'Všeobecné' },
    { id: 'openSettings', name: 'Otvoriť nastavenia', group: 'Všeobecné' },
    { id: 'addPage', name: 'Pridať stránku do lišty', group: 'Všeobecné' },
    { id: 'toggleHere', name: 'Vypnúť alebo zapnúť AIS+ na stránke', group: 'Všeobecné' },
    { id: 'goHome', name: 'Otvoriť domovskú stránku', group: 'Navigácia' },
    { id: 'goMail', name: 'Otvoriť poštu', group: 'Navigácia' },
    { id: 'goDocs', name: 'Otvoriť dokumentový server', group: 'Navigácia' },
    { id: 'goSchedule', name: 'Otvoriť rozvrh', group: 'Navigácia' },
    { id: 'goHelp', name: 'Otvoriť pomocníka AIS', group: 'Navigácia' },
    { id: 'reloadMail', name: 'Obnoviť poštu', group: 'Navigácia' },
    { id: 'reloadSchedule', name: 'Obnoviť rozvrh', group: 'Navigácia' },
    { id: 'toggleMailPanel', name: 'Skryť alebo zobraziť panel pošty', group: 'Domovská stránka' },
    { id: 'toggleSchedulePanel', name: 'Skryť alebo zobraziť panel rozvrhu', group: 'Domovská stránka' },
    { id: 'toggleTodoPanel', name: 'Skryť alebo zobraziť panel úloh', group: 'Domovská stránka' },
    { id: 'dump', name: 'Skopírovať štruktúru stránky', group: 'Vývojár' },
    { id: 'pick', name: 'Skopírovať vybraný prvok', group: 'Vývojár' },
  ];
  const ACTION_IDS = new Set(ACTIONS.map((a) => a.id));
  const MOD_KEYS = ['Mod', 'Alt', 'Shift'];
  const KEY_CODE = /^(Key[A-Z]|[A-Z]|Digit[0-9]|F([1-9]|1[0-2])|Numpad[A-Za-z0-9]+|Arrow(Up|Down|Left|Right)|Space|Enter|Escape|Backspace|Tab|Home|End|Page(Up|Down)|Bracket(Left|Right)|Semicolon|Quote|Comma|Period|Slash|Backslash|Minus|Equal)$/;
  // Combinations Chrome and Firefox already use for themselves, on Windows/Linux (Mod = Ctrl;
  // the Mac equivalent, with Cmd instead of Ctrl, matches for the ones that carry over — a few
  // Mac-only ones, like Cmd+Q, aren't reachable through this grammar at all and so need nothing
  // here). Grouped by what they do, so a missing one is easy to place and add. Not exhaustive —
  // only what's common to both browsers and common enough to be worth blocking outright; the
  // note under "Klikni na skratku…" covers the rest, that this list can't reasonably enumerate
  // (OS shortcuts, other extensions, screen readers, …).
  // Deliberately NOT here: Mod+K and Mod+Shift+M — Chrome's own bindings for those two, but
  // AIS+'s own default shortcuts (search, dark/light) already claim them, and that's by design.
  const RESERVED_COMBOS = new Set([
    // Editing, page and window basics
    'Mod+C', 'Mod+V', 'Mod+X', 'Mod+A', 'Mod+Z', 'Mod+Y', 'Mod+S', 'Mod+P', 'Mod+F', 'Mod+G', 'Mod+Shift+G',
    'Mod+U', 'Mod+L',
    // Tabs and windows
    'Mod+T', 'Mod+W', 'Mod+Shift+W', 'Mod+N', 'Mod+Shift+N', 'Mod+Shift+T', 'Mod+Tab', 'Mod+Shift+Tab',
    'Mod+Digit1', 'Mod+Digit2', 'Mod+Digit3', 'Mod+Digit4', 'Mod+Digit5',
    'Mod+Digit6', 'Mod+Digit7', 'Mod+Digit8', 'Mod+Digit9',
    // Bookmarks and history
    'Mod+D', 'Mod+Shift+D', 'Mod+H', 'Mod+J',
    // Reload and zoom
    'Mod+R', 'Mod+Shift+R', 'Mod+Minus', 'Mod+Equal', 'Mod+Digit0',
    // Back/forward, dev tools, full screen
    'Alt+ArrowLeft', 'Alt+ArrowRight', 'Mod+Shift+I', 'Mod+Shift+J', 'Mod+Shift+C', 'Alt+F4', 'F5', 'F11', 'F12',
  ]);
  const canonKey = (k) => (/^Key[A-Z]$/.test(k) ? k.slice(3) : k);
  function parseCombo(combo) {
    if (typeof combo !== 'string' || !combo) return null;
    const tokens = combo.split('+');
    if (tokens.length > 4) return null;
    const mods = [], keys = [];
    for (const token of tokens) {
      if (MOD_KEYS.includes(token)) { if (mods.includes(token)) return null; mods.push(token); }
      else if (KEY_CODE.test(token)) keys.push(canonKey(token));
      else return null;
    }
    if (keys.length !== 1) return null;
    if (!mods.length && !/^F([1-9]|1[0-2])$/.test(keys[0])) return null;
    return { mods, key: keys[0] };
  }
  const isValidCombo = (combo) => !!parseCombo(combo);
  const isReservedCombo = (combo) => RESERVED_COMBOS.has(combo);
  function comboFromEvent(e) {
    const code = String((e && e.code) || '');
    if (!code || /^(Control|Shift|Alt|Meta)(Left|Right)$/.test(code)) return '';
    const mods = [];
    if (e.ctrlKey || e.metaKey) mods.push('Mod');
    if (e.altKey) mods.push('Alt');
    if (e.shiftKey) mods.push('Shift');
    const combo = mods.concat(canonKey(code)).join('+');
    return isValidCombo(combo) ? combo : '';
  }
  function findKeybindConflict(list) {
    const seen = new Set();
    for (const k of list || []) { if (seen.has(k.combo)) return k.combo; seen.add(k.combo); }
    return null;
  }

  /* ---------- links ---------- */
  const ICONS = {
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    cap: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11.5V16c3 2.5 9 2.5 12 0v-4.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  };
  const ICON_LABELS = { link: 'Odkaz', mail: 'Pošta', file: 'Dokument', folder: 'Priečinok', star: 'Hviezda', book: 'Kniha', calendar: 'Kalendár', cap: 'Štúdium', user: 'Osoba', chat: 'Chat' };
  // The documents preset used to open the list of new documents; it now opens the document tree.
  // Only the untouched old preset is moved, a link the person changed is left alone.
  const oldDocsPreset = (l) => (l.id === 'preset-docs' && l.url === '/auth/dok_server/nove_dok.pl?lang=sk') ? Object.assign({}, l, { url: '/auth/dok_server/index.pl?lang=sk' }) : l;
  const PRESETS = [
    { id: 'preset-mail', name: 'Pošta', url: '/auth/posta/slozka.pl?lang=sk', icon: 'mail', hideOriginal: false },
    { id: 'preset-docs', name: 'Dokumentový server', url: '/auth/dok_server/index.pl?lang=sk', icon: 'file', hideOriginal: false },
  ];
  function cleanUrl(u) {
    u = String(u || '').trim();
    if (/^\/(?!\/)/.test(u)) return u;
    if (/^https?:\/\/[^\s]+$/i.test(u)) return u;
    if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(u)) return 'https://' + u;
    return null;
  }
  function cleanLink(l) {
    if (!l || typeof l !== 'object') return null;
    const url = cleanUrl(l.url);
    const name = String(l.name || '').trim().slice(0, 40);
    if (!url || !name) return null;
    return {
      id: String(l.id || '').slice(0, 24) || AP.uid(), name, url,
      icon: Object.hasOwn(ICONS, l.icon) ? l.icon : 'link', hideOriginal: !!l.hideOriginal,
    };
  }

  /* ---------- defaults ---------- */
  const DEFAULTS = {
    schema: SCHEMA,
    enabled: true,
    theme: 'classic',
    mode: 'light',
    modeSchedule: { enabled: false, lightAt: '07:00', darkAt: '19:00' },
    pastel: '#be185d',
    biosColor: '#e11d35',
    custom: { accent: '', link: '', radius: '', font: '' },
    logo: '',
    ui: {
      aisLogo: true, hideOperinfo: false, hideCrumbButtons: false, noticesVisibility: 'show', mail: true, schedule: true, todo: true,
      pomodoro: false,
      today: true, notifications: true, notificationTile: false, notificationBlocks: ['alerts', 'schedule', 'tasks'],
      layout: 'wide',
      // Ordered list of visible home panels. Notifications are deliberately not a dashboard tile.
      order: ['today', 'mail', 'schedule', 'todo'],
      featured: 'schedule', // retained for compatibility with older exports; no longer used by layout.
      colorblind: 'off', badgeColor: 'off', badgeCustomColor: '#3f74d9',
      scheduleDay: 'today', scheduleFormat: 'compact', scheduleGroups: '',
    },
    // Minutes. Kept out of ui because they are the widget's own numbers, not its placement.
    pomodoro: { work: 25, brk: 5 },
    // Greeting and signature put into an AIS mail being written; empty means nothing is added.
    compose: { greeting: '', signature: '', onNew: true, onReply: true },
    links: PRESETS,
    keybinds: [
      { id: 'kb-palette', combo: 'Mod+K', action: 'palette' },
      { id: 'kb-mode', combo: 'Mod+Shift+M', action: 'toggleMode' },
      { id: 'kb-notifications', combo: 'Alt+Shift+N', action: 'toggleNotifications' },
    ],
    disabledPages: [],
    customThemes: {},
    components: {},
    funUnlocked: false,
    updateCheck: false,
  };
  const PROFILE_DEFAULTS = {
    nick: '', avatar: { mode: 'original', dataUrl: '', url: '', source: '', crop: null },
    background: { mode: 'off', dataUrl: '', dim: 22, tint: '', glass: false, glassQuality: 'auto' },
    demo: false,
  };

  /* ---------- validation ---------- */
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const bool = (v, def) => (typeof v === 'boolean' ? v : def);
  const num = (v, lo, hi, def) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; };
  const oneOf = (v, list, def) => (list.includes(v) ? v : def);
  // Ordered list of home widgets. Missing entries mean that a panel is intentionally hidden.
  // The retired notifications tile is filtered out when reading settings from older versions.
  const PANELS = ['today', 'mail', 'todo', 'pomodoro', 'schedule'];
  const NOTIFICATION_BLOCKS = ['alerts', 'schedule', 'tasks', 'mail'];
  function notificationBlockOrder(value) {
    if (!Array.isArray(value)) return DEFAULTS.ui.notificationBlocks.slice();
    return value.filter((id, i, all) => NOTIFICATION_BLOCKS.includes(id) && all.indexOf(id) === i).slice(0, NOTIFICATION_BLOCKS.length);
  }
  const panelOrder = (v) => {
    if (!Array.isArray(v)) return DEFAULTS.ui.order.slice();
    const seen = [];
    for (const x of v) if (PANELS.includes(x) && !seen.includes(x)) seen.push(x);
    // Older layouts predate the Today summary. Add it only when migrating a non-empty legacy list;
    // an intentionally empty list in the new editor must remain empty.
    if (seen.length && !seen.includes('today') && !v.includes('notifications')) seen.unshift('today');
    return seen.slice(0, PANELS.length);
  };
  const hex = (v, def) => (AP.HEX.test(String(v || '')) ? String(v).toLowerCase() : def);
  const str = (v, max) => String(v == null ? '' : v).slice(0, max);

  function validatePalette(p) {
    if (!isObj(p)) return null;
    const out = {};
    for (const k of AP.PALETTE_KEYS) { if (!AP.HEX.test(String(p[k] || ''))) return null; out[k] = String(p[k]).toLowerCase(); }
    return out;
  }
  /** Imported theme JSON: { name, tagline, radius, font, colors: { dark, light } }. */
  function validateTheme(raw) {
    if (!isObj(raw)) return null;
    const colors = isObj(raw.colors) ? raw.colors : raw;
    const dark = validatePalette(colors.dark), light = validatePalette(colors.light);
    if (!dark || !light) return null;
    const r = Number(raw.radius);
    const tokens = {};
    const rawTokens = isObj(raw.tokens) ? raw.tokens : {};
    for (const mode of ['light', 'dark']) {
      const modeTokens = isObj(rawTokens[mode]) ? rawTokens[mode] : {};
      const cleanTokens = {};
      for (const key of AP.THEME_TOKEN_KEYS || []) {
        if (AP.HEX.test(String(modeTokens[key] || ''))) cleanTokens[key] = String(modeTokens[key]).toLowerCase();
      }
      if (Object.keys(cleanTokens).length) tokens[mode] = cleanTokens;
    }
    return {
      name: str(raw.name || 'Vlastná téma', 40).replace(/[<>]/g, '').trim() || 'Vlastná téma',
      tagline: str(raw.tagline, 80).replace(/[<>]/g, ''),
      radius: Number.isFinite(r) ? Math.min(28, Math.max(0, Math.round(r))) : 12,
      font: str(raw.font, 160).replace(/[;{}<>]/g, ''),
      group: 'custom',
      dark, light,
      tokens,
      // The theme's own CSS (shapes, decoration), applied while the theme is active. A list of
      // lines is accepted too, which is easier to write by hand than one escaped JSON string.
      css: AP.sanitizeCss(Array.isArray(raw.css) ? raw.css.map(String).join('\n') : raw.css, 60000).trim(),
    };
  }
  function normalizeComponents(raw) {
    const out = {};
    if (!isObj(raw)) return out;
    for (const [id, cfg] of Object.entries(raw)) {
      const comp = AP.COMPONENT_BY_ID[id];
      if (!comp || !isObj(cfg)) continue;
      const entry = {};
      const variant = comp.variants.some((x) => x.id === cfg.variant) ? cfg.variant : 'default';
      if (variant !== 'default') entry.variant = variant;
      const mode = oneOf(cfg.mode, AP.COMPONENT_MODES, 'default');
      if (mode !== 'default' && id !== 'global') entry.mode = mode;
      const css = AP.sanitizeCss(cfg.css).trim();
      if (css) entry.css = css;
      if (cfg.perTheme === true) entry.perTheme = true;
      if (isObj(cfg.themeCss)) {
        const tc = {};
        for (const [t, c] of Object.entries(cfg.themeCss)) {
          const clean = AP.sanitizeCss(c).trim();
          if (clean && /^[\w-]{1,24}$/.test(t)) tc[t] = clean;
        }
        if (Object.keys(tc).length) entry.themeCss = tc;
      }
      if (Object.keys(entry).length) out[id] = entry;
    }
    return out;
  }

  /** Normalizes raw settings; unknown or invalid values fall back to defaults. */
  function normalize(raw) {
    const s = isObj(raw) ? raw : {};
    const ui = isObj(s.ui) ? s.ui : {};
    const custom = isObj(s.custom) ? s.custom : {};
    const customThemes = {};
    if (isObj(s.customThemes)) {
      for (const [id, th] of Object.entries(s.customThemes).slice(0, 20)) {
        const v = validateTheme(th);
        if (v && /^c-[\w-]{1,20}$/.test(id)) customThemes[id] = v;
      }
    }
    const theme = typeof s.theme === 'string' && (AP.THEMES[s.theme] || customThemes[s.theme]) ? s.theme : DEFAULTS.theme;
    const links = Array.isArray(s.links) ? s.links.slice(0, 24).map(cleanLink).filter(Boolean).map(oldDocsPreset) : DEFAULTS.links.map((l) => Object.assign({}, l));
    const radius = custom.radius === '' || custom.radius == null ? '' : Math.round(Number(custom.radius));
    const keybinds = Array.isArray(s.keybinds)
      ? s.keybinds.slice(0, 30)
        .map((k) => ({ id: str(k && k.id, 24) || AP.uid(), combo: str(k && k.combo, 40).trim(), action: str(k && k.action, 40) }))
        .filter((k) => isValidCombo(k.combo) && !isReservedCombo(k.combo)
          && (ACTION_IDS.has(k.action) || (k.action.startsWith('goLink:') && links.some((l) => l.id === k.action.slice(7)))))
        .filter((k, i, arr) => arr.findIndex((x) => x.combo === k.combo) === i)
      : DEFAULTS.keybinds.map((k) => Object.assign({}, k));
    const order = panelOrder(ui.order).filter((id) => bool(ui[id], DEFAULTS.ui[id]));
    return {
      schema: SCHEMA,
      enabled: bool(s.enabled, DEFAULTS.enabled),
      theme,
      mode: oneOf(s.mode, ['dark', 'light', 'auto'], DEFAULTS.mode),
      modeSchedule: (() => {
        const m = isObj(s.modeSchedule) ? s.modeSchedule : {};
        const time = (v, def) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || '')) ? String(v) : def;
        const lightAt = time(m.lightAt, DEFAULTS.modeSchedule.lightAt);
        const darkAt = time(m.darkAt, DEFAULTS.modeSchedule.darkAt);
        return { enabled: bool(m.enabled, false) && lightAt !== darkAt, lightAt, darkAt };
      })(),
      pastel: hex(s.pastel, DEFAULTS.pastel),
      biosColor: hex(s.biosColor, DEFAULTS.biosColor),
      custom: {
        accent: hex(custom.accent, ''),
        link: hex(custom.link, ''),
        radius: Number.isFinite(radius) ? Math.min(28, Math.max(0, radius)) : '',
        font: str(custom.font, 160).replace(/[;{}<>]/g, ''),
      },
      logo: typeof s.logo === 'string' && /^data:image\/(?:png|jpeg|webp|svg\+xml);base64,/i.test(s.logo) && s.logo.length <= 60000 ? s.logo : '',
      ui: {
        aisLogo: bool(ui.aisLogo, DEFAULTS.ui.aisLogo),
        hideOperinfo: bool(ui.hideOperinfo, DEFAULTS.ui.hideOperinfo),
        hideCrumbButtons: bool(ui.hideCrumbButtons, DEFAULTS.ui.hideCrumbButtons),
        noticesVisibility: oneOf(ui.noticesVisibility, ['show', 'hide-warnings', 'hide-all'], DEFAULTS.ui.noticesVisibility),
        // How the panels above the cards are arranged. 'wide' is the long-standing one.
        layout: oneOf(ui.layout, ['wide', 'side', 'two', 'stack'], DEFAULTS.ui.layout),
        order,
        featured: oneOf(ui.featured, PANELS, DEFAULTS.ui.featured),
        pomodoro: order.includes('pomodoro'),
        today: order.includes('today'),
        notifications: bool(ui.notifications, DEFAULTS.ui.notifications),
        notificationTile: false,
        notificationBlocks: notificationBlockOrder(ui.notificationBlocks),
        mail: order.includes('mail'),
        schedule: order.includes('schedule'),
        todo: order.includes('todo'),
        colorblind: oneOf(ui.colorblind, ['off', 'deuteranopia', 'protanopia', 'tritanopia', 'achromatopsia'], 'off'),
        badgeColor: oneOf(ui.badgeColor, ['off', 'accent', 'warn', 'crit', 'custom'], 'off'),
        badgeCustomColor: hex(ui.badgeCustomColor, DEFAULTS.ui.badgeCustomColor),
        scheduleDay: oneOf(ui.scheduleDay, ['today', 'tomorrow', 'week'], DEFAULTS.ui.scheduleDay),
        scheduleFormat: oneOf(ui.scheduleFormat, ['compact', 'grid'], DEFAULTS.ui.scheduleFormat),
        scheduleGroups: str(ui.scheduleGroups, 200),
      },
      // undefined, not null: Number(null) is 0, which is finite and would clamp to the minimum
      // rather than fall through to the default.
      pomodoro: {
        work: num(isObj(s.pomodoro) ? s.pomodoro.work : undefined, 1, 120, DEFAULTS.pomodoro.work),
        brk: num(isObj(s.pomodoro) ? s.pomodoro.brk : undefined, 1, 60, DEFAULTS.pomodoro.brk),
      },
      compose: (() => {
        const c = isObj(s.compose) ? s.compose : {};
        const text = (v) => str(v, 600).replace(/\r\n?/g, '\n');
        return { greeting: text(c.greeting), signature: text(c.signature), onNew: bool(c.onNew, true), onReply: bool(c.onReply, true) };
      })(),
      links,
      keybinds,
      disabledPages: Array.isArray(s.disabledPages)
        ? [...new Set(s.disabledPages.map((p) => str(p, 300)).filter((p) => p.startsWith('/')))].slice(0, 200) : [],
      customThemes,
      components: normalizeComponents(s.components),
      funUnlocked: bool(s.funUnlocked, false),
      updateCheck: bool(s.updateCheck, false),
    };
  }

  function normalizeProfile(raw) {
    const p = isObj(raw) ? raw : {};
    const av = isObj(p.avatar) ? p.avatar : {};
    const mode = oneOf(av.mode, ['original', 'custom', 'url'], 'original');
    const crop = isObj(av.crop) ? { zoom: num(av.crop.zoom, 1, 4, 1), x: num(av.crop.x, -1, 1, 0), y: num(av.crop.y, -1, 1, 0) } : null;
    const isImage = (v) => typeof v === 'string' && /^data:image\//.test(v);
    const bgRaw = isObj(p.background) ? p.background : {};
    const isHex = (v) => /^#[0-9a-f]{6}$/i.test(String(v || ''));
    // One wallpaper per mode.
    const bgSlot = (raw) => {
      const r = isObj(raw) ? raw : {};
      const dataUrl = isImage(r.dataUrl) ? r.dataUrl : '';
      const st = isObj(r.stats) ? r.stats : null;
      return {
        dataUrl,
        // null and '' would read as 0 through Number() and clamp instead of falling to the default.
        dim: num(r.dim == null || r.dim === '' ? undefined : r.dim, 0, 90, 22),
        // Empty means the theme's own page colour, which is what keeps text readable by default.
        tint: isHex(r.tint) ? String(r.tint).toLowerCase() : '',
        // Average colour of the picture and of its darkest and brightest tenth, measured when it is
        // uploaded; the settings page judges the text contrast against them.
        stats: dataUrl && st && isHex(st.lo) && isHex(st.hi)
          ? Object.assign({ lo: st.lo.toLowerCase(), hi: st.hi.toLowerCase() }, isHex(st.mean) ? { mean: st.mean.toLowerCase() } : {})
          : null,
      };
    };
    return {
      nick: str(p.nick, 40).trim(),
      avatar: {
        mode,
        dataUrl: mode === 'custom' && isImage(av.dataUrl) ? av.dataUrl : '',
        url: mode === 'url' && /^https:\/\/\S+$/i.test(String(av.url || '')) ? av.url : '',
        source: mode === 'custom' && isImage(av.source) ? av.source : '',
        crop: mode === 'custom' ? crop : null,
      },
      background: {
        light: bgSlot(bgRaw.light),
        dark: bgSlot(bgRaw.dark),
        glass: bool(bgRaw.glass, false),
        // How hard the translucency is allowed to work the machine. The blur behind a surface is
        // repainted constantly and is what costs; 'low' drops it and keeps the transparency.
        glassQuality: oneOf(bgRaw.glassQuality, ['auto', 'low', 'medium', 'high'], 'auto'),
      },
      // Own pictures for the home-page cards, by card id (sekce-41 …), in every theme.
      icons: Object.fromEntries((isObj(p.icons) ? Object.entries(p.icons) : [])
        .filter(([id, v]) => /^[\w-]{1,40}$/.test(id) && /^data:image\/(png|jpeg|webp);base64,/.test(String(v || '')) && String(v).length <= 400000)
        .slice(0, 60)),
      demo: bool(p.demo, false),
    };
  }

  /* ---------- storage ---------- */
  const hasStorage = () => typeof chrome !== 'undefined' && !!(chrome.storage && chrome.storage.local && chrome.storage.sync);
  const bytes = (v) => { try { return new TextEncoder().encode(JSON.stringify(v)).length; } catch (_) { return Infinity; } };

  function toSyncItems(n) {
    const core = Object.assign({}, n);
    delete core.components;
    delete core.customThemes;
    core.componentIds = Object.keys(n.components);
    core.themeIds = Object.keys(n.customThemes);
    const items = { [SYNC_CORE]: core };
    const skipped = [];
    if (bytes({ [SYNC_CORE]: core }) > SYNC_ITEM_MAX) { delete core.logo; skipped.push('logo'); }
    for (const [id, cfg] of Object.entries(n.components)) {
      const key = SYNC_COMP + id;
      if (bytes({ [key]: cfg }) > SYNC_ITEM_MAX) skipped.push(id); else items[key] = cfg;
    }
    for (const [id, th] of Object.entries(n.customThemes)) {
      const key = SYNC_THEME + id;
      if (bytes({ [key]: th }) > SYNC_ITEM_MAX) skipped.push(id); else items[key] = th;
    }
    return { items, skipped };
  }

  /**
   * Rebuilds settings from sync items. Entries listed in the core but missing as
   * items were too large to sync, so the local copy (if given) is kept for them.
   */
  function fromSyncItems(all, local) {
    const core = isObj(all[SYNC_CORE]) ? all[SYNC_CORE] : null;
    if (!core) return null;
    const components = {}, customThemes = {};
    for (const id of Array.isArray(core.componentIds) ? core.componentIds : []) {
      if (all[SYNC_COMP + id]) components[id] = all[SYNC_COMP + id];
      else if (local && local.components[id]) components[id] = local.components[id];
    }
    for (const id of Array.isArray(core.themeIds) ? core.themeIds : []) {
      if (all[SYNC_THEME + id]) customThemes[id] = all[SYNC_THEME + id];
      else if (local && local.customThemes[id]) customThemes[id] = local.customThemes[id];
    }
    const merged = Object.assign({}, core, { components, customThemes });
    if (!('logo' in core) && local) merged.logo = local.logo;
    return normalize(merged);
  }

  async function readSync() {
    const all = await chrome.storage.sync.get(null).catch((e) => { AP.debug('sync get', e); return {}; });
    const out = {};
    for (const [k, v] of Object.entries(all || {})) if (k === SYNC_CORE || k.startsWith(SYNC_COMP) || k.startsWith(SYNC_THEME)) out[k] = v;
    return out;
  }

  async function load() {
    if (!hasStorage()) return normalize(null);
    const r = await chrome.storage.local.get(KEY).catch((e) => { AP.debug('local get', e); return {}; });
    if (r && r[KEY]) return normalize(r[KEY]);
    const fromSync = fromSyncItems(await readSync(), null);   // fresh install on another device
    if (fromSync) {
      await chrome.storage.local.set({ [KEY]: fromSync }).catch((e) => AP.debug('local set', e));
      return fromSync;
    }
    return normalize(null);
  }

  /** Saves settings locally and mirrors them to sync. Only changed sync items are written. */
  async function save(state) {
    const n = normalize(state);
    if (!hasStorage()) return { state: n, ok: true, syncOk: true, skipped: [] };
    const ok = await chrome.storage.local.set({ [KEY]: n }).then(() => true, (e) => { AP.warn('save', e); return false; });
    const { items, skipped } = toSyncItems(n);
    let syncOk = true;
    try {
      const current = await readSync();
      const stale = Object.keys(current).filter((k) => !(k in items));
      const changed = {};
      for (const [k, v] of Object.entries(items)) if (JSON.stringify(current[k]) !== JSON.stringify(v)) changed[k] = v;
      if (stale.length) await chrome.storage.sync.remove(stale);
      if (Object.keys(changed).length) await chrome.storage.sync.set(changed);
    } catch (e) { AP.debug('sync save', e); syncOk = false; }
    return { state: n, ok, syncOk, skipped };
  }

  async function loadProfile() {
    if (!hasStorage()) return normalizeProfile(null);
    const r = await chrome.storage.local.get(PROFILE_KEY).catch(() => ({}));
    return normalizeProfile(r && r[PROFILE_KEY]);
  }
  async function saveProfile(p) {
    const n = normalizeProfile(p);
    if (hasStorage()) await chrome.storage.local.set({ [PROFILE_KEY]: n });
    return n;
  }

  /** Settings for the export file. Profile data (nickname, photo, demo) is never included. */
  function exportState(s) {
    return Object.assign({ app: 'AIS+' }, normalize(s));
  }

  Object.assign(AP, {
    SCHEMA, KEY, PROFILE_KEY, SYNC_CORE, SYNC_COMP, SYNC_THEME, SYNC_ITEM_MAX,
    ACTIONS, isValidCombo, isReservedCombo, comboFromEvent, findKeybindConflict,
    ICONS, ICON_LABELS, PRESETS, cleanUrl, cleanLink,
    PANELS, NOTIFICATION_BLOCKS, DEFAULTS, PROFILE_DEFAULTS, normalize, normalizeProfile, validateTheme,
    toSyncItems, fromSyncItems, readSync, load, save, loadProfile, saveProfile, exportState,
  });
})(self);
