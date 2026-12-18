// AIS+ themes: palettes, color math and the computation of CSS variables.
// Themes supply a light/dark palette and optional whitelisted component colour tokens.
// Shared component CSS consumes semantic variables; custom themes never need arbitrary CSS.
// Special built-in looks can add a dedicated CSS layer for shape and decoration.
(function (g) {
  'use strict';
  const AP = g.AP;

  // P(header, page, surface, raised, border, text, muted, link, accent, info, warn, crit)
  const P = (bg0, bg, bg2, bg3, border, text, muted, link, accent, info, warn, crit) =>
    ({ bg0, bg, bg2, bg3, border, text, muted, link, accent, info, warn, crit });
  const PALETTE_KEYS = ['bg0', 'bg', 'bg2', 'bg3', 'border', 'text', 'muted', 'link', 'accent', 'info', 'warn', 'crit'];
  // Optional per-component colour overrides for the built-in custom theme editor.
  // Keys are CSS variable names without the leading `--`; only these can enter a theme.
  const THEME_TOKEN_GROUPS = [
    { id: 'surfaces', label: 'Povrchy a text', fields: [
      ['surface', 'Základná plocha'], ['surface-raised', 'Zvýraznená plocha'], ['surface-hover', 'Plocha pri prejdení'],
      ['heading', 'Nadpisy'], ['border-strong', 'Výrazný okraj'], ['chip-bg', 'Pozadie štítkov'], ['accent-soft', 'Jemný akcent'], ['focus-ring-color', 'Farba indikátora fokusu'],
    ] },
    { id: 'header', label: 'Hlavička', fields: [
      ['header-bg', 'Pozadie hlavičky'], ['header-fg', 'Text hlavičky'], ['header-border', 'Okraj hlavičky'],
      ['ctl-bg', 'Pozadie ovládania v hlavičke'], ['ctl-fg', 'Text ovládania v hlavičke'], ['ctl-border', 'Okraj ovládania v hlavičke'],
    ] },
    { id: 'breadcrumb', label: 'Drobčeková navigácia', fields: [
      ['nav-bg', 'Pozadie breadcrumb'], ['nav-fg', 'Text breadcrumb'], ['nav-border', 'Okraj breadcrumb'],
    ] },
    { id: 'cards', label: 'Karty a ich hlavičky', fields: [
      ['card-bg', 'Pozadie kariet'], ['card-border', 'Okraj kariet'], ['card-head-bg', 'Pozadie hlavičky karty'], ['card-head-fg', 'Text hlavičky karty'],
    ] },
    { id: 'buttons', label: 'Tlačidlá', fields: [
      ['button-bg', 'Pozadie tlačidiel'], ['button-fg', 'Text tlačidiel'], ['button-border', 'Okraj tlačidiel'], ['button-hover-border', 'Okraj pri prejdení'] ,
    ] },
    { id: 'fields', label: 'Polia a výbery', fields: [
      ['field-bg', 'Pozadie polí'], ['field-fg', 'Text polí'], ['field-border', 'Okraj polí'],
    ] },
    { id: 'controls', label: 'Ovládacie prvky', fields: [
      ['control-bg', 'Pozadie ovládacích prvkov'], ['control-fg', 'Text ovládacích prvkov'], ['control-border', 'Okraj ovládacích prvkov'],
      ['pressed-bg', 'Pozadie aktívneho prvku'], ['pressed-fg', 'Text aktívneho prvku'], ['pressed-border', 'Okraj aktívneho prvku'],
      ['seg-bg', 'Pozadie segmentovaného prepínača'], ['seg-border', 'Okraj segmentovaného prepínača'], ['seg-item-fg', 'Text možností prepínača'],
    ] },
    { id: 'tables', label: 'Tabuľky', fields: [
      ['table-head-bg', 'Pozadie hlavičky tabuľky'], ['table-head-fg', 'Text hlavičky tabuľky'], ['table-border', 'Okraje tabuľky'],
      ['table-stripe', 'Striedavé riadky'], ['table-hover', 'Zvýraznenie riadka'],
    ] },
    { id: 'tabs', label: 'Záložky', fields: [
      ['tab-fg', 'Neaktívna záložka'], ['tab-active', 'Aktívna záložka'], ['tab-active-bg', 'Pozadie aktívnej záložky'],
    ] },
    { id: 'popup', label: 'Vyskakovacie okná', fields: [
      ['popup-bg', 'Pozadie okien'], ['popup-border', 'Okraj okien'], ['overlay-bg', 'Farba prekrytia dialógov'],
    ] },
    { id: 'badges', label: 'Počítadlá a štítky', fields: [
      ['badge-bg', 'Pozadie počítadiel'], ['badge-fg', 'Text počítadiel'],
      ['link-chip-bg', 'Pozadie odkazov'], ['link-chip-fg', 'Text odkazov'], ['link-chip-border', 'Okraj odkazov'],
    ] },
    { id: 'status', label: 'Stavové prvky', fields: [
      ['ok', 'Úspech'], ['lecture', 'Prednáška'], ['seminar', 'Cvičenie'],
    ] },
  ];
  const THEME_TOKEN_KEYS = THEME_TOKEN_GROUPS.flatMap((group) => group.fields.map(([key]) => key));

  const SYSTEM_FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  const MONO = 'ui-monospace, "Cascadia Mono", Consolas, "DejaVu Sans Mono", monospace';
  const ROUND = 'ui-rounded, "SF Pro Rounded", Nunito, "Segoe UI", system-ui, sans-serif';
  // Rukopisné písmo pre tému Tabuľa. Len systémové rodiny: Windows má Segoe Print aj Comic Sans,
  // macOS Bradley Hand aj Chalkboard SE. Kde nie je ani jedno, ostane všeobecné cursive.
  const HAND = '"Bradley Hand", "Chalkboard SE", "Segoe Print", "Comic Sans MS", cursive';

  const THEMES = {
    classic: {
      name: 'Default', tagline: 'Podpisová téma AIS+: grafitová tmavá, čistá svetlá a azúrový akcent', group: 'general', radius: 7, font: SYSTEM_FONT,
      // The AIS+ signature theme. Light: cool paper surfaces. Dark: neutral graphite with no blue
      // or violet cast (OLED-like depth without pure black), lifted by one clear azure accent.
      // Warning and error colours are reserved for status and keep at least 4.5:1 in both modes.
      dark: P('#121212', '#171717', '#1e1e1e', '#262626', '#3a3a3a', '#ececea', '#a6a6a1', '#7cbcec', '#3d8fd6', '#6fb3e3', '#e6a23c', '#ec7a76'),
      light: P('#eef1f4', '#f6f8fa', '#ffffff', '#eef1f4', '#d5dce4', '#202833', '#657180', '#245ba8', '#346fc4', '#397bc5', '#a35f00', '#bd4147'),
    },
    gruvbox: {
      // Gruvbox's paired light/dark palette: warm paper by day, charcoal earth tones at night.
      // Palette roles follow the upstream morhetz/gruvbox scheme; a slightly lifted error red
      // keeps AIS status text readable on the darkest panel surfaces.
      name: 'Gruvbox', tagline: 'Teplé retro farby, krémový papier a uhlíková tmavá', group: 'general', radius: 6, font: SYSTEM_FONT,
      dark: P('#1d2021', '#282828', '#32302f', '#3c3836', '#504945', '#ebdbb2', '#bdae93', '#8ec07c', '#fe8019', '#83a598', '#fabd2f', '#ff6655'),
      light: P('#f9f5d7', '#fbf1c7', '#f9f5d7', '#ebdbb2', '#d5c4a1', '#3c3836', '#665c54', '#055a6a', '#af3a03', '#076678', '#8a5a00', '#9d0006'),
    },
    minimal: {
      name: 'Minimal (OLED)', tagline: 'Čiernobiela, OLED čierna, bez farebného akcentu', group: 'general', radius: 4, font: SYSTEM_FONT,
      // warn was a muted gold (#d4a843/#8a6a20) that read as plain brown against an otherwise
      // pure black/white, no-accent palette. A brighter, more saturated amber still reads as a
      // warning color (and still clears contrast against #000/#fff) without looking muddy.
      dark: P('#000000', '#000000', '#0a0a0a', '#141414', '#2a2a2a', '#f5f5f5', '#9a9a9a', '#cfcfcf', '#ffffff', '#b0b0b0', '#fbbf24', '#e83c43'),
      light: P('#ffffff', '#f7f7f7', '#ffffff', '#efefef', '#dcdcdc', '#111111', '#666666', '#333333', '#111111', '#444444', '#b45309', '#c93a3a'),
    },
    highcontrast: {
      name: 'Vysoký kontrast', tagline: 'Maximálny kontrast pre lepšiu čitateľnosť', group: 'general', radius: 4, font: SYSTEM_FONT,
      dark: P('#000000', '#000000', '#0a0a0a', '#141414', '#ffffff', '#ffffff', '#ffffff', '#66ccff', '#66ccff', '#66ccff', '#ffcc00', '#ff6666'),
      light: P('#ffffff', '#ffffff', '#f5f5f5', '#eaeaea', '#000000', '#000000', '#000000', '#0000cc', '#0000cc', '#0000cc', '#8a5a00', '#9d0006'),
    },
    pastel: {
      name: 'Pastelová', tagline: 'Vyber farbu, zvyšok palety sa dopočíta', group: 'general', radius: 12, font: '',
      dark: P('#1f1e1d', '#262624', '#2f2e2c', '#3a3936', '#4a4844', '#f0eee6', '#b8b5aa', '#b596e2', '#b48ae8', '#5b9bf0', '#e0a73e', '#e8756c'),
      light: P('#f5f0ff', '#f8f5ff', '#ffffff', '#e8e0ff', '#c4b0f0', '#1a103a', '#40306b', '#7050b0', '#8464c9', '#1d6fd0', '#8a5a00', '#b3261e'),
    },
    none: {
      name: 'Bez vzhľadu', tagline: 'Pôvodný AIS, ostanú len funkcie AIS+', group: 'general', radius: 6, font: '', skinless: true,
      light: P('#ffffff', '#ffffff', '#ffffff', '#f2f2f2', '#c8c8c8', '#222222', '#5e5e5e', '#831135', '#831135', '#1f5fbf', '#8a5a00', '#b3261e'),
    },

    nostalgia: {
      // Replaces the AIS header with the old UIS one and leaves the rest of the page alone:
      // skinless (no AIS+ look) + retro (no AIS+ panels either). Features keep running.
      name: 'Nostalgia', tagline: 'Pôvodná hlavička starého AIS so znakom tvojej školy, zvyšok AIS bez zmien', group: 'fun', radius: 0, mode: 'light',
      font: '', skinless: true, retro: true,
      light: P('#831135', '#ffffff', '#ffffff', '#e4e4e4', '#b4b4b4', '#222222', '#5c5c5c', '#831135', '#831135', '#1f5fbf', '#8a5a00', '#b3261e'),
    },
    console06: {
      name: "Console '06", tagline: 'Kanály s modrou žiarou a spodná lišta', group: 'fun', radius: 18, mode: 'light', font: ROUND,
      light: P('#ffffff', '#e9f1f7', '#ffffff', '#dcebf5', '#b9d3e6', '#1c3347', '#4d687e', '#0a62a8', '#0e7fc0', '#0a62a8', '#7a5200', '#b3261e'),
    },
    osy: {
      name: 'OS Y', tagline: 'Pásikové pozadie a lesklé pilulky', group: 'fun', radius: 6, mode: 'light',
      font: '"Lucida Grande", "Lucida Sans Unicode", system-ui, sans-serif',
      light: P('#dedede', '#ececec', '#ffffff', '#dcdcdc', '#a5a5a5', '#111111', '#555555', '#0a3fc0', '#2f7be0', '#0a5fb0', '#7a5200', '#b3261e'),
    },
    crt: {
      name: 'CRT', tagline: 'Zelený fosforový terminál a jemné riadkovanie', group: 'fun', radius: 0, mode: 'dark', font: MONO,
      dark: P('#000a00', '#000f00', '#001700', '#002200', '#00a000', '#33ff66', '#00d090', '#66ff99', '#00ff66', '#66ffaa', '#aaff88', '#ff7043'),
    },
    amber: {
      name: 'Jantárový terminál', tagline: 'Teplý monochromatický terminál bez CRT riadkovania', group: 'fun', radius: 0, mode: 'dark', font: MONO,
      dark: P('#0a0700', '#0f0a00', '#171000', '#221800', '#6b4a00', '#ffb000', '#d09000', '#ffd24d', '#ffb000', '#ffcc66', '#ffdd88', '#ff7043'),
    },
    green8: {
      name: '8-Bit Green', tagline: 'Štyri odtiene zelenej a pixelové tiene', group: 'fun', radius: 0, mode: 'light', font: MONO,
      light: P('#8bac0f', '#9bbc0f', '#a8c716', '#8bac0f', '#0f380f', '#0f380f', '#173f17', '#0f380f', '#306230', '#0f380f', '#173f17', '#3a1a0f'),
    },
    systemx: {
      name: 'System X', tagline: 'Modré okná a béžové tlačidlá', group: 'fun', radius: 4, mode: 'light',
      font: 'Tahoma, "Segoe UI", Verdana, sans-serif',
      light: P('#ece9d8', '#f5f4ea', '#ffffff', '#ece9d8', '#aca899', '#111111', '#4d4a3c', '#0033cc', '#316ac5', '#0a5bc4', '#8a5a00', '#b3261e'),
    },
    retro95: {
      name: 'Retro 95', tagline: 'Sivé skosené okná a tmavomodrý titulok', group: 'fun', radius: 0, mode: 'light',
      font: 'Tahoma, "Microsoft Sans Serif", Arial, sans-serif',
      light: P('#c0c0c0', '#c0c0c0', '#d4d4d4', '#b4b4b4', '#808080', '#000000', '#2b2b2b', '#0000a8', '#000080', '#00508a', '#674700', '#a00000'),
    },
    bluepanel: {
      name: 'Blue Panel', tagline: 'Modrý panel, tyrkysová lišta a dvojité rámy', group: 'fun', radius: 0, mode: 'dark', font: MONO,
      dark: P('#00007a', '#0000aa', '#0000b4', '#2c2cc8', '#55ffff', '#ffffff', '#d0d0ff', '#ffff55', '#55ffff', '#55ffff', '#ffff55', '#ff7777'),
    },
    cloudcity: {
      // The one fun theme with both modes: the dark one is Dark Aero (Aero Black glass).
      name: 'Cloud City', tagline: 'Frutiger Aero: slnečné nebo a lesklé sklo, v tmavom režime Dark Aero', group: 'fun', radius: 14, wallpaper: true,
      font: '"Segoe UI", Frutiger, "Frutiger Linotype", "Myriad Pro", Calibri, system-ui, sans-serif',
      light: P('#bfe6fb', '#e8f6ff', '#ffffff', '#d6edfb', '#7fb6dc', '#0b2b44', '#3d5f7a', '#0a56b0', '#1a78c8', '#0a62a8', '#7a5000', '#b3261e'),
      dark: P('#0a0f0b', '#0c120e', '#141b16', '#1d2620', '#3a4a3e', '#eaf6ea', '#a9bcae', '#7ee07e', '#5fd23a', '#5ab0ff', '#ffc857', '#ff7a6b'),
    },
    bios: {
      name: 'BIOS', tagline: 'Lesklé čierne GUI s farebným podsvietením', group: 'fun', radius: 2, mode: 'dark',
      font: '"Segoe UI", Tahoma, Arial, sans-serif',
      dark: P('#1a0609', '#08080a', '#101014', '#1b1b21', '#3a3a44', '#f2f2f4', '#a8a8b2', '#ff6b7a', '#e11d35', '#5ab0ff', '#ffb547', '#ff4d5e'),
    },
    comic: {
      name: 'Comic Pop', tagline: 'Rastrové bodky, hrubé čierne linky a pestré farby', group: 'fun', radius: 0, mode: 'light',
      font: '"Segoe UI", Tahoma, Arial, sans-serif',
      light: P('#ffd23f', '#fff8e6', '#ffffff', '#ffe27a', '#141414', '#141414', '#4a4a4a', '#0b5fd6', '#d11a26', '#0b5fd6', '#9a6600', '#b8131d'),
    },
    newspaper: {
      name: 'Noviny', tagline: 'Pätkové písmo, dvojité linky a krémový papier', group: 'fun', radius: 0, mode: 'light',
      font: 'Georgia, "Times New Roman", serif',
      light: P('#f1ead7', '#f7f1e1', '#fbf7ea', '#ebe3cb', '#3b3226', '#1b1710', '#544a3a', '#6b1a1a', '#8b1a1a', '#1d4e7a', '#7a4a00', '#9b1c1c'),
    },
    editor: {
      // The second fun theme with both modes.
      name: 'Editor', tagline: 'Programátorský editor: záložky súborov, čísla riadkov a stavový riadok', group: 'fun', radius: 2, font: SYSTEM_FONT,
      dark: P('#181818', '#1f1f1f', '#252526', '#2d2d30', '#3c3c3c', '#d4d4d4', '#a0a8b4', '#4fc1ff', '#0078d4', '#75beff', '#d7ba7d', '#f48771'),
      light: P('#dddddd', '#f3f3f3', '#ffffff', '#e8e8e8', '#c8c8c8', '#1f1f1f', '#5a5a5a', '#0451a5', '#0066b8', '#0451a5', '#795e26', '#a31515'),
    },
    skeuo: {
      // Both modes: white modules by day, graphite at night.
      name: 'Skeuo', tagline: 'Skeuomorfizmus: moduly ako hardvér, vypuklé klávesy a zapustené displeje', group: 'fun', radius: 10,
      font: '"SF Pro Text", "Segoe UI", "Helvetica Neue", system-ui, sans-serif',
      light: P('#e4e7ea', '#eceef0', '#f7f8f9', '#e2e5e8', '#c9ced3', '#23272b', '#555d65', '#b3311f', '#d9452b', '#1f5fa8', '#8a5300', '#b3261e'),
      dark: P('#2a2e33', '#1e2125', '#2b2f34', '#33383e', '#41474e', '#e8eaec', '#a9b0b7', '#ff9a85', '#ff5a3c', '#86b6ff', '#ffc45c', '#ff8077'),
    },
    blueprint: {
      name: 'Blueprint', tagline: 'Technický výkres: modrý milimetrový papier a biele čiary', group: 'fun', radius: 0, mode: 'dark', font: MONO,
      dark: P('#163d6d', '#1d4e89', '#215796', '#245a9a', '#9db8dc', '#ffffff', '#d3e2f5', '#ffe08a', '#ffd34d', '#cfe6ff', '#ffe08a', '#ffc4c4'),
    },
    tabula: {
      name: 'Tabuľa', tagline: 'Zelená školská tabuľa, kriedové písmo a rukou kreslené rámy', group: 'fun', radius: 2, mode: 'dark', font: HAND,
      dark: P('#1b2f26', '#20382c', '#27422f', '#1d3328', '#6f8578', '#f6f4ea', '#cbd8c9', '#ffe9a8', '#ffe9a8', '#a8d8ff', '#ffd98a', '#ff9f9f'),
    },
  };
  // Fun themes have a fixed mode; mirror the palette so lookups by either mode work.
  for (const th of Object.values(THEMES)) {
    if (th.mode) th[th.mode === 'light' ? 'dark' : 'light'] = th[th.mode];
    if (th.skinless) th.dark = th.light;
  }
  const FUN_THEME_IDS = Object.keys(THEMES).filter((id) => THEMES[id].group === 'fun');

  const FONTS = [
    { label: 'Podľa témy', value: '' },
    { label: 'Systémové', value: SYSTEM_FONT },
    { label: 'Pätkové', value: 'Georgia, "Times New Roman", serif' },
    { label: 'Neproporcionálne', value: MONO },
  ];

  /* ---------- color math ---------- */
  const HEX = /^#[0-9a-f]{6}$/i;
  function luminance(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return null;
    const n = parseInt(m[1], 16);
    const [r, gr, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * gr + 0.0722 * b;
  }
  function contrastRatio(a, b) {
    const x = luminance(a), y = luminance(b);
    if (x == null || y == null) return null;
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  /** Black or white, whichever reads better on the given background. */
  function onColor(hex) {
    const l = luminance(hex);
    if (l == null) return '#ffffff';
    return contrastRatio('#000000', hex) >= contrastRatio('#ffffff', hex) ? '#000000' : '#ffffff';
  }
  const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgbHex = (c) => '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
  const blend = (a, b, t) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => v + (y[i] - v) * t)); };
  /** Shifts fg toward black or white until it reaches the target contrast on bg. */
  function readable(fg, bg, target) {
    const towards = luminance(bg) > 0.18 ? '#000000' : '#ffffff';
    for (let i = 0; i <= 20; i++) {
      const candidate = blend(fg, towards, i / 20);
      if (contrastRatio(candidate, bg) >= target) return candidate;
    }
    return towards;
  }

  function pastelPalette(hex, dark) {
    const base = HEX.test(hex) ? String(hex).toLowerCase() : '#be185d';
    // Text colors are checked against bg3, the surface with the least contrast.
    if (dark) {
      const bg = blend(base, '#000000', 0.90), bg3 = blend(base, '#000000', 0.80);
      return P(blend(base, '#000000', 0.93), bg, blend(base, '#000000', 0.85), bg3, blend(base, '#ffffff', 0.22),
        readable(blend(base, '#ffffff', 0.72), bg3, 4.5), readable(blend(base, '#ffffff', 0.42), bg3, 4.5),
        readable(blend(base, '#ffffff', 0.85), bg3, 4.5), readable(base, bg, 3),
        readable('#5b9bf0', bg, 4.5), readable('#fbbf24', bg, 4.5), readable('#e8756c', bg, 4.5));
    }
    const bg = blend(base, '#ffffff', 0.95), bg3 = blend(base, '#ffffff', 0.86);
    return P(blend(base, '#ffffff', 0.90), bg, '#ffffff', bg3, blend(base, '#ffffff', 0.70),
      readable(blend(base, '#000000', 0.55), bg3, 4.5), readable(blend(base, '#000000', 0.35), bg3, 4.5),
      readable(blend(base, '#000000', 0.75), bg3, 4.5), readable(base, bg, 3),
      readable('#1d6fd0', bg, 4.5), readable('#8a5a00', bg, 4.5), readable('#b3261e', bg, 4.5));
  }

  // Okabe-Ito based substitutes. Hues are pushed to 4.5:1 against the page in compute().
  const COLORBLIND = {
    deuteranopia: { accent: '#0072b2', link: '#0072b2', info: '#56b4e9', warn: '#e69f00', crit: '#d55e00' },
    protanopia: { accent: '#0072b2', link: '#0072b2', info: '#56b4e9', warn: '#e69f00', crit: '#d55e00' },
    tritanopia: { accent: '#cc3311', link: '#cc3311', info: '#009988', warn: '#ee7733', crit: '#cc3311' },
    achromatopsia: { accent: '#555555', link: '#333333', info: '#555555', warn: '#555555', crit: '#222222' },
  };

  function getTheme(id, customThemes) {
    if (id && String(id).startsWith('c-')) return (customThemes && customThemes[id]) || null;
    return THEMES[id] || null;
  }
  function scheduledMode(schedule, now) {
    if (!schedule || schedule.enabled !== true) return null;
    const light = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(schedule.lightAt || '') ? schedule.lightAt : '07:00';
    const dark = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(schedule.darkAt || '') ? schedule.darkAt : '19:00';
    if (light === dark) return null;
    const date = now instanceof Date ? now : (typeof now === 'number' ? new Date(now) : new Date());
    const minute = date.getHours() * 60 + date.getMinutes();
    const toMin = (v) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5));
    const l = toMin(light), d = toMin(dark);
    const isDark = d < l ? minute >= d && minute < l : minute >= d || minute < l;
    return isDark ? 'dark' : 'light';
  }
  function resolveMode(mode, schedule, now) {
    if (mode === 'auto') {
      const timed = scheduledMode(schedule, now);
      if (timed) return timed;
      return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return mode === 'dark' ? 'dark' : 'light';
  }

  /**
   * Computes everything the page needs from normalized settings:
   * palette variables, mode, font and which component variants apply.
   */
  function compute(s) {
    const theme = getTheme(s.theme, s.customThemes) || THEMES.classic;
    const mode = theme.mode || resolveMode(s.mode, s.modeSchedule);
    const dark = mode === 'dark';
    const p = s.theme === 'pastel' ? pastelPalette(s.pastel, dark) : Object.assign({}, theme[mode] || theme.light || theme.dark);

    if (s.theme === 'bios' && HEX.test(s.biosColor)) {
      p.accent = s.biosColor.toLowerCase();
      p.link = readable(p.accent, p.bg, 4.5);
    }
    if (!theme.skinless && theme.group !== 'custom') {
      if (HEX.test(s.custom.accent)) p.accent = s.custom.accent.toLowerCase();
      if (HEX.test(s.custom.link)) p.link = s.custom.link.toLowerCase();
    }
    const cb = COLORBLIND[s.ui.colorblind];
    if (cb) {
      for (const k of ['link', 'info', 'warn', 'crit']) p[k] = readable(cb[k], p.bg, 4.5);
      p.accent = readable(cb.accent, p.bg, 3);
    }
    const onAccent = onColor(p.accent);
    const radius = theme.group === 'custom' || s.custom.radius === '' || theme.skinless ? theme.radius : s.custom.radius;
    const badge = s.ui.badgeColor === 'custom' ? s.ui.badgeCustomColor : (s.ui.badgeColor !== 'off' ? p[s.ui.badgeColor] || p.accent : p.accent);
    const locked = theme.group === 'fun' && !s.funUnlocked;
    const vars = {
      '--bg-0': p.bg0, '--bg': p.bg, '--bg-2': p.bg2, '--bg-3': p.bg3,
      '--border': p.border, '--text': p.text, '--muted': p.muted,
      '--link': p.link, '--accent': p.accent, '--on-accent': onAccent,
      '--on-header': onColor(p.bg0),
      '--info': p.info, '--warn': p.warn, '--crit': p.crit,
      '--badge': badge, '--on-badge': onColor(badge),
      '--radius': radius + 'px', '--radius-sm': Math.max(2, Math.round(radius / 2)) + 'px',
    };
    // Imported or editor-created themes may independently colour component surfaces. The
    // whitelist is enforced again here so old or malformed stored data cannot set arbitrary CSS.
    const tokenSet = theme.tokens && theme.tokens[mode];
    if (tokenSet && typeof tokenSet === 'object') {
      for (const key of THEME_TOKEN_KEYS) {
        const value = tokenSet[key];
        if (HEX.test(String(value || ''))) vars['--' + key] = String(value).toLowerCase();
      }
    }
    // The global badge override remains authoritative when the user explicitly chose one.
    if (s.ui.badgeColor !== 'off') {
      vars['--badge-bg'] = badge;
      vars['--badge-fg'] = onColor(badge);
    }

    return {
      theme: s.theme,
      mode,
      skinless: !!theme.skinless,
      retro: !!theme.retro,
      fun: theme.group === 'fun',
      // Fun themes have a fixed mode, except the ones that come with both palettes.
      fixedMode: !!theme.mode || !!theme.skinless,
      // Where a custom wallpaper may go: the general themes and fun themes built for one.
      allowsWallpaper: !theme.skinless && (theme.group !== 'fun' || !!theme.wallpaper),
      locked,
      font: theme.group === 'custom' ? (theme.font || '') : (theme.skinless ? '' : s.custom.font) || theme.font || '',
      colorblind: s.ui.colorblind,
      vars,
    };
  }

  /* ---------- custom wallpaper ----------
     The mode the user picked is always the mode the page shows; a wallpaper never swaps the
     palette. Readability is advice for the settings page: how the theme's text reads on the
     picture's average colour under the tint, and from which dim it reads well. */
  const WALLPAPER_MIN = 4.5;
  const slotMean = (slot) => slot.stats.mean || blend(slot.stats.lo, slot.stats.hi, 0.5);

  /** Text contrast of computed vars on a wallpaper slot at the given dim (default: the slot's).
      Null when the picture is unmeasured. */
  function wallpaperContrast(c, slot, dim) {
    if (!slot || !slot.dataUrl || !slot.stats) return null;
    const tint = slot.tint || c.vars['--bg'];
    const k = (dim == null ? slot.dim : dim) / 100;
    return contrastRatio(c.vars['--text'], blend(slotMean(slot), tint, k));
  }

  /** What the settings page tells the user about a slot: the contrast now, the lowest dim at
      which the text reads well (null if no dim gets there with this tint), and whether the tint
      itself suits the mode's text. */
  function wallpaperAdvice(c, slot) {
    const now = wallpaperContrast(c, slot);
    if (now == null) return null;
    let needDim = null;
    for (let d = 0; d <= 90; d++) {
      if (wallpaperContrast(c, slot, d) >= WALLPAPER_MIN) { needDim = d; break; }
    }
    const tintOk = contrastRatio(c.vars['--text'], slot.tint || c.vars['--bg']) >= WALLPAPER_MIN;
    return { contrast: now, ok: now >= WALLPAPER_MIN, needDim, tintOk };
  }

  /** The computed theme with the wallpaper slot of its mode attached (null when there is none). */
  function computeWithWallpaper(s, slotFor) {
    const c = compute(s);
    const slot = slotFor(c.mode);
    c.wallpaper = slot && slot.dataUrl ? slot : null;
    return c;
  }

  /** Measures a picture for wallpaperContrast(): average colour and that of its darkest and
      brightest tenth. Browser only (needs a canvas). */
  async function imageStats(src) {
    const img = new Image();
    img.src = src;
    await img.decode();
    const n = 48;
    const canvas = document.createElement('canvas');
    canvas.width = n;
    canvas.height = n;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('canvas-unavailable');
    ctx.drawImage(img, 0, 0, n, n);
    const d = ctx.getImageData(0, 0, n, n).data;
    const px = [];
    for (let i = 0; i < d.length; i += 4) {
      const hex = rgbHex([d[i], d[i + 1], d[i + 2]]);
      px.push({ rgb: [d[i], d[i + 1], d[i + 2]], l: luminance(hex) });
    }
    px.sort((a, b) => a.l - b.l);
    const tenth = Math.max(1, Math.round(px.length / 10));
    const avg = (list) => rgbHex([0, 1, 2].map((ch) => list.reduce((sum, p) => sum + p.rgb[ch], 0) / list.length));
    return { lo: avg(px.slice(0, tenth)), hi: avg(px.slice(-tenth)), mean: avg(px) };
  }

  // Some browsers return an empty MIME type (or the non-standard image/jpg alias) for local
  // files. Trust the file signature, not only File.type, so valid JPG/PNG wallpapers are not
  // rejected before the browser even tries to decode them.
  async function imageMime(file, options) {
    if (!file || typeof file.slice !== 'function' || !file.size) throw new Error('empty-image');
    const bytes = new Uint8Array(await file.slice(0, 512).arrayBuffer());
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
    if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
    if (bytes.length >= 6 && String.fromCharCode(...bytes.slice(0, 6)).startsWith('GIF8')) return 'image/gif';
    if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF'
        && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return 'image/webp';
    if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(4, 8)) === 'ftyp'
        && ['avif', 'avis'].includes(String.fromCharCode(...bytes.slice(8, 12)))) return 'image/avif';
    // SVG is text; it is only accepted where the caller asks for it (icons), never for wallpapers.
    if (options && options.svg) {
      const head = new TextDecoder().decode(bytes).replace(/^\uFEFF/, '').trimStart();
      if (/^(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*(?:<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(head)) return 'image/svg+xml';
    }
    throw new Error('unsupported-image-type');
  }
  const wallpaperMime = (file) => imageMime(file);

  /** Reads an image file as a data URL whose type comes from the file's signature. */
  async function readImageFile(file, options) {
    const mime = await imageMime(file, options);
    return { mime, dataUrl: await fileAsDataUrl(file, mime) };
  }

  function fileAsDataUrl(file, mime) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const value = String(reader.result || '');
        const comma = value.indexOf(',');
        if (comma < 0) { reject(new Error('invalid-image-data')); return; }
        resolve('data:' + mime + ';base64,' + value.slice(comma + 1));
      };
      reader.onerror = () => reject(reader.error || new Error('image-read-failed'));
      reader.readAsDataURL(file);
    });
  }

  /**
   * Validates and prepares an uploaded wallpaper for both settings and the in-page editor.
   * The picture reaches the page through the --ap-bg-image custom property, and Chromium drops a
   * custom property value over 2 MB, so the stored data URL must stay below that or the page shows
   * no wallpaper at all. A picture that already fits stays byte for byte. A larger one is scaled to
   * at most 3840 px (sharp on a 4K screen) and stored as WebP, stepping quality and then size down
   * until it fits. An animated GIF cannot be re-encoded without losing its animation, so it must fit.
   */
  function wallpaperError(error) {
    const code = error && error.message;
    if (code === 'image-too-large') return 'Obrázok môže mať najviac 20 MB.';
    if (code === 'gif-too-large') return 'Animovaný GIF môže mať najviac 1,4 MB.';
    if (code === 'unsupported-image-type') return 'Podporované sú JPG, PNG, WebP, GIF a AVIF.';
    return 'Obrázok sa nepodarilo načítať. Skús iný súbor.';
  }
  const WALLPAPER_MAX_EDGE = 3840;
  const WALLPAPER_MAX_DATA_URL = 1900000;   // characters; Chromium's custom property limit is 2 MiB
  function wallpaperFits(dataUrl) { return String(dataUrl || '').length <= WALLPAPER_MAX_DATA_URL; }
  async function prepareWallpaper(file) {
    if (!file || file.size > 20 * 1024 * 1024) throw new Error(file ? 'image-too-large' : 'no-image');
    const mime = await wallpaperMime(file);
    let dataUrl = await fileAsDataUrl(file, mime);
    const image = new Image();
    image.src = dataUrl;
    await image.decode();
    const edge = Math.max(image.naturalWidth, image.naturalHeight);

    if (mime === 'image/gif') {
      if (!wallpaperFits(dataUrl)) throw new Error('gif-too-large');
    } else if (edge > WALLPAPER_MAX_EDGE || !wallpaperFits(dataUrl)) {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('canvas-unavailable');
      // Encoding is the slow part, so the size is estimated from each attempt instead of stepped:
      // file size grows roughly with the pixel count, i.e. with the square of the scale.
      let scale = Math.min(1, WALLPAPER_MAX_EDGE / edge);
      let best = '';
      for (let attempt = 0; attempt < 5 && !best; attempt++) {
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const candidate = canvas.toDataURL('image/webp', 0.88);
        if (!/^data:image\/webp;base64,/i.test(candidate)) break;
        if (wallpaperFits(candidate)) best = candidate;
        else scale *= Math.sqrt(WALLPAPER_MAX_DATA_URL / candidate.length) * 0.95;
      }
      if (!best) throw new Error('image-too-large');
      dataUrl = best;
    }

    return { dataUrl, stats: await imageStats(dataUrl), mime, originalBytes: file.size, storedBytes: Math.round(dataUrl.length * 0.75) };
  }

  Object.assign(AP, {
    P, PALETTE_KEYS, THEME_TOKEN_GROUPS, THEME_TOKEN_KEYS, THEMES, FUN_THEME_IDS, FONTS, HEX,
    luminance, contrastRatio, onColor, blend, readable, pastelPalette,
    getTheme, scheduledMode, resolveMode, compute,
    WALLPAPER_MIN, wallpaperContrast, wallpaperAdvice, computeWithWallpaper, imageStats, prepareWallpaper, wallpaperFits, wallpaperError, imageMime, readImageFile,
  });
})(self);
