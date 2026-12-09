// AIS+ themes: palettes, color math and the computation of CSS variables.
// A theme only supplies a palette (12 colors per mode) and a few metadata fields.
// Everything visual is done by the shared component CSS; fun themes add a CSS
// layer in src/styles/themes/<id>.css that overrides tokens and decoration.
(function (g) {
  'use strict';
  const AP = g.AP;

  // P(header, page, surface, raised, border, text, muted, link, accent, info, warn, crit)
  const P = (bg0, bg, bg2, bg3, border, text, muted, link, accent, info, warn, crit) =>
    ({ bg0, bg, bg2, bg3, border, text, muted, link, accent, info, warn, crit });
  const PALETTE_KEYS = ['bg0', 'bg', 'bg2', 'bg3', 'border', 'text', 'muted', 'link', 'accent', 'info', 'warn', 'crit'];

  const SYSTEM_FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  const MONO = 'ui-monospace, "Cascadia Mono", Consolas, "DejaVu Sans Mono", monospace';
  const ROUND = 'ui-rounded, "SF Pro Rounded", Nunito, "Segoe UI", system-ui, sans-serif';

  const THEMES = {
    classic: {
      name: 'Default', tagline: 'Teplé neutrálne tóny', group: 'general', radius: 12, font: '',
      dark: P('#1f1e1d', '#262624', '#2f2e2c', '#3a3936', '#4a4844', '#f0eee6', '#b8b5aa', '#8cb4e6', '#3f74d9', '#5b9bf0', '#e0a73e', '#e8756c'),
      light: P('#ebe8de', '#f5f4ee', '#ffffff', '#ece9df', '#d9d5c7', '#2b2a27', '#6b675d', '#1f5fbf', '#3f74d9', '#2e6ccb', '#966319', '#c53b30'),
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
      name: 'Nostalgia', tagline: 'Pôvodná hlavička starého UIS, zvyšok AIS bez zmien', group: 'fun', radius: 0, mode: 'light',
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
      name: 'Jantárový terminál', tagline: 'Jantár na čiernej a jemné riadkovanie', group: 'fun', radius: 0, mode: 'dark', font: MONO,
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
    wavemenu: {
      name: 'Wave Menu', tagline: 'Svetelná vlna na pozadí, jej farba sa mení podľa mesiaca', group: 'fun', radius: 10, mode: 'dark', font: SYSTEM_FONT,
      dark: P('#000000', '#0a0f1e', '#121a2e', '#1b2540', '#33415f', '#f2f5ff', '#b4bfd9', '#9fd0ff', '#4da3ff', '#9fd0ff', '#ffd479', '#ff9a9a'),
    },
    dorfic: {
      name: 'Dorfic', tagline: 'Biela a oranžová: denné svetlo, lesklá oranžová stena a svietiace kruhy', group: 'fun', radius: 14, mode: 'light',
      font: '"Frutiger", "Frutiger Linotype", "Segoe UI", "Myriad Pro", system-ui, sans-serif',
      light: P('#ff7a1a', '#f1f2f4', '#ffffff', '#f6f1ec', '#dcd6d0', '#241a12', '#6a5a4c', '#b84400', '#e65100', '#1d5fb8', '#8a5300', '#c0261c'),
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
        readable('#5b9bf0', bg, 4.5), readable('#e0a73e', bg, 4.5), readable('#e8756c', bg, 4.5));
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
  function resolveMode(mode) {
    if (mode === 'auto') {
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
    const mode = theme.mode || resolveMode(s.mode);
    const dark = mode === 'dark';
    const p = s.theme === 'pastel' ? pastelPalette(s.pastel, dark) : Object.assign({}, theme[mode] || theme.light || theme.dark);

    if (s.theme === 'bios' && HEX.test(s.biosColor)) {
      p.accent = s.biosColor.toLowerCase();
      p.link = readable(p.accent, p.bg, 4.5);
    }
    if (!theme.skinless) {
      if (HEX.test(s.custom.accent)) p.accent = s.custom.accent.toLowerCase();
      if (HEX.test(s.custom.link)) p.link = s.custom.link.toLowerCase();
    }
    const cb = COLORBLIND[s.ui.colorblind];
    if (cb) {
      for (const k of ['link', 'info', 'warn', 'crit']) p[k] = readable(cb[k], p.bg, 4.5);
      p.accent = readable(cb.accent, p.bg, 3);
    }
    const onAccent = onColor(p.accent);
    const radius = s.custom.radius === '' || theme.skinless ? theme.radius : s.custom.radius;
    const badge = s.ui.badgeColor !== 'off' ? p[s.ui.badgeColor] || p.warn : p.warn;
    const locked = theme.group === 'fun' && !s.funUnlocked;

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
      font: (theme.skinless ? '' : s.custom.font) || theme.font || '',
      colorblind: s.ui.colorblind,
      vars: {
        '--bg-0': p.bg0, '--bg': p.bg, '--bg-2': p.bg2, '--bg-3': p.bg3,
        '--border': p.border, '--text': p.text, '--muted': p.muted,
        '--link': p.link, '--accent': p.accent, '--on-accent': onAccent,
        '--on-header': onColor(p.bg0),
        '--info': p.info, '--warn': p.warn, '--crit': p.crit,
        '--badge': badge, '--on-badge': onColor(badge),
        '--radius': radius + 'px', '--radius-sm': Math.max(2, Math.round(radius / 2)) + 'px',
      },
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

  Object.assign(AP, {
    P, PALETTE_KEYS, THEMES, FUN_THEME_IDS, FONTS, HEX,
    luminance, contrastRatio, onColor, blend, readable, pastelPalette,
    getTheme, resolveMode, compute,
    WALLPAPER_MIN, wallpaperContrast, wallpaperAdvice, computeWithWallpaper, imageStats,
  });
})(self);
