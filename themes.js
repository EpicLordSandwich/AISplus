// Spoločné pre content script, popup aj nastavenia: témy, výpočet CSS premenných, ukladanie, i18n.
// Toto je jediné „jadro“ betterAIS, všetko ostatné len číta BU.*.
(function (g) {
  'use strict';

  // Spoločný pomocník pre „ignorované“ výnimky (jedno miesto, nie kópia boilerplate).
  // Zaznamená príčinu (debug), aby bolo možné diagnostikovať problémy, ale nespadne.
  const swallow = (e) => { try { if (e) console.debug('betterAIS:swallowed', e); } catch (err) { void err; } };
  g.swallow = swallow;

  // P(bg0 hlavička, bg pozadie, bg2 karty, bg3 hlavičky kariet/hover, border, text, muted, link, accent, info, warn, crit)
  // onAccent sa vždy dopočíta automaticky z accentu ( funkcia contrast() ), ručne sa neuvádza.
  const P = (bg0, bg, bg2, bg3, border, text, muted, link, accent, info, warn, crit) =>
    ({ bg0, bg, bg2, bg3, border, text, muted, link, accent, info, warn, crit });

  const ROUND = 'ui-rounded, "SF Pro Rounded", "Nunito", "Segoe UI", system-ui, sans-serif';

  const THEMES = {
    classic: {
      name: 'Default', tagline: 'Teplé neutrálne tóny', radius: 12, font: '', group: 'general',
      dark:  P('#1f1e1d', '#262624', '#2f2e2c', '#3a3936', '#4a4844', '#f0eee6', '#b8b5aa', '#8cb4e6', '#3f74d9', '#5b9bf0', '#e0a73e', '#e8756c'),
      light: P('#ebe8de', '#f5f4ee', '#ffffff', '#ece9df', '#d9d5c7', '#2b2a27', '#6b675d', '#1f5fbf', '#3f74d9', '#2e6ccb', '#966319', '#c53b30'),
    },
    none: {
      name: 'None', tagline: 'Bez vzhľadu – pošta, rozvrh a ďalšie funkcie zostávajú', radius: 0, font: '', group: 'general',
      dark:  P('#000000', '#000000', '#0a0a0a', '#141414', '#2a2a2a', '#f5f5f5', '#9a9a9a', '#b0b0b0', '#ffffff', '#b0b0b0', '#d4a843', '#e83c43'),
      light: P('#ffffff', '#f7f7f7', '#ffffff', '#efefef', '#dcdcdc', '#111111', '#666666', '#444444', '#111111', '#444444', '#8a6a20', '#c93a3a'),
    },
    stu: {
      name: 'Faculty Electrical', tagline: 'Elektrotechnika a informatika', radius: 12, font: '', group: 'stu', bar: { color: '#0039A6', text: '#ffffff' },
      dark:  P('#1f1e1d', '#262624', '#2f2e2c', '#3a3936', '#4a4844', '#f0eee6', '#b8b5aa', '#85a0ff', '#2f6bff', '#5b9bf0', '#e0a73e', '#e8756c'),
      light: P('#dbe4fb', '#f2f5fd', '#ffffff', '#e3e9fb', '#c6d0f1', '#0f1a42', '#4d5a89', '#1c4ac4', '#2f5fe0', '#2759df', '#98641a', '#c93a3a'),
    },
    nostalgia: {
      name: 'Nostalgia', tagline: 'Pôvodný AIS: vypnutý plugin, len bordová hlavička', radius: 0, font: 'Tahoma, Verdana, Arial, sans-serif', bar: { color: '#831135', text: '#ffffff' }, group: 'fun',
      dark:  P('#2a0e18', '#160f12', '#1f1619', '#2a1f23', '#3d2c31', '#ffffff', '#cfc6c8', '#8ec5ff', '#b8405e', '#7fb8ff', '#e8b45a', '#ff8a7a'),
      light: P('#f3e6ea', '#ffffff', '#fffdfa', '#f2f2f2', '#d9d9d9', '#333333', '#666666', '#831135', '#831135', '#1565c0', '#8a5a00', '#b3261e'),
    },
    minimal: {
      name: 'Minimal (OLED)', tagline: 'Čistá čiernobiela, OLED čierna, bez farebného akcentu', radius: 4, font: 'system-ui, -apple-system, "Segoe UI", "Helvetica Neue", Arial, "DejaVu Sans", sans-serif', group: 'general',
      dark:  P('#000000', '#000000', '#0a0a0a', '#141414', '#2a2a2a', '#f5f5f5', '#9a9a9a', '#b0b0b0', '#ffffff', '#b0b0b0', '#d4a843', '#e83c43'),
      light: P('#ffffff', '#f7f7f7', '#ffffff', '#efefef', '#dcdcdc', '#111111', '#666666', '#444444', '#111111', '#444444', '#8a6a20', '#c93a3a'),
    },
    cool: {
      name: 'Chladná', tagline: 'Chladné modrosivé, oceánske tóny', radius: 10, font: '', group: 'general',
      dark:  P('#151c24', '#1b2430', '#232e3d', '#2d3a4d', '#3a4a60', '#e6edf5', '#9fb0c8', '#7fb2ff', '#4a90d9', '#7fb8ff', '#e0a73e', '#ff8a7a'),
      light: P('#e6edf5', '#f0f4fa', '#ffffff', '#e2eaf4', '#c8d4e4', '#1b2430', '#4d5f78', '#2a6bb0', '#2f6fe0', '#2769df', '#98641a', '#c93a3a'),
    },
  mtf: {
      name: 'Faculty Materials', tagline: 'Materiálové technológie', radius: 12, font: '', group: 'stu', bar: { color: '#C82218', text: '#ffffff' },
      dark:  P('#1f1e1d', '#262624', '#2f2e2c', '#3a3936', '#4a4844', '#f0eee6', '#b8b5aa', '#f18585', '#ff6b6b', '#5b9bf0', '#e0a73e', '#e8756c'),
      light: P('#fde8e8', '#ffffff', '#fffafa', '#fde0e0', '#f0b0b0', '#330808', '#662020', '#c02018', '#e72b1e', '#1565c0', '#8a5a00', '#b3261e'),
    },
  svf: {
      name: 'Faculty Civil', tagline: 'Stavebníctvo', radius: 12, font: '', group: 'stu', bar: { color: '#B05A00', text: '#ffffff' },
      dark:  P('#1f1e1d', '#262624', '#2f2e2c', '#3a3936', '#4a4844', '#f0eee6', '#b8b5aa', '#ff9a4d', '#ffb070', '#5b9bf0', '#e0a73e', '#e8756c'),
      light: P('#fff3e6', '#ffffff', '#fffaf5', '#ffe8d6', '#f0c4a8', '#331808', '#663818', '#aa4f00', '#e56d00', '#1565c0', '#8a5a00', '#b3261e'),
    },
  fchpt: {
      name: 'Faculty Chemistry', tagline: 'Chemická a potravinárska technológia', radius: 12, font: '', group: 'stu', bar: { color: '#ECC200', text: '#333333' },
      dark:  P('#1f1e1d', '#262624', '#2f2e2c', '#3a3936', '#4a4844', '#f0eee6', '#b8b5aa', '#e8d44d', '#f0e070', '#5b9bf0', '#e0a73e', '#e8756c'),
      light: P('#fffbe6', '#ffffff', '#fffdf2', '#fff8d6', '#f0e6a8', '#332e08', '#665c18', '#856e00', '#af8f00', '#1565c0', '#8a5a00', '#b3261e'),
    },
  fad: {
      name: 'Faculty Architecture', tagline: 'Architektúra a dizajn', radius: 12, font: '', group: 'stu', bar: { color: '#007A2D', text: '#ffffff' },
      dark:  P('#1f1e1d', '#262624', '#2f2e2c', '#3a3936', '#4a4844', '#f0eee6', '#b8b5aa', '#4ade80', '#70e090', '#5b9bf0', '#e0a73e', '#e8756c'),
      light: P('#e8f5ec', '#ffffff', '#f5faf6', '#e0f0e6', '#a8d8b8', '#083318', '#186630', '#007a2e', '#009b3a', '#1565c0', '#8a5a00', '#b3261e'),
    },
  fiit: {
      name: 'Faculty IT', tagline: 'Informatika a informačné technológie', radius: 12, font: '', group: 'stu', bar: { color: '#007A9E', text: '#ffffff' },
      dark:  P('#1f1e1d', '#262624', '#2f2e2c', '#3a3936', '#4a4844', '#f0eee6', '#b8b5aa', '#4ac8f0', '#70d0f0', '#5b9bf0', '#e0a73e', '#e8756c'),
      light: P('#e6f6fc', '#ffffff', '#f5fcfe', '#d6f0fa', '#a8daf0', '#082833', '#185066', '#007195', '#009acd', '#1565c0', '#8a5a00', '#b3261e'),
    },
  sjf: {
      name: 'Faculty Mechanical', tagline: 'Strojníctvo', radius: 12, font: '', group: 'stu', bar: { color: '#747678', text: '#ffffff' },
      dark:  P('#1f1e1d', '#262624', '#2f2e2c', '#3a3936', '#4a4844', '#f0eee6', '#b8b5aa', '#a4a4a4', '#b0b0b0', '#5b9bf0', '#e0a73e', '#e8756c'),
      light: P('#f0f0f0', '#ffffff', '#f8f8f8', '#e8e8e8', '#c8c8c8', '#222222', '#555555', '#5a5c5e', '#747678', '#1565c0', '#8a5a00', '#b3261e'),
    },
  softbrown: {
      name: 'Soft Brown', tagline: 'Tmavohnedý, mäkký a teplý', radius: 10, font: '', group: 'general',
      dark:  P('#241a12', '#2c2218', '#362a1e', '#443426', '#5a4634', '#f2e8dc', '#c4b09a', '#d4a574', '#b8743a', '#9ed08c', '#e0a73e', '#e8756c'),
      light: P('#f2e8dc', '#faf3ea', '#ffffff', '#f0e4d4', '#e0d2be', '#2c241d', '#726350', '#8a5a2a', '#8b5a2b', '#407755', '#956111', '#9d0006'),
    },
  highcontrast: {
      name: 'Vysoký kontrast', tagline: 'Maximálny kontrast, prístupnosť', radius: 4, font: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', group: 'general',
      dark:  P('#000000', '#000000', '#0a0a0a', '#141414', '#ffffff', '#ffffff', '#ffffff', '#66ccff', '#66ccff', '#66ccff', '#ffcc00', '#ff6666'),
      light: P('#ffffff', '#ffffff', '#f5f5f5', '#eaeaea', '#000000', '#000000', '#000000', '#0000cc', '#0000cc', '#0000cc', '#8a5a00', '#9d0006'),
    },
  pastel: {
      name: 'Pastelová (vlastná farba)', tagline: 'Vyber farbu – paleta sa dopočíta', radius: 12, font: '', group: 'pastel',
      dark:  P('#1f1e1d', '#262624', '#2f2e2c', '#3a3936', '#4a4844', '#f0eee6', '#b8b5aa', '#b596e2', '#b48ae8', '#5b9bf0', '#e0a73e', '#e8756c'),
      light: P('#f5f0ff', '#f8f5ff', '#ffffff', '#e8e0ff', '#c4b0f0', '#1a103a', '#40306b', '#7050b0', '#8464c9', '#1d6fd0', '#8a5a00', '#b3261e'),
    },
  };
  // Staré id tém, ktoré sa v konfigurácii už nevyskytujú – migrujú sa pri normalize().
  const LEGACY_THEMES = { aero: 'frutiger', lisa: 'classic' };

  const PART_VARIANTS = {
    top: ['classic', 'accent', 'floating', 'underline', 'glass'],
    card: ['flat', 'soft', 'outline', 'solid', 'glass'],
    btn: ['flat', 'pill', 'outline', 'filled', 'raised'],
    field: ['box', 'underline', 'filled', 'pill', 'inset'],
    table: ['plain', 'lines', 'zebra', 'grid', 'rounded'],
    menu: ['flat', 'soft', 'outline', 'solid', 'glass'],
  };

  /* ================= vlastné klávesové skratky ================= */
  const ACTIONS = [
    { id: 'palette', name: 'Otvoriť/zavrieť paletu príkazov', group: 'Všeobecné' },
    { id: 'toggleMode', name: 'Prepnúť tmavý/svetlý režim', group: 'Všeobecné' },
    { id: 'openSettings', name: 'Otvoriť nastavenia', group: 'Všeobecné' },
    { id: 'addPage', name: 'Pridať stránku do lišty', group: 'Všeobecné' },
    { id: 'toggleHere', name: 'Vypnúť/zapnúť betterAIS na stránke', group: 'Všeobecné' },
    { id: 'goMail', name: 'Otvoriť poštu', group: 'Navigácia' },
    { id: 'goDocs', name: 'Otvoriť dokumentový server', group: 'Navigácia' },
    { id: 'goSchedule', name: 'Otvoriť rozvrh', group: 'Navigácia' },
    { id: 'reloadMail', name: 'Obnoviť náhľad pošty', group: 'Navigácia' },
    { id: 'reloadSchedule', name: 'Obnoviť náhľad rozvrhu', group: 'Navigácia' },
    { id: 'toggleMailCollapse', name: 'Zbaliť/rozbaliť poštu', group: 'Navigácia' },
    { id: 'dump', name: 'Diagnostický výpis stránky', group: 'Vývojár' },
    { id: 'pick', name: 'Vybrať prvok na stránke', group: 'Vývojár' },
  ];
  const ACTION_IDS = new Set(ACTIONS.map((a) => a.id));
  const MOD_KEYS = ['Mod', 'Alt', 'Shift'];
  const KEY_CODE = /^(Key[A-Z]|[A-Z]|Digit[0-9]|F([1-9]|1[0-2])|Numpad[A-Za-z0-9]+|Arrow(Up|Down|Left|Right)|Space|Enter|Escape|Backspace|Tab|Home|End|Page(Up|Down)|Bracket(Left|Right)|Semicolon|Quote|Comma|Period|Slash|Backslash|Minus|Equal)$/;
  const canonKey = (k) => /^Key[A-Z]$/.test(k) ? k.slice(3) : k;
  const RESERVED_COMBOS = new Set([
    'Mod+C', 'Mod+V', 'Mod+X', 'Mod+A', 'Mod+Z', 'Mod+Y', 'Mod+S', 'Mod+P', 'Mod+F', 'Mod+T',
    'Mod+W', 'Mod+N', 'Mod+R', 'Mod+L', 'Mod+Tab', 'Alt+F4', 'F5', 'F11', 'F12',
  ]);
  function parseCombo(combo) {
    if (typeof combo !== 'string' || !combo) return null;
    const tokens = combo.split('+');
    if (tokens.length < 1 || tokens.length > 4) return null;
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
    if (!e) return '';
    const code = String(e.code || '');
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
    for (const k of (Array.isArray(list) ? list : [])) {
      if (seen.has(k.combo)) return k.combo;
      seen.add(k.combo);
    }
    return null;
  }

  const FONTS = [
    { label: 'Podľa témy', value: '' },
    { label: 'Systémové', value: 'system-ui, -apple-system, "Segoe UI", "Helvetica Neue", Arial, "DejaVu Sans", sans-serif' },
    { label: 'Serif', value: 'Georgia, "Times New Roman", serif' },
    { label: 'Monospace', value: 'ui-monospace, Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace' },
  ];

  const DEFAULTS = {
    theme: 'classic',
    mode: 'light', // dark | light | auto (predvolený svetlý režim po inštalácii)
    pastel: '#be185d', // farba, z ktorej sa odvodí paleta pastelovej témy
    bios: '#e11d35', // farba podsvietenia témy BIOS
    customLogo: '', // data:image/… (lokálne, nil sync) – vlastné logo pre všetky témy
    custom: { accent: '', link: '', radius: '', font: '' },
    avatar: { mode: 'original', dataUrl: '', url: '' }, // custom (dataUrl) | url (obrázok z odkazu) | original
    nick: '', // lokálna prezývka (len lokálne, nesyncuje sa)
    links: null,            // zoznam odkazov v lište (null = predvolené)
    enabled: true,          // hlavný vypínač
    ui: { hideOperinfo: false, aisLogo: true, mail: true, schedule: true, todo: true, colorblind: 'off', schedView: 'today', scheduleView: 'compact', schedGroups: '', badgeHighlight: 'off' }, // skryť .operinfo.sd-box; AIS logo; náhľady na hlavnej stránke
    snippets: [],           // vlastné CSS snippety [{ id, name, css, on }]
    disabledPages: [],      // cesty (/auth/...), kde je betterAIS vypnutý
    customThemes: null,     // importované témy { 'c-xxx': {name, tagline, radius, font, dark, light} }
    experimental: false, // experimental mode: fetch latest from GitHub; stable otherwise
    rename: { uisToAis: false }, // premenovanie UIS → AIS v texte stránok (predvolene vypnuté)
    parts: { top: 'classic', card: 'flat', btn: 'flat', field: 'box', table: 'plain', menu: 'flat' }, // vymeniteľné komponenty
    keybinds: [{ id: 'kb-palette', combo: 'Mod+K', action: 'palette' }, { id: 'kb-mode', combo: 'Mod+Shift+M', action: 'toggleMode' }],
    dev: { demo: false }, // lokálny vývojársky režim: nesyncuje sa, nie je v exporte
  };

  // Ikonky pre odkazy v lište (feather-štýl, viewBox 24)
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

  const uid = () => Math.random().toString(36).slice(2, 9);

  // Malé pomocníky pre validáciu v normalize() (B1: predvolené boolean hodnoty).
  const bool = (v, def) => (typeof v === 'boolean' ? v : def);
  const oneOf = (v, allowed, def) => (allowed.includes(v) ? v : def);
  const clampInt = (v, lo, hi, def) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; };

  /* ================= i18n ( UIS má ;lang=sk aj ;lang=en ) ================= */
  const I18N = {
    sk: {
      linkName: 'Názov odkazu v lište:',
      ok: 'OK', cancel: 'Zrušiť',
      added: 'Pridané do lišty: ',
      alreadyThere: 'Táto stránka už v lište je',
      dumped: 'Diagnostika skopírovaná, vlož (Ctrl+V)',
      copyFail: 'Kopírovanie zlyhalo',
      pickHint: 'Klikni na prvok, ktorý chceš skopírovať (Esc = zrušiť)',
      picked: 'Prvok skopírovaný, vlož (Ctrl+V)',
      searchPh: 'Hľadať v AIS…', noResults: 'Nič nenájdené',
      confirmLink: 'Pridať', dialogTitle: 'Nový odkaz do lišty',
      myLinks: 'Moje odkazy',
      palEnter: '↵ otvoriť', palEsc: 'Esc zavrieť', palArrows: '↑↓ výber',
      findTitle: 'Hľadať v AIS (Ctrl+K)',
      addTitle: 'Pridať túto stránku do lišty', setTitle: 'Nastavenia betterAIS',
      modeLight: 'Prepnúť na svetlý režim', modeDark: 'Prepnúť na tmavý režim',
      mode: 'Režim', modeDarkBtn: 'Tmavý', modeLightBtn: 'Svetlý', modeAutoBtn: 'Auto', theme: 'Téma',
      thisPage: 'Táto stránka', disableHere: 'Vypnúť na tejto stránke', enableHere: 'Zapnúť na tejto stránke',
      notUIS: 'Otvor is.stuba.sk',
      hint: 'Paleta príkazov: Ctrl+K',
      allSettings: 'Všetky nastavenia…',
      ttFilter: 'Filtrovať…', ttSort: 'Zoradiť podľa tohto stĺpca', csvOk: 'Tabuľka skopírovaná ako CSV',
    },
    en: {
      linkName: 'Link name for the bar:',
      ok: 'OK', cancel: 'Cancel',
      added: 'Added to the bar: ',
      alreadyThere: 'This page is already in the bar',
      dumped: 'Diagnostics copied, paste (Ctrl+V)',
      copyFail: 'Copying failed',
      pickHint: 'Click the element you want to copy (Esc = cancel)',
      picked: 'Element copied, paste (Ctrl+V)',
      searchPh: 'Search AIS…', noResults: 'No results',
      confirmLink: 'Add', dialogTitle: 'New link for the bar',
      myLinks: 'My links',
      palEnter: '↵ open', palEsc: 'Esc close', palArrows: '↑↓ select',
      findTitle: 'Search AIS (Ctrl+K)',
      addTitle: 'Add this page to the bar', setTitle: 'betterAIS settings',
      modeLight: 'Switch to light mode', modeDark: 'Switch to dark mode',
      mode: 'Mode', modeDarkBtn: 'Dark', modeLightBtn: 'Light', modeAutoBtn: 'Auto', theme: 'Theme',
      thisPage: 'This page', disableHere: 'Disable on this page', enableHere: 'Enable on this page',
      notUIS: 'Open is.stuba.sk',
      hint: 'Palette: Ctrl+K',
      allSettings: 'All settings…',
      ttFilter: 'Filter…', ttSort: 'Sort by this column', csvOk: 'Table copied as CSV',
    },
    uk: {
      linkName: 'Назва посилання в панелі:', ok: 'OK', cancel: 'Скасувати',
      added: 'Додано до панелі: ', alreadyThere: 'Ця сторінка вже в панелі',
      dumped: 'Діагностику скопійовано, вставте (Ctrl+V)', copyFail: 'Копіювання не вдалося',
      pickHint: 'Клацніть на елемент, який хочете скопіювати (Esc = скасувати)',
      picked: 'Елемент скопійовано, вставте (Ctrl+V)',
      searchPh: 'Пошук в AIS…', noResults: 'Нічого не знайдено',
      confirmLink: 'Додати', dialogTitle: 'Нове посилання в панель', myLinks: 'Мої посилання',
      palEnter: '↵ відкрити', palEsc: 'Esc закрити', palArrows: '↑↓ вибір',
      findTitle: 'Пошук в AIS (Ctrl+K)', addTitle: 'Додати цю сторінку до панелі', setTitle: 'Налаштування betterAIS',
      modeLight: 'Перемкнути на світлий режим', modeDark: 'Перемкнути на темний режим',
      mode: 'Режим', modeDarkBtn: 'Темний', modeLightBtn: 'Світлий', modeAutoBtn: 'Авто', theme: 'Тема',
      thisPage: 'Ця сторінка', disableHere: 'Вимкнути на цій сторінці', enableHere: 'Увімкнути на цій сторінці',
      notUIS: 'Відкрийте is.stuba.sk', hint: 'Палітра команд: Ctrl+K',
      allSettings: 'Усі налаштування…', ttFilter: 'Фільтрувати…', ttSort: 'Сортувати за цим стовпцем', csvOk: 'Таблицю скопійовано як CSV',
    },
    ru: {
      linkName: 'Название ссылки в панели:', ok: 'OK', cancel: 'Отмена',
      added: 'Добавлено в панель: ', alreadyThere: 'Эта страница уже в панели',
      dumped: 'Диагностика скопирована, вставьте (Ctrl+V)', copyFail: 'Копирование не удалось',
      pickHint: 'Кликните на элемент, который хотите скопировать (Esc = отмена)',
      picked: 'Элемент скопирован, вставьте (Ctrl+V)',
      searchPh: 'Поиск в AIS…', noResults: 'Ничего не найдено',
      confirmLink: 'Добавить', dialogTitle: 'Новая ссылка в панель', myLinks: 'Мои ссылки',
      palEnter: '↵ открыть', palEsc: 'Esc закрыть', palArrows: '↑↓ выбор',
      findTitle: 'Поиск в AIS (Ctrl+K)', addTitle: 'Добавить эту страницу в панель', setTitle: 'Настройки betterAIS',
      modeLight: 'Переключить на светлый режим', modeDark: 'Переключить на тёмный режим',
      mode: 'Режим', modeDarkBtn: 'Тёмный', modeLightBtn: 'Светлый', modeAutoBtn: 'Авто', theme: 'Тема',
      thisPage: 'Эта страница', disableHere: 'Отключить на этой странице', enableHere: 'Включить на этой странице',
      notUIS: 'Откройте is.stuba.sk', hint: 'Палитра команд: Ctrl+K',
      allSettings: 'Все настройки…', ttFilter: 'Фильтровать…', ttSort: 'Сортировать по этому столбцу', csvOk: 'Таблица скопирована как CSV',
    },
  };
  function langOf() {                                   // jazyk UIS stránky
    const m = /[?&;]lang=(sk|en)\b/i.exec(String(g.location ? g.location.href : ''));
    if (m) return m[1].toLowerCase();
    return uiLang();                                    // bez parametra → jazyk prehliadača
  }
  function uiLang() {                                   // jazyk popupu/nastavení
    const l = String((g.navigator && g.navigator.language) || '');
    if (/^uk/i.test(l)) return 'uk';
    if (/^ru/i.test(l)) return 'ru';
    if (/^cs/i.test(l)) return 'sk';
    return /^en/i.test(l) ? 'en' : 'sk';
  }
  function t(key) {
    const lang = String(g.location ? g.location.href : '').startsWith('chrome-extension') ? uiLang() : langOf();
    return (I18N[lang] && I18N[lang][key]) || I18N.sk[key] || key;
  }

  /** Vyčistí a validuje URL odkazu. Vracia null, ak URL nie je platná relatívna cesta ani http(s) adresa. @param {string} u @returns {string|null} */

  function cleanUrl(u) {
    u = String(u || '').trim();
    if (/^\/(?!\/)/.test(u)) return u;                       // relatívna cesta v rámci is.stuba.sk
    if (/^https?:\/\//i.test(u)) return u;
    if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(u)) return 'https://' + u;   // "example.com/x"
    return null;
  }
  /** Vyčistí objekt odkazu. Vracia null, ak url alebo name chýba. @param {object} l @returns {object|null} */
  function cleanLink(l) {
    if (!l) return null;
    const url = cleanUrl(l.url);
    const name = String(l.name || '').trim().slice(0, 40);
    if (!url || !name) return null;
    return { id: l.id || uid(), name, url, icon: Object.hasOwn(ICONS, l.icon) ? l.icon : 'link', hideOriginal: !!l.hideOriginal };
  }
  const PRESETS = [
    { id: 'preset-posta', name: 'Pošta', url: '/auth/posta/slozka.pl?lang=sk', icon: 'mail', hideOriginal: false },
    { id: 'preset-dok', name: 'Dokumentový server', url: '/auth/dok_server/nove_dok.pl?lang=sk', icon: 'file', hideOriginal: true },
  ];

  const KEY = 'bu';
  // Zdieľané konštanty oprávnení (background.js aj options.js)

  /* ================= validácia importovaných tém ================= */
  const PAL_KEYS = ['bg0', 'bg', 'bg2', 'bg3', 'border', 'text', 'muted', 'link', 'accent', 'info', 'warn', 'crit'];
  const HEX = /^#[0-9a-f]{6}$/i;
  const cleanFont = (v) => String(v || '').replace(/[;{}]/g, '').slice(0, 160);
  const sanitizeCss = (v) => String(v || '')
    .replace(/@import[^;]*;?/gi, '')
    // Vzdialené url() by obchádzali pravidlo „všetko lokálne“ (tracking pixel, únik referrera).
    // Ponechávame data:, relatívne a same-origin cesty; regex nie je plný CSS parser.
    .replace(/\burl\(\s*["']?\s*(?:https?:)?\/\/[^)]*\)/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/-moz-binding\s*:[^;}]*/gi, '')
    .replace(/behavior\s*:[^;}]*/gi, '')
    .replace(/<\/style/gi, '')
    .slice(0, 60000);
  function validatePalette(p) {
    if (!p || typeof p !== 'object') return null;
    const out = {};
    for (const k of PAL_KEYS) { const v = String(p[k] || ''); if (!HEX.test(v)) return null; out[k] = v.toLowerCase(); }
    return out;
  }
  // Importovaná téma: { name, tagline, radius, font, colors: { dark: {...12}, light: {...12} } }
  /** Validuje importovanú tému. Vracia null pri neplatnosti. @param {any} raw @returns {object|null} */
  function validateTheme(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const colors = raw.colors || raw;
    const dark = validatePalette(colors.dark), light = validatePalette(colors.light);
    if (!dark || !light) return null;
    let r = Number(raw.radius);
    if (!Number.isFinite(r)) r = 12;
    return {
      name: String(raw.name || 'Téma').replace(/[<>]/g, '').trim().slice(0, 40) || 'Téma',
      tagline: String(raw.tagline || '').replace(/[<>]/g, '').slice(0, 80),
      radius: Math.min(28, Math.max(0, Math.round(r))),
      font: cleanFont(raw.font),
      dark, light,
    };
  }

  /** Normalizuje surový stav nastavení na kanonický tvar; neplatné hodnoty nahradí predvolenými. @param {any} s @returns {object} */

  function normalize(s, localAvatar) {
    s = s || {};
    let links;
    if (Array.isArray(s.links)) links = s.links.map(cleanLink).filter(Boolean);
    else links = PRESETS.map((p) => cleanLink(p));
    let customThemes = null;
    if (s.customThemes && typeof s.customThemes === 'object') {
      customThemes = {};
      for (const [id, th] of Object.entries(s.customThemes).slice(0, 20)) {
        const v = validateTheme(th);
        if (v) customThemes[String(id).slice(0, 20)] = v;
      }
      if (!Object.keys(customThemes).length) customThemes = null;
    }
    const snippets = Array.isArray(s.snippets)
      ? s.snippets.slice(0, 30).map((x) => ({
          id: String(x && x.id || '').slice(0, 12) || uid(),
          name: String(x && x.name || '').replace(/[<>]/g, '').slice(0, 60),
          css: sanitizeCss(x && x.css),
          on: !!(x && x.on),
        })) : []; // zachovať aj prázdny snippet, aby sa dal najprv vytvoriť a potom editovať
    const disabledPages = Array.isArray(s.disabledPages)
      ? [...new Set(s.disabledPages.map((p) => String(p).slice(0, 300)).filter((p) => p.startsWith('/')))].slice(0, 200) : [];
    const av = (s.avatar && typeof s.avatar === 'object') ? s.avatar : (localAvatar && typeof localAvatar === 'object' ? localAvatar : {});
    const mode = ['custom', 'url', 'original'].includes(av.mode) ? av.mode : DEFAULTS.avatar.mode;
    const cropNum = (v, lo, hi) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : (lo < 0 ? 0 : lo); };
    const crop = av.crop && typeof av.crop === 'object'
      ? { zoom: cropNum(av.crop.zoom, 1, 3), x: cropNum(av.crop.x, -1, 1), y: cropNum(av.crop.y, -1, 1) } : null;
    const avatar = {
      mode,
      dataUrl: mode === 'custom' && typeof av.dataUrl === 'string' && av.dataUrl.startsWith('data:image/') ? av.dataUrl : '',
      url: mode === 'url' && typeof av.url === 'string' && /^https?:\/\//i.test(av.url) ? av.url : '',
      // pôvodný (neorezaný) obrázok pre opätovné orezanie; len lokálne
      source: mode === 'custom' && typeof av.source === 'string' && av.source.startsWith('data:image/') ? av.source : '',
      crop: mode === 'custom' ? crop : null,
    };
    return {
      theme: s.theme && s.theme.startsWith('c-') ? s.theme : (THEMES[LEGACY_THEMES[s.theme] || s.theme] ? (LEGACY_THEMES[s.theme] || s.theme) : DEFAULTS.theme),
      mode: ['dark', 'light', 'auto'].includes(s.mode) ? s.mode : DEFAULTS.mode,
      pastel: HEX.test(s.pastel) ? String(s.pastel).toLowerCase() : DEFAULTS.pastel,
      bios: HEX.test(s.bios) ? String(s.bios).toLowerCase() : DEFAULTS.bios,
      customLogo: typeof s.customLogo === 'string' && /^data:image\/(?:png|jpeg|webp|svg\+xml);base64,/i.test(s.customLogo) && s.customLogo.length <= 60000 ? s.customLogo : '',
      custom: Object.assign({}, DEFAULTS.custom, s.custom && typeof s.custom === 'object' ? s.custom : {}),
      avatar,
      nick: String(s.nick || '').trim().slice(0, 40),
      links,
      enabled: bool(s.enabled, DEFAULTS.enabled),
      ui: { hideOperinfo: bool(s.ui && s.ui.hideOperinfo, DEFAULTS.ui.hideOperinfo), aisLogo: bool(s.ui && s.ui.aisLogo, DEFAULTS.ui.aisLogo), mail: bool(s.ui && s.ui.mail, DEFAULTS.ui.mail), schedule: bool(s.ui && s.ui.schedule, DEFAULTS.ui.schedule), todo: bool(s.ui && s.ui.todo, DEFAULTS.ui.todo), colorblind: ['off','deuteranopia','protanopia','tritanopia','achromatopsia'].includes(s.ui && s.ui.colorblind) ? s.ui.colorblind : DEFAULTS.ui.colorblind, schedView: ['today','tomorrow','week'].includes(s.ui && s.ui.schedView) ? s.ui.schedView : DEFAULTS.ui.schedView, scheduleView: ['compact','grid'].includes(s.ui && s.ui.scheduleView) ? s.ui.scheduleView : DEFAULTS.ui.scheduleView, schedGroups: String((s.ui && s.ui.schedGroups) || '').slice(0, 200), badgeHighlight: ['off','accent','warn','crit'].includes(s.ui && s.ui.badgeHighlight) ? s.ui.badgeHighlight : DEFAULTS.ui.badgeHighlight },
      snippets, disabledPages,
      customThemes: customThemes,
      experimental: bool(s.experimental, DEFAULTS.experimental),
      rename: { uisToAis: bool(s.rename && s.rename.uisToAis, DEFAULTS.rename.uisToAis) },
      parts: Object.fromEntries(Object.entries(PART_VARIANTS).map(([slot, list]) => [slot, oneOf(s.parts && s.parts[slot], list, DEFAULTS.parts[slot])])),
      keybinds: Array.isArray(s.keybinds)
        ? s.keybinds.slice(0, 30).map((k) => ({
            id: String(k && k.id || '').slice(0, 20) || uid(),
            combo: String(k && k.combo || '').trim(),
            action: String(k && k.action || ''),
          })).filter((k) => isValidCombo(k.combo) && !isReservedCombo(k.combo)
            && (ACTION_IDS.has(k.action) || (k.action.startsWith('goLink:') && links.some((l) => l.id === k.action.slice(7)))))
          .filter((k, i, arr) => arr.findIndex((x) => x.combo === k.combo) === i)
        : DEFAULTS.keybinds.map((k) => Object.assign({}, k)),
      dev: { demo: bool(s.dev && s.dev.demo, DEFAULTS.dev.demo) },
    };
  }

  /** Vráti tému podľa id (vstavanú alebo importovanú). @param {string} id @param {object} [customThemes] @returns {object|null} */

  function getTheme(id, customThemes) {
    if (id && String(id).startsWith('c-')) {
      return (customThemes && customThemes[id]) || null;   // už validované v normalize() pri ukladaní
    }
    return THEMES[id] || null;
  }

  /** Rozrieši režim (auto → podľa systému). @param {string} mode @returns {string} */

  function resolveMode(mode) {
    if (mode !== 'dark' && mode !== 'light' && mode !== 'auto') mode = 'dark';
    if (mode === 'auto') return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    return mode;
  }

  function toast(msg, ms) {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('bu-toast') || document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), ms || 2000);
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { swallow(e); }
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return !!ok;
    } catch (e) { swallow(e); return false; }
  }
  /** Relatívna luminancia farby podľa WCAG 2.1; null pre neplatný hex. @param {string} hex @returns {number|null} */
  function luminance(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return null;
    const n = parseInt(m[1], 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  /** Vypočíta farbu textu (čierna/biela) pre daný hex akcent (WCAG 4.5:1). Vracia null pre neplatný hex. @param {string} hex @returns {string|null} */
  // Relative luminance → text na zvýraznení (prah 0,179 ≈ prieseň 4,5:1 pre biele aj čierne).
  function contrast(hex) {
    const l = luminance(hex);
    return l == null ? null : l > 0.179 ? '#000000' : '#ffffff';
  }
  /** WCAG kontrastný pomer dvoch farieb (1-21); null ak je niektorá neplatná. @param {string} a @param {string} b @returns {number|null} */
  function contrastRatio(a, b) {
    const x = luminance(a), y = luminance(b);
    if (x == null || y == null) return null;
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgbHex = (c) => '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
  const blend = (a, b, t) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => v + (y[i] - v) * t)); };
  function readable(fg, bg, target) {
    const lightBg = luminance(bg) > 0.18;
    for (let i = 0; i <= 20; i++) {
      const cand = blend(fg, lightBg ? '#000000' : '#ffffff', i / 20);
      if (contrastRatio(cand, bg) >= target) return cand;
    }
    return lightBg ? '#000000' : '#ffffff';
  }
  function pastelPalette(hex, dark) {
    const base = HEX.test(hex) ? String(hex).toLowerCase() : DEFAULTS.pastel;
    if (dark) {
      const bg0 = blend(base, '#000000', .93), bg = blend(base, '#000000', .90);
      const bg2 = blend(base, '#000000', .85), bg3 = blend(base, '#000000', .80);
      const border = blend(base, '#ffffff', .22);
      return P(bg0, bg, bg2, bg3, border,
        readable(blend(base, '#ffffff', .72), bg, 4.5), readable(blend(base, '#ffffff', .42), bg, 4.5),
        readable(blend(base, '#ffffff', .85), bg, 4.5), readable(base, bg, 3),
        readable('#5b9bf0', bg, 4.5), readable('#e0a73e', bg, 4.5), readable('#e8756c', bg, 4.5));
    }
    const bg0 = blend(base, '#ffffff', .90), bg = blend(base, '#ffffff', .95);
    const bg2 = '#ffffff', bg3 = blend(base, '#ffffff', .86), border = blend(base, '#ffffff', .70);
    return P(bg0, bg, bg2, bg3, border,
      readable(blend(base, '#000000', .55), bg, 4.5), readable(blend(base, '#000000', .35), bg, 4.5),
      readable(blend(base, '#000000', .75), bg, 4.5), readable(base, bg, 3),
      readable('#1d6fd0', bg, 4.5), readable('#8a5a00', bg, 4.5), readable('#b3261e', bg, 4.5));
  }

  // Zo stavu nastavení spočíta všetky CSS premenné.
  /** Zo stavu nastavení spočíta všetky CSS premenné. @param {any} raw @returns {object} */
  function compute(raw) {
    const s = normalize(raw);
    const t = getTheme(s.theme, s.customThemes) || THEMES[DEFAULTS.theme];
    const mode = t.mode || resolveMode(s.mode);
    const dark = mode === 'dark';
    let p = s.theme === 'pastel' ? pastelPalette(s.pastel, dark) : Object.assign({}, t[mode]);

    if (s.theme === 'bios' && HEX.test(s.bios)) {
      p.accent = s.bios.toLowerCase();
      p.link = readable(p.accent, p.bg3, 4.6);
    }
    if (s.custom.accent && HEX.test(s.custom.accent)) p.accent = s.custom.accent.toLowerCase();
    if (s.custom.link && HEX.test(s.custom.link)) p.link = s.custom.link.toLowerCase();
    p.onAccent = contrast(p.accent) || '#ffffff';
    const cb = s.ui && s.ui.colorblind && s.ui.colorblind !== 'off';
    if (cb) { p.accent = '#0072B2'; p.link = '#0072B2'; p.warn = '#E69F00'; p.crit = '#D55E00'; p.info = '#56B4E9'; p.onAccent = '#ffffff'; }
    const r = s.custom.radius !== '' && s.custom.radius != null ? Number(s.custom.radius) : t.radius;
    const font = s.custom.font || t.font || '';
    const badgeColor = (s.ui && s.ui.badgeHighlight && s.ui.badgeHighlight !== 'off' ? p[s.ui.badgeHighlight] : p.warn) || p.warn;
    const bar = (t.bar && typeof t.bar === 'object') ? t.bar : {};
    const parts = (t.css || s.theme === 'nostalgia') ? null : { ...s.parts };
    return {
      mode, font, theme: s.theme, parts, bar: !!(t.bar && t.bar.color), colorblind: (s.ui && s.ui.colorblind) || 'off',
      vars: {
        '--logo-filter': p.onAccent === '#ffffff' ? 'invert(1) brightness(1.15)' : 'none',
        '--bg-0': p.bg0, '--bg': p.bg, '--bg-2': p.bg2, '--bg-3': p.bg3,
        '--border': p.border, '--text': p.text, '--muted': p.muted,
        '--link': p.link, '--accent': p.accent, '--on-accent': p.onAccent,
        '--info': p.info, '--warn': p.warn, '--crit': p.crit,
        '--bios-color': s.bios,
        '--badge-color': badgeColor, '--badge-on': contrast(badgeColor) || '#ffffff',
        '--card-accent': bar.color || p.info,
        '--sched-pred': p.info, '--sched-cvic': p.accent,
        '--radius': r + 'px', '--radius-sm': Math.max(3, Math.round(r / 2)) + 'px',
        '--shadow-1': dark ? '0 1px 3px rgba(0,0,0,.30)' : '0 1px 3px rgba(0,0,0,.08)',
        '--shadow-2': dark ? '0 4px 14px rgba(0,0,0,.40)' : '0 4px 14px rgba(0,0,0,.12)',
        '--shadow-3': dark ? '0 16px 40px rgba(0,0,0,.55)' : '0 16px 40px rgba(0,0,0,.18)',
        '--icon-glow': dark ? 'drop-shadow(0 0 3px rgba(255,255,255,.30))' : 'none',
        '--chip': dark ? '#f0eee6' : 'transparent',
        '--hover': dark ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.06)',
        '--accent-soft': 'color-mix(in srgb, ' + p.accent + ' 16%, transparent)',
        '--border-strong': 'color-mix(in srgb, ' + p.border + ' 55%, ' + p.text + ')',
        '--font-mono': 'ui-monospace, "Cascadia Mono", Consolas, "DejaVu Sans Mono", monospace',
        '--accent-color': bar.color || p.bg0, '--accent-color-text-contrast': bar.text || p.text, // prebije bordovú lištu UIS
      },
    };
  }

  /** Aplikuje vypočítané premenné na root element. @param {object} out @param {Element} [root] */

  function applyVars(out, root) {
    root = root || document.documentElement;
    if (!root || !out || !out.vars) return;
    for (const k in out.vars) root.style.setProperty(k, out.vars[k]);
    root.style.colorScheme = out.mode;
    root.dataset.buMode = out.mode;
    if (out.theme) root.dataset.buTheme = out.theme;
    if (out.bar) root.dataset.buBar = '1'; else delete root.dataset.buBar;
    if (out.colorblind && out.colorblind !== 'off') root.dataset.buCb = out.colorblind; else delete root.dataset.buCb;
    const safeFont = out.font || 'system-ui, -apple-system, "Segoe UI", "Helvetica Neue", Arial, "DejaVu Sans", sans-serif';
    root.style.setProperty('--font', safeFont);
    root.dataset.buFont = '1';
    for (const slot of Object.keys(PART_VARIANTS)) {
      const key = 'bu' + slot[0].toUpperCase() + slot.slice(1);
      const v = out.parts && out.parts[slot];
      if (v) { if (root.dataset[key] !== v) root.dataset[key] = v; }
      else if (root.dataset[key] !== undefined) delete root.dataset[key];
    }
  }

  const varKeys = () => Object.keys(compute(DEFAULTS).vars);

  /* ================= úložisko: local ako zdroj pravdy + sync mirror ================= */
  function hasStorage() {
    return typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local && chrome.storage.sync;
  }
  const SYNC_KEYS = ['theme', 'mode', 'pastel', 'bios', 'parts', 'keybinds', 'custom', 'links', 'enabled', 'ui', 'snippets', 'disabledPages', 'customThemes', 'experimental', 'rename'];
  const SYNC_CORE = 'bu:sync:core';
  const SYNC_SNIP = 'bu:sync:snip:';
  const SYNC_THEME = 'bu:sync:theme:';
  const SYNC_MAX_ITEM = 7000;
  const syncBytes = (v) => { try { return new TextEncoder().encode(JSON.stringify(v)).length; } catch (e) { swallow(e); return Infinity; } };

  function coreOf(n) {
    const o = {};
    for (const k of ['theme', 'mode', 'pastel', 'bios', 'parts', 'keybinds', 'custom', 'links', 'enabled', 'ui', 'disabledPages', 'experimental', 'rename']) o[k] = n[k];
    return o;
  }
  function toSyncItems(n) {
    const items = {};
    const core = coreOf(n);
    if (syncBytes({ [SYNC_CORE]: core }) <= SYNC_MAX_ITEM) items[SYNC_CORE] = core;
    const skipped = [];
    for (const sn of (n.snippets || [])) {
      const key = SYNC_SNIP + sn.id;
      const item = { id: sn.id, name: sn.name, css: sn.css, on: sn.on };
      if (syncBytes({ [key]: item }) > SYNC_MAX_ITEM) skipped.push(sn.id);
      else items[key] = item;
    }
    if (n.customThemes) {
      for (const [id, th] of Object.entries(n.customThemes)) {
        const key = SYNC_THEME + id;
        if (syncBytes({ [key]: th }) > SYNC_MAX_ITEM) skipped.push(id);
        else items[key] = th;
      }
    }
    return { items, skipped };
  }
  function fromSyncItems(all) {
    const core = all[SYNC_CORE] || {};
    const snippets = [];
    const customThemes = {};
    for (const [k, v] of Object.entries(all)) {
      if (k.startsWith(SYNC_SNIP)) snippets.push(v);
      else if (k.startsWith(SYNC_THEME)) customThemes[k.slice(SYNC_THEME.length)] = v;
    }
    const n = normalize({ ...core, snippets, customThemes: Object.keys(customThemes).length ? customThemes : null });
    return n;
  }
  async function readSyncAll() {
    if (!hasStorage()) return {};
    const all = await chrome.storage.sync.get(null).catch((e) => { swallow(e); return {}; });
    const out = {};
    for (const [k, v] of Object.entries(all || {})) {
      if (k === SYNC_CORE || k.startsWith(SYNC_SNIP) || k.startsWith(SYNC_THEME)) out[k] = v;
    }
    return out;
  }
  async function load() {
    if (!hasStorage()) return normalize(null);
    const r = await chrome.storage.local.get(KEY).catch((e) => { swallow(e); return {}; });
    let raw = r[KEY];
    if (!raw) {                                        // nový počítač, dosadíme zo syncu (témа/odkazy putujú s tebou)
      const items = await readSyncAll();
      if (Object.keys(items).length) {
        raw = fromSyncItems(items);
        try { await chrome.storage.local.set({ [KEY]: raw }); } catch (e) { swallow(e); }
      }
    }
    return normalize(raw);
  }
  /** Uloží stav (local + sync mirror sharded). @param {any} state @returns {Promise<object>} */
  async function save(state) {
    const n = normalize(state);
    if (!hasStorage()) return { state: n, truncated: false, ok: true, syncOk: true, skipped: [] };
    const { items, skipped } = toSyncItems(n);
    const localOk = await chrome.storage.local.set({ [KEY]: n }).then(() => true).catch((e) => { swallow(e); return false; });
    // odstráň osirelé shardy
    let syncOk = true;
    try {
      const all = await chrome.storage.sync.get(null);
      // only remove keys that are shards or legacy, not arbitrary
      const removeKeys = Object.keys(all || {}).filter((k) => (k === KEY) || (k.startsWith('bu:sync:') && !(k in items)));
      if (removeKeys.length) await chrome.storage.sync.remove(removeKeys).catch((e) => { swallow(e); });
      await chrome.storage.sync.set(items);
    } catch (e) { swallow(e); syncOk = false; }
    const truncated = skipped.length > 0;
    if (truncated) console.warn('betterAIS: sync skipped (too large):', skipped);
    return { state: n, truncated, ok: !!localOk, syncOk: !!syncOk, skipped };
  }

  // Export nastavení nikdy neobsahuje vývojársky Demo režim.
  function exportState(s) {
    const o = normalize(s);
    delete o.dev;
    return o;
  }

  const log = {
    warn:  (ctx, e) => { try { console.warn('[betterAIS] ' + ctx, e); } catch (err) { void err; } },
    error: (ctx, e) => { try { console.error('[betterAIS] ' + ctx, e); } catch (err) { void err; } },
  };
  // store + features registry (F3)
  const storeState = { value: normalize(null) };
  const storeSubs = new Set();
  const store = {
    get: () => storeState.value,
    set(next) { storeState.value = normalize(next); storeSubs.forEach((fn) => { try { fn(storeState.value); } catch (e) { log.warn('store:sub', e); } }); },
    subscribe(fn) { storeSubs.add(fn); return () => storeSubs.delete(fn); },
  };
  const featuresList = [];
  const features = {
    register(f) { featuresList.push(f); },
    runAll(cost) {
      for (const f of featuresList) {
        if (f.frames === 'top' && (typeof window !== 'undefined' ? window.top !== window : false)) continue;
        if (cost && f.cost !== cost) continue;
        try { f.run(store.get()); } catch (e) { log.error('feature:' + (f.name || '?'), e); }
      }
    },
    list: () => featuresList.slice(),
  };
  g.log = log;
  g.BU = {
    THEMES, LEGACY_THEMES, PART_VARIANTS, ACTIONS, FONTS, DEFAULTS, KEY, SYNC_KEYS, ICONS, ICON_LABELS, PRESETS,
    normalize, exportState, cleanLink, cleanUrl, uid, compute, applyVars, resolveMode, load, save, contrast, contrastRatio,
    isValidCombo, isReservedCombo, comboFromEvent, findKeybindConflict,
    getTheme, validateTheme, varKeys, I18N, t, langOf, uiLang, store, features, sanitizeCss, copyText, toast,
  };
})(self);
