// betterAIS: štýlové témy skupiny "Špeciálne" (paleta + vlastná CSS vrstva).
// Načítava sa hneď po themes.js (content script, popup, nastavenia, background).
// Každá téma = dve palety (tmavá, svetlá) cez P(...) ako ostatné témy + voliteľné `css`.
// `css` sa vkladá len pre aktívnu tému. Znak & sa nahradí rozsahom
//   html[data-bu-theme="<id>"][data-bu-mode]:not([data-bu-off])
// takže sa nič nevypne kill-switchom a žiadne pravidlo neunikne mimo témy.
// Žiadne url() a žiadne externé zdroje: všetko sú gradienty a box-shadow.
(function (g) {
  'use strict';
  const BU = g.BU;
  if (!BU || !BU.THEMES) return;

  const P = (bg0, bg, bg2, bg3, border, text, muted, link, accent, info, warn, crit) =>
    ({ bg0, bg, bg2, bg3, border, text, muted, link, accent, info, warn, crit });

  const scope = (id) => 'html[data-bu-theme="' + id + '"][data-bu-mode]:not([data-bu-off])';
  const build = (id, css) => css.replace(/&/g, scope(id)).replace(/\n{2,}/g, '\n').trim();

  // Spoločné skupiny selektorov (všetko existuje v AIS alebo v betterAIS).
  const CARDS = '.bu-card, .sd-box, .polozky-obal, .zasadky-info, .zasadky-warning, .zasadky-crit, #bu-mail, #bu-schedule, #bu-todo';
  const HEADS = '.bu-card-head, .bu-mail-head';
  const BTNS = 'input[type="submit"], input[type="button"], button:not(.bu-mail-toggle)';
  const FIELDS = 'input[type="text"], input[type="password"], input[type="search"], input[type="number"], input[type="email"], input[type="date"], select, textarea';
  const POPS = '#menu-popup, .bu-pop, #uisFloatingBox, .ui-dialog, .ui-menu, .ui-autocomplete, .ui-datepicker, #bu-palette, #bu-dialog .bu-dialog-card, #uisFixedBox .obsah';
  const HDR_TXT = '#header :is(a, span, div, p, b, strong, small, li, td)';

  /* ================= Retro XP (Luna) ================= */
  const retroxp = `
html[data-bu-theme="retroxp"][data-bu-mode="light"] { --x1:#0a58e0; --x2:#4d9bff; --x3:#083ca8; --xf1:#ffffff; --xf2:#ece9d8; --xe:#aca899; --xb:#003c74; --xi:#7f9db9; }
html[data-bu-theme="retroxp"][data-bu-mode="dark"] { --x1:#3b3b3b; --x2:#6a6a6a; --x3:#161616; --xf1:#454545; --xf2:#2a2a2a; --xe:#666666; --xb:#000000; --xi:#666666; }
& #header, & .sd-header { background-image: linear-gradient(180deg, var(--x2) 0, var(--x1) 12%, var(--x1) 88%, var(--x3) 100%) !important; border-bottom: 1px solid var(--x3) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.4) !important; }
& ${HDR_TXT} { color: #ffffff !important; text-shadow: 0 1px 0 rgba(0,0,0,.5); }
& img.bu-logo-ais { filter: invert(1) brightness(1.15) !important; }
& nav[aria-label="breadcrumb"] { background-image: linear-gradient(180deg, var(--xf1), var(--xf2)) !important; border-top: 0 !important; border-bottom: 1px solid var(--xe) !important; }
& li.bu-links a.bu-link { border-radius: 3px !important; }
& :is(${CARDS}) { background-color: var(--bg-2) !important; border: 1px solid var(--x1) !important; border-radius: 6px 6px 3px 3px !important; box-shadow: 2px 2px 5px rgba(0,0,0,.25) !important; }
& :is(${HEADS}) { background-image: linear-gradient(180deg, var(--x2) 0, var(--x1) 18%, var(--x1) 80%, var(--x3) 100%) !important; border-bottom: 1px solid var(--x3) !important; border-radius: 5px 5px 0 0 !important; }
& :is(${HEADS}) :is(a, span, b, strong, div) { color: #ffffff !important; text-shadow: 0 1px 0 rgba(0,0,0,.5); }
& :is(th, thead td):not(.bu-keep) { background-image: linear-gradient(180deg, var(--xf1), var(--xf2)) !important; border: 1px solid var(--xe) !important; }
& :is(${BTNS}) { background-image: linear-gradient(180deg, var(--xf1) 0, var(--xf2) 85%, rgba(0,0,0,.08) 100%) !important; border: 1px solid var(--xb) !important; border-radius: 3px !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.45); }
& :is(${BTNS}):hover { border-color: #e68b2c !important; box-shadow: inset 0 0 0 1px #ffe38a !important; }
& #bu-ctl .bu-btn { background-image: linear-gradient(180deg, var(--xf1), var(--xf2)) !important; border: 1px solid var(--xb) !important; border-radius: 3px !important; }
& :is(${FIELDS}) { border: 1px solid var(--xi) !important; border-radius: 0 !important; }
& :is(${POPS}) { border: 1px solid var(--x1) !important; border-radius: 6px 6px 0 0 !important; box-shadow: 3px 3px 6px rgba(0,0,0,.35) !important; }
& .ui-dialog .ui-dialog-titlebar { background-image: linear-gradient(180deg, var(--x2), var(--x1)) !important; color: #ffffff !important; }
& img.bu-avatar { border-radius: 3px !important; border: 2px solid #ffffff !important; box-shadow: 0 0 0 1px var(--x3) !important; }
& ::selection { background: #316ac5; color: #ffffff; }
`;

  /* ================= Retro 95 ================= */
  const retro95 = `
html[data-bu-theme="retro95"][data-bu-mode="light"] { --hi:#ffffff; --lo:#808080; --dk:#000000; --fc:#c0c0c0; --f2:#dfdfdf; --t1:#000080; --t2:#1084d0; }
html[data-bu-theme="retro95"][data-bu-mode="dark"] { --hi:#5a5a5a; --lo:#050505; --dk:#000000; --fc:#2a2a2a; --f2:#3a3a3a; --t1:#000000; --t2:#4a4a4a; }
& #header, & .sd-header { background-image: linear-gradient(90deg, var(--t1), var(--t2)) !important; border-bottom: 2px solid var(--dk) !important; }
& ${HDR_TXT} { color: #ffffff !important; font-weight: 700; }
& img.bu-logo-ais { filter: invert(1) brightness(1.15) !important; }
& nav[aria-label="breadcrumb"] { background-color: var(--fc) !important; border: 0 !important; box-shadow: inset 0 1px 0 var(--hi), inset 0 -1px 0 var(--lo) !important; }
& li.bu-links a.bu-link { border-radius: 0 !important; border: 0 !important; box-shadow: inset -1px -1px 0 var(--dk), inset 1px 1px 0 var(--hi), inset -2px -2px 0 var(--lo) !important; background: var(--fc) !important; }
& :is(${CARDS}), & fieldset { background-color: var(--fc) !important; border: 0 !important; border-radius: 0 !important; box-shadow: inset -1px -1px 0 var(--dk), inset 1px 1px 0 var(--hi), inset -2px -2px 0 var(--lo), inset 2px 2px 0 var(--f2) !important; }
& :is(${HEADS}) { background-image: linear-gradient(90deg, var(--t1), var(--t2)) !important; border-bottom: 0 !important; margin: 2px 2px 0 !important; }
& :is(${HEADS}) :is(a, span, b, strong, div) { color: #ffffff !important; }
& :is(th, thead td):not(.bu-keep) { border: 0 !important; background-color: var(--fc) !important; box-shadow: inset -1px -1px 0 var(--dk), inset 1px 1px 0 var(--hi), inset -2px -2px 0 var(--lo) !important; }
& :is(${BTNS}), & #bu-ctl .bu-btn { background-color: var(--fc) !important; border: 0 !important; border-radius: 0 !important; box-shadow: inset -1px -1px 0 var(--dk), inset 1px 1px 0 var(--hi), inset -2px -2px 0 var(--lo), inset 2px 2px 0 var(--f2) !important; }
& :is(${BTNS}):active, & #bu-ctl .bu-btn:active { box-shadow: inset 1px 1px 0 var(--dk), inset -1px -1px 0 var(--hi), inset 2px 2px 0 var(--lo) !important; }
& :is(${FIELDS}) { border: 0 !important; border-radius: 0 !important; background-color: var(--bg-2) !important; box-shadow: inset 1px 1px 0 var(--lo), inset -1px -1px 0 var(--hi), inset 2px 2px 0 var(--dk), inset -2px -2px 0 var(--f2) !important; }
& :is(${POPS}) { border: 0 !important; border-radius: 0 !important; background-color: var(--fc) !important; box-shadow: inset -1px -1px 0 var(--dk), inset 1px 1px 0 var(--hi), inset -2px -2px 0 var(--lo), 4px 4px 0 rgba(0,0,0,.35) !important; }
& .ui-dialog .ui-dialog-titlebar { background-image: linear-gradient(90deg, var(--t1), var(--t2)) !important; color: #ffffff !important; border-radius: 0 !important; }
& img.bu-avatar { border-radius: 0 !important; border: 0 !important; box-shadow: inset 1px 1px 0 var(--lo), 1px 1px 0 var(--hi) !important; }
& #bu-mail .bu-mail-badge { border-radius: 0 !important; }
& ::selection { background: #000080; color: #ffffff; }
`;

  /* ================= Amber CRT ================= */
  const crtamber = `
& body { text-shadow: 0 0 4px color-mix(in srgb, var(--text) 40%, transparent); }
html[data-bu-theme="crtamber"][data-bu-mode="light"]:not([data-bu-off]) body { text-shadow: none; }
html[data-bu-theme="crtamber"][data-bu-mode="dark"]:not([data-bu-off]) body::after { content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 2147482000; background: repeating-linear-gradient(0deg, rgba(0,0,0,.16) 0, rgba(0,0,0,.16) 1px, transparent 1px, transparent 3px), radial-gradient(ellipse at center, transparent 62%, rgba(0,0,0,.45) 100%); }
& #header, & .sd-header { border-bottom: 2px solid var(--accent) !important; }
& :is(${CARDS}), & fieldset { border: 1px solid var(--accent) !important; border-radius: 0 !important; box-shadow: 0 0 10px color-mix(in srgb, var(--accent) 28%, transparent) !important; }
& :is(${HEADS}) { border-bottom: 1px dashed var(--accent) !important; text-transform: uppercase; letter-spacing: .06em; }
& :is(th, thead td):not(.bu-keep) { text-transform: uppercase; letter-spacing: .05em; border-bottom: 1px solid var(--accent) !important; }
& :is(${BTNS}), & #bu-ctl .bu-btn { border: 1px solid var(--accent) !important; border-radius: 0 !important; text-transform: uppercase; letter-spacing: .05em; }
& :is(${BTNS}):hover, & #bu-ctl .bu-btn:hover { background-color: var(--accent) !important; color: var(--on-accent) !important; }
& :is(${FIELDS}) { border-radius: 0 !important; border: 1px solid var(--border-strong) !important; }
& :is(${POPS}) { border: 1px solid var(--accent) !important; border-radius: 0 !important; box-shadow: 0 0 16px color-mix(in srgb, var(--accent) 35%, transparent) !important; }
& #titulek h1::before { content: "> "; opacity: .7; }
& img.bu-avatar { border-radius: 0 !important; filter: sepia(1) saturate(2.5) hue-rotate(-12deg) brightness(.95); }
& li.bu-links a.bu-link, & #bu-mail .bu-mail-badge { border-radius: 0 !important; }
`;

  /* ================= Game Boy ================= */
  const gameboy = `
html[data-bu-theme="gameboy"][data-bu-mode="light"] { --gb-d:#0f380f; --gb-m:#306230; --gb-l:#8bac0f; --gb-x:#9bbc0f; }
html[data-bu-theme="gameboy"][data-bu-mode="dark"] { --gb-d:#9bbc0f; --gb-m:#8bac0f; --gb-l:#306230; --gb-x:#0f380f; }
& #header, & .sd-header { border-bottom: 4px solid var(--gb-d) !important; }
& :is(${CARDS}), & fieldset { border: 3px solid var(--gb-d) !important; border-radius: 0 !important; box-shadow: 4px 4px 0 var(--gb-d) !important; }
& :is(${HEADS}) { border-bottom: 3px solid var(--gb-d) !important; font-weight: 700; }
& :is(th, thead td):not(.bu-keep) { border: 2px solid var(--gb-d) !important; font-weight: 700; }
& :is(${BTNS}), & #bu-ctl .bu-btn { border: 3px solid var(--gb-d) !important; border-radius: 0 !important; font-weight: 700; box-shadow: 0 3px 0 var(--gb-d); }
& :is(${BTNS}):active, & #bu-ctl .bu-btn:active { box-shadow: 0 0 0 var(--gb-d); transform: translateY(3px); }
& :is(${FIELDS}) { border: 2px solid var(--gb-d) !important; border-radius: 0 !important; }
& :is(${POPS}) { border: 3px solid var(--gb-d) !important; border-radius: 0 !important; box-shadow: 5px 5px 0 var(--gb-d) !important; }
& img.bu-avatar { border-radius: 0 !important; border: 3px solid var(--gb-d) !important; image-rendering: pixelated; filter: grayscale(1) sepia(1) hue-rotate(40deg) saturate(2.2) contrast(1.1); }
& :is(.sd-box img, img.bu-icon) { filter: grayscale(1) sepia(1) hue-rotate(40deg) saturate(2.2) contrast(1.1) !important; }
& li.bu-links a.bu-link, & #bu-mail .bu-mail-badge { border-radius: 0 !important; }
& ::selection { background: var(--gb-d); color: var(--gb-x); }
`;

  /* ================= Commodore 64 ================= */
  const c64 = `
html[data-bu-theme="c64"][data-bu-mode="light"] { --c6-f:#352879; }
html[data-bu-theme="c64"][data-bu-mode="dark"] { --c6-f:#7869c4; }
& body::before { content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 2147482000; border: 12px solid var(--c6-f); }
& #header, & .sd-header { border-bottom: 2px solid var(--border-strong) !important; }
& :is(${CARDS}), & fieldset { border: 2px solid var(--border-strong) !important; border-radius: 0 !important; box-shadow: none !important; }
& :is(${HEADS}) { border-bottom: 2px solid var(--border-strong) !important; letter-spacing: .04em; }
& :is(th, thead td):not(.bu-keep) { border: 1px solid var(--border-strong) !important; letter-spacing: .03em; }
& :is(${BTNS}), & #bu-ctl .bu-btn { border: 2px solid var(--border-strong) !important; border-radius: 0 !important; }
& :is(${BTNS}):hover, & #bu-ctl .bu-btn:hover { background-color: var(--accent) !important; color: var(--on-accent) !important; }
& :is(${FIELDS}) { border: 2px solid var(--border-strong) !important; border-radius: 0 !important; }
& :is(${POPS}) { border: 2px solid var(--border-strong) !important; border-radius: 0 !important; box-shadow: none !important; }
& #titulek h1::after { content: "\\2588"; margin-left: .3em; color: var(--accent); }
& img.bu-avatar { border-radius: 0 !important; }
& li.bu-links a.bu-link, & #bu-mail .bu-mail-badge { border-radius: 0 !important; }
`;

  /* ================= Synthwave ================= */
  const synthwave = `
html[data-bu-theme="synthwave"][data-bu-mode="dark"]:not([data-bu-off]), html[data-bu-theme="synthwave"][data-bu-mode="dark"]:not([data-bu-off]) body { background-image: linear-gradient(180deg, #120a24 0%, #26104d 55%, #4a1060 100%) !important; background-attachment: fixed !important; }
html[data-bu-theme="synthwave"][data-bu-mode="light"]:not([data-bu-off]), html[data-bu-theme="synthwave"][data-bu-mode="light"]:not([data-bu-off]) body { background-image: linear-gradient(180deg, #faf3ff 0%, #f1ddff 60%, #ffd9f3 100%) !important; background-attachment: fixed !important; }
& #header, & .sd-header { border-bottom: 2px solid transparent !important; border-image: linear-gradient(90deg, #ff2bd6, #4df0ff) 1 !important; }
& :is(${CARDS}), & fieldset { border: 1px solid color-mix(in srgb, var(--accent) 60%, var(--border)) !important; box-shadow: 0 0 14px color-mix(in srgb, var(--accent) 30%, transparent) !important; }
& :is(${HEADS}) { border-bottom: 1px solid color-mix(in srgb, var(--accent) 60%, var(--border)) !important; text-shadow: 0 0 8px color-mix(in srgb, var(--accent) 70%, transparent); letter-spacing: .03em; }
& #titulek h1, & h1, & h2 { text-shadow: 0 0 10px color-mix(in srgb, var(--accent) 65%, transparent); }
& :is(th, thead td):not(.bu-keep) { border-bottom: 2px solid var(--accent) !important; }
& :is(${BTNS}) { background-image: linear-gradient(90deg, color-mix(in srgb, var(--accent) 35%, transparent), color-mix(in srgb, var(--link) 25%, transparent)) !important; border: 1px solid var(--accent) !important; box-shadow: 0 0 8px color-mix(in srgb, var(--accent) 35%, transparent); }
& :is(${BTNS}):hover { box-shadow: 0 0 14px color-mix(in srgb, var(--accent) 60%, transparent) !important; }
& :is(${FIELDS}) { border: 1px solid color-mix(in srgb, var(--link) 55%, var(--border)) !important; }
& :is(${POPS}) { border: 1px solid var(--accent) !important; box-shadow: 0 0 22px color-mix(in srgb, var(--accent) 45%, transparent) !important; }
& img.bu-avatar { border: 2px solid var(--accent) !important; box-shadow: 0 0 10px color-mix(in srgb, var(--accent) 60%, transparent) !important; }
`;

  /* ================= CRT (zelený fosfor, podľa Jantára) ================= */
  const crt = crtamber.replace(/crtamber/g, 'crt');

  /* ================= Aqua / sklo ================= */
  const aqua = `
html[data-bu-theme="aqua"][data-bu-mode="light"]:not([data-bu-off]), html[data-bu-theme="aqua"][data-bu-mode="light"]:not([data-bu-off]) body { background-image: radial-gradient(900px 500px at 12% -5%, #bfe3ff 0%, transparent 60%), radial-gradient(800px 500px at 95% 10%, #d9ecff 0%, transparent 55%), linear-gradient(180deg, #eaf3fb, #dcebf8) !important; background-attachment: fixed !important; }
html[data-bu-theme="aqua"][data-bu-mode="dark"]:not([data-bu-off]), html[data-bu-theme="aqua"][data-bu-mode="dark"]:not([data-bu-off]) body { background-image: radial-gradient(900px 500px at 12% -5%, #153a66 0%, transparent 60%), radial-gradient(800px 500px at 95% 10%, #123055 0%, transparent 55%), linear-gradient(180deg, #101e30, #0a1422) !important; background-attachment: fixed !important; }
& #header, & .sd-header { background-color: color-mix(in srgb, var(--bg-0) 72%, transparent) !important; backdrop-filter: blur(14px) saturate(1.5); border-bottom: 1px solid color-mix(in srgb, var(--text) 14%, transparent) !important; }
& nav[aria-label="breadcrumb"] { background-color: color-mix(in srgb, var(--bg-2) 55%, transparent) !important; backdrop-filter: blur(10px); border-bottom: 1px solid color-mix(in srgb, var(--text) 12%, transparent) !important; border-top: 0 !important; }
& :is(${CARDS}), & fieldset { background-color: color-mix(in srgb, var(--bg-2) 62%, transparent) !important; backdrop-filter: blur(14px) saturate(1.4); border: 1px solid color-mix(in srgb, var(--text) 16%, transparent) !important; box-shadow: 0 8px 24px rgba(10,40,90,.14), inset 0 1px 0 rgba(255,255,255,.45) !important; }
& :is(${HEADS}) { background-color: color-mix(in srgb, var(--bg-3) 55%, transparent) !important; }
& :is(${BTNS}) { background-image: linear-gradient(180deg, rgba(255,255,255,.55) 0, rgba(255,255,255,.12) 50%, rgba(255,255,255,0) 51%, rgba(255,255,255,.18) 100%) !important; border-radius: 999px !important; border: 1px solid color-mix(in srgb, var(--accent) 55%, var(--border)) !important; padding-left: 14px; padding-right: 14px; box-shadow: 0 1px 2px rgba(0,0,0,.18); }
& :is(${BTNS}):hover { background-color: var(--accent-soft) !important; }
& :is(${FIELDS}) { border-radius: 8px !important; background-color: color-mix(in srgb, var(--bg-2) 80%, transparent) !important; }
& :is(${POPS}) { background-color: color-mix(in srgb, var(--bg-2) 82%, transparent) !important; backdrop-filter: blur(18px) saturate(1.5); border-radius: 14px !important; box-shadow: 0 16px 40px rgba(10,40,90,.25) !important; }
& img.bu-avatar { box-shadow: 0 0 0 2px rgba(255,255,255,.6), 0 3px 10px rgba(10,40,90,.3) !important; }
`;

  /* ================= Noviny ================= */
  const newspaper = `
& #header, & .sd-header { border-bottom: 4px double var(--border) !important; }
& nav[aria-label="breadcrumb"] { border-top: 0 !important; border-bottom: 1px solid var(--border) !important; }
& #titulek h1 { font-size: 1.9rem; letter-spacing: -.01em; text-align: center; border-bottom: 3px double var(--border); padding-bottom: 8px; }
& :is(${CARDS}), & fieldset { border: 1px solid var(--border) !important; border-top: 3px solid var(--border) !important; border-radius: 0 !important; box-shadow: none !important; }
& :is(${HEADS}) { border-bottom: 1px solid var(--border) !important; font-variant: small-caps; letter-spacing: .04em; font-weight: 700; }
& :is(th, thead td):not(.bu-keep) { border: 0 !important; border-top: 2px solid var(--border) !important; border-bottom: 1px solid var(--border) !important; font-variant: small-caps; letter-spacing: .04em; }
& td { border-left: 0 !important; border-right: 0 !important; }
& :is(${BTNS}), & #bu-ctl .bu-btn { border: 1px solid var(--border) !important; border-radius: 0 !important; font-variant: small-caps; letter-spacing: .03em; }
& :is(${BTNS}):hover { background-color: var(--accent) !important; color: var(--on-accent) !important; }
& :is(${FIELDS}) { border-radius: 0 !important; border: 1px solid var(--border) !important; }
& :is(${POPS}) { border: 1px solid var(--border) !important; border-top: 3px solid var(--border) !important; border-radius: 0 !important; box-shadow: 4px 4px 0 rgba(0,0,0,.18) !important; }
& img.bu-avatar { border-radius: 0 !important; filter: grayscale(.85) contrast(1.05); }
& li.bu-links a.bu-link, & #bu-mail .bu-mail-badge { border-radius: 0 !important; }
`;

  /* ================= DOS / Norton Commander ================= */
  const dos = `
& #header, & .sd-header { background-color: #00aaaa !important; background-image: none !important; border-bottom: 0 !important; }
& ${HDR_TXT} { color: #000000 !important; }
& img.bu-logo-ais { filter: none !important; }
& nav[aria-label="breadcrumb"] { border-top: 0 !important; border-bottom: 3px double var(--border-strong) !important; }
& :is(${CARDS}), & fieldset { border: 3px double var(--border-strong) !important; border-radius: 0 !important; box-shadow: 6px 6px 0 rgba(0,0,0,.55) !important; }
& :is(${HEADS}) { border-bottom: 3px double var(--border-strong) !important; }
& :is(th, thead td):not(.bu-keep) { border: 1px solid var(--border-strong) !important; }
& :is(${BTNS}), & #bu-ctl .bu-btn { border: 0 !important; border-radius: 0 !important; background-color: #00aaaa !important; color: #000000 !important; box-shadow: 3px 3px 0 rgba(0,0,0,.55); }
& :is(${BTNS}):hover, & #bu-ctl .bu-btn:hover { background-color: #55ffff !important; }
& #bu-ctl .bu-btn svg { stroke: #000000; }
& :is(${FIELDS}) { border: 1px solid var(--border-strong) !important; border-radius: 0 !important; }
& :is(${POPS}) { border: 3px double var(--border-strong) !important; border-radius: 0 !important; box-shadow: 8px 8px 0 rgba(0,0,0,.6) !important; }
& img.bu-avatar { border-radius: 0 !important; }
& li.bu-links a.bu-link, & #bu-mail .bu-mail-badge { border-radius: 0 !important; }
& ::selection { background: #00aaaa; color: #000000; }
`;

  /* ================= Lisa (1-bitový dither) ================= */
  // Žiadna skutočná šedá: len čierna/biela a vzory. Text vždy leží na čistej plnej ploche (nikdy na dithere).
  const lisa = `
html[data-bu-theme="lisa"][data-bu-mode="light"] { --lf:#000000; --lb:#ffffff; --l-icon:grayscale(1) contrast(100); }
html[data-bu-theme="lisa"][data-bu-mode="dark"] { --lf:#ffffff; --lb:#000000; --l-icon:grayscale(1) contrast(100) invert(1); }
& { background-color: var(--lb) !important; background-image: conic-gradient(var(--lf) 25%, var(--lb) 0 50%, var(--lf) 0 75%, var(--lb) 0) !important; background-size: 2px 2px !important; background-attachment: scroll !important; }
& body { background: var(--lb) !important; margin: 10px !important; min-height: calc(100vh - 20px); box-sizing: border-box; border: 2px solid var(--lf); box-shadow: 2px 2px 0 var(--lf); -webkit-font-smoothing: none; font-smooth: never; text-rendering: optimizeSpeed; }
& *, & *::before, & *::after { transition: none !important; }
& #header, & .sd-header { background: var(--lb) !important; border-bottom: 2px solid var(--lf) !important; box-shadow: none !important; }
& ${HDR_TXT} { color: var(--lf) !important; }
& nav[aria-label="breadcrumb"] { background: var(--lb) !important; border-top: 0 !important; border-bottom: 1px solid var(--lf) !important; }
& li.bu-links a.bu-link { border-radius: 0 !important; border: 1px solid var(--lf) !important; background: var(--lb) !important; }
& li.bu-links a.bu-link:hover { background: var(--lf) !important; color: var(--lb) !important; }
& :is(${CARDS}), & fieldset { background: var(--lb) !important; border: 2px solid var(--lf) !important; border-radius: 0 !important; box-shadow: 2px 2px 0 var(--lf) !important; transform: none !important; }
& :is(${HEADS}) { background: repeating-linear-gradient(0deg, var(--lf) 0 1px, var(--lb) 1px 3px) !important; border-bottom: 2px solid var(--lf) !important; justify-content: center; }
& :is(${HEADS}) > :is(a, span, b, strong, div) { background: var(--lb) !important; color: var(--lf) !important; padding: 0 8px !important; }
& :is(th, thead td):not(.bu-keep) { background: var(--lb) !important; border: 1px solid var(--lf) !important; border-bottom: 2px solid var(--lf) !important; font-weight: 700; }
& tr:hover > :is(td, th):not(.bu-keep), & #bu-mail .bu-mail-list li:hover { background: var(--lf) !important; color: var(--lb) !important; }
& tr:hover > :is(td, th) :is(a, span, b, i, font), & #bu-mail .bu-mail-list li:hover :is(a, span, b, strong, div) { color: var(--lb) !important; }
& :is(${BTNS}), & #bu-ctl .bu-btn { background: var(--lb) !important; color: var(--lf) !important; border: 2px solid var(--lf) !important; border-radius: 8px !important; box-shadow: none !important; transform: none !important; }
& :is(${BTNS}):is(:hover, :active, :focus-visible), & #bu-ctl .bu-btn:is(:hover, :active) { background: var(--lf) !important; color: var(--lb) !important; }
& #bu-ctl .bu-btn svg { stroke: var(--lf); }
& #bu-ctl .bu-btn:is(:hover, :active) svg { stroke: var(--lb) !important; }
& input[type="submit"] { box-shadow: 0 0 0 2px var(--lb), 0 0 0 4px var(--lf) !important; margin: 4px; }
& :is(${FIELDS}) { background: var(--lb) !important; color: var(--lf) !important; border: 2px solid var(--lf) !important; border-radius: 0 !important; box-shadow: none !important; }
& :is(${POPS}) { background: var(--lb) !important; border: 2px solid var(--lf) !important; border-radius: 0 !important; box-shadow: 2px 2px 0 var(--lf) !important; }
& :is(img.bu-icon, .sd-box img, #header img, img.bu-avatar, .bu-card img) { filter: var(--l-icon) !important; image-rendering: pixelated; border-radius: 0 !important; }
& ::selection { background: var(--lf); color: var(--lb); }
`;

  /* ================= Ubuntu (Yaru) ================= */
  const ubuntu = `
html[data-bu-theme="ubuntu"][data-bu-mode="light"] { --u-b1:#f6f5f4; --u-b2:#e6e4e1; --u-bd:#cdc7c2; }
html[data-bu-theme="ubuntu"][data-bu-mode="dark"] { --u-b1:#3f3a42; --u-b2:#4a444d; --u-bd:#17111a; }
& #header, & .sd-header { border-bottom: 1px solid var(--u-bd) !important; }
& li.bu-links a.bu-link { border-radius: 6px !important; }
& li.bu-links a.bu-link:is(:hover, :focus-visible, [aria-current]) { box-shadow: inset 0 -2px 0 var(--accent) !important; }
& :is(${CARDS}), & fieldset { border: 1px solid var(--border) !important; border-radius: 6px !important; box-shadow: 0 1px 2px rgba(0,0,0,.10) !important; }
& :is(${HEADS}) { background-color: var(--bg-3) !important; font-weight: 700; }
& .bu-card:hover :is(${HEADS}) { box-shadow: inset 0 -2px 0 var(--accent) !important; }
& :is(${BTNS}), & #bu-ctl .bu-btn { background-color: var(--u-b1) !important; border: 1px solid var(--u-bd) !important; border-radius: 6px !important; box-shadow: none !important; }
& :is(${BTNS}):hover, & #bu-ctl .bu-btn:hover { background-color: var(--u-b2) !important; }
& input[type="submit"] { background-color: var(--accent) !important; color: var(--on-accent) !important; border-color: color-mix(in srgb, var(--accent) 75%, #000000) !important; }
& input[type="submit"]:hover { background-color: color-mix(in srgb, var(--accent) 88%, #000000) !important; }
& :is(${FIELDS}) { border: 1px solid var(--u-bd) !important; border-radius: 6px !important; }
& :is(${FIELDS}):focus { border-color: var(--accent) !important; box-shadow: 0 0 0 1px var(--accent) !important; outline: 0 !important; }
& :is(${POPS}) { border: 1px solid var(--u-bd) !important; border-radius: 8px !important; box-shadow: 0 6px 20px rgba(0,0,0,.28) !important; }
& :is(th, thead td):not(.bu-keep) { border-bottom: 2px solid var(--border-strong) !important; }
& ::selection { background: var(--accent); color: var(--on-accent); }
`;

  /* ================= PS2 (modrá noc) ================= */
  const ps2 = `
html[data-bu-theme="ps2"][data-bu-mode="dark"] { --p-bg: radial-gradient(ellipse 70% 55% at 50% 38%, rgba(60,120,255,.30) 0, transparent 70%), radial-gradient(ellipse 100% 90% at 50% 40%, #0a1a6b 0%, #061046 55%, #02051a 100%); --p-card: rgba(0,0,0,.58); --p-pop: rgba(2,6,32,.95); --p-line: #5ab4ff; --p-glow: 0 0 16px rgba(60,140,255,.30), 0 6px 22px rgba(0,0,10,.55); --p-field: rgba(0,0,0,.45); --p-head: linear-gradient(180deg, rgba(90,180,255,.30), rgba(90,180,255,.04)); --p-btn: linear-gradient(180deg, rgba(90,180,255,.38), rgba(20,60,160,.38)); --p-tower: rgba(120,190,255,.20); }
html[data-bu-theme="ps2"][data-bu-mode="light"] { --p-bg: radial-gradient(ellipse 90% 70% at 50% 25%, #ffffff 0%, #dcebfb 60%, #bcd6f3 100%); --p-card: rgba(255,255,255,.78); --p-pop: rgba(255,255,255,.97); --p-line: #7aa8e0; --p-glow: 0 0 12px rgba(70,130,220,.20), 0 4px 16px rgba(30,60,120,.18); --p-field: #ffffff; --p-head: linear-gradient(180deg, rgba(60,140,230,.22), rgba(60,140,230,.04)); --p-btn: linear-gradient(180deg, #ffffff, #cfe2f8); --p-tower: rgba(40,100,200,.10); }
& { background: var(--p-bg) !important; background-attachment: fixed !important; }
& body { background: transparent !important; }
& body::after { content: ""; position: fixed; left: 0; right: 0; bottom: 0; height: 44vh; pointer-events: none; z-index: -1; background: linear-gradient(0deg, var(--p-tower), transparent) 5% 100% / 2.4vw 55% no-repeat, linear-gradient(0deg, var(--p-tower), transparent) 9% 100% / 1.8vw 85% no-repeat, linear-gradient(0deg, var(--p-tower), transparent) 14% 100% / 2.2vw 40% no-repeat, linear-gradient(0deg, var(--p-tower), transparent) 82% 100% / 2.2vw 70% no-repeat, linear-gradient(0deg, var(--p-tower), transparent) 88% 100% / 1.6vw 100% no-repeat, linear-gradient(0deg, var(--p-tower), transparent) 94% 100% / 2.4vw 50% no-repeat; }
& #header, & .sd-header { background: var(--p-card) !important; border-bottom: 1px solid var(--p-line) !important; box-shadow: 0 0 14px rgba(60,140,255,.25) !important; }
& nav[aria-label="breadcrumb"] { background: transparent !important; border-top: 0 !important; border-bottom: 1px solid var(--p-line) !important; }
& :is(${CARDS}), & fieldset { background: var(--p-card) !important; border: 1px solid var(--p-line) !important; border-radius: 10px !important; box-shadow: var(--p-glow) !important; }
& :is(${HEADS}) { background: var(--p-head) !important; border-bottom: 1px solid var(--p-line) !important; }
& :is(th, thead td):not(.bu-keep) { background: var(--p-head) !important; border-bottom: 1px solid var(--p-line) !important; }
& tr:hover > :is(td, th):not(.bu-keep) { background: color-mix(in srgb, var(--accent) 18%, transparent) !important; }
& :is(${BTNS}), & #bu-ctl .bu-btn { background: var(--p-btn) !important; border: 1px solid var(--p-line) !important; border-radius: 6px !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.35); }
& :is(${BTNS}):hover, & #bu-ctl .bu-btn:hover { box-shadow: 0 0 12px var(--accent), inset 0 1px 0 rgba(255,255,255,.35) !important; }
& :is(${FIELDS}) { background: var(--p-field) !important; border: 1px solid var(--p-line) !important; border-radius: 6px !important; }
& :is(${POPS}) { background: var(--p-pop) !important; border: 1px solid var(--p-line) !important; border-radius: 10px !important; box-shadow: var(--p-glow) !important; }
& img.bu-avatar { border: 2px solid var(--p-line) !important; box-shadow: 0 0 10px var(--accent) !important; }
`;

  /* ================= macOS X (Aqua 2001 / Graphite) ================= */
  const macosx = `
html[data-bu-theme="macosx"][data-bu-mode="light"] { --m-stripe: repeating-linear-gradient(0deg, #ececec 0 2px, #e6e6e6 2px 4px); --m-head: linear-gradient(180deg, #f6f6f6 0, #e2e2e2 50%, #cfcfcf 100%); --m-btn: linear-gradient(180deg, #fdfdfd, #d6d6d6); --m-gloss: linear-gradient(180deg, rgba(255,255,255,.85) 0, rgba(255,255,255,.25) 50%, rgba(255,255,255,0) 51%); --m-bd: #8e8e8e; --m-p1: #7dbbff; --m-p2: #2a74dc; --m-pbd: #1a55a8; }
html[data-bu-theme="macosx"][data-bu-mode="dark"] { --m-stripe: repeating-linear-gradient(0deg, #3c3c3e 0 2px, #383839 2px 4px); --m-head: linear-gradient(180deg, #6a6a6c 0, #4c4c4e 50%, #3a3a3c 100%); --m-btn: linear-gradient(180deg, #727274, #454547); --m-gloss: linear-gradient(180deg, rgba(255,255,255,.40) 0, rgba(255,255,255,.10) 50%, rgba(255,255,255,0) 51%); --m-bd: #151515; --m-p1: #8c99b0; --m-p2: #465670; --m-pbd: #1e2838; }
& { background-image: var(--m-stripe) !important; }
& body { background-image: var(--m-stripe) !important; }
& #header, & .sd-header { background-image: var(--m-head) !important; border-bottom: 1px solid var(--m-bd) !important; box-shadow: 0 1px 4px rgba(0,0,0,.25) !important; }
& nav[aria-label="breadcrumb"] { background-image: var(--m-head) !important; border-top: 0 !important; border-bottom: 1px solid var(--m-bd) !important; }
& :is(${CARDS}), & fieldset { border: 1px solid var(--m-bd) !important; border-radius: 7px 7px 4px 4px !important; box-shadow: 0 6px 18px rgba(0,0,0,.30), 0 0 0 .5px rgba(0,0,0,.25) !important; }
& :is(${HEADS}) { background-image: var(--m-head) !important; border-bottom: 1px solid var(--m-bd) !important; }
& :is(${HEADS})::before { content: ""; flex: 0 0 56px; height: 12px; background: radial-gradient(circle at 6px 4px, rgba(255,255,255,.75) 0 2px, transparent 3px), radial-gradient(circle at 27px 4px, rgba(255,255,255,.75) 0 2px, transparent 3px), radial-gradient(circle at 48px 4px, rgba(255,255,255,.75) 0 2px, transparent 3px), radial-gradient(circle at 6px 6px, #ff4d42 0 5px, transparent 5.5px), radial-gradient(circle at 27px 6px, #ffb700 0 5px, transparent 5.5px), radial-gradient(circle at 48px 6px, #00c43a 0 5px, transparent 5.5px); }
& :is(th, thead td):not(.bu-keep) { background-image: var(--m-head) !important; border: 1px solid var(--m-bd) !important; }
& tr:hover > :is(td, th):not(.bu-keep) { background-color: color-mix(in srgb, #3d80df 22%, transparent) !important; }
& :is(${BTNS}) { background-image: var(--m-gloss), var(--m-btn) !important; border: 1px solid var(--m-bd) !important; border-radius: 999px !important; padding-left: 14px; padding-right: 14px; box-shadow: inset 0 -1px 0 rgba(0,0,0,.12), 0 1px 2px rgba(0,0,0,.30) !important; }
& #bu-ctl .bu-btn { background-image: var(--m-gloss), var(--m-btn) !important; border: 1px solid var(--m-bd) !important; border-radius: 999px !important; box-shadow: 0 1px 2px rgba(0,0,0,.30) !important; }
& input[type="submit"] { background-image: var(--m-gloss), linear-gradient(180deg, var(--m-p1), var(--m-p2)) !important; border-color: var(--m-pbd) !important; color: #ffffff !important; text-shadow: 0 -1px 0 rgba(0,0,0,.35); }
& :is(${BTNS}):active, & #bu-ctl .bu-btn:active { filter: brightness(.88); }
& :is(${FIELDS}) { border: 1px solid var(--m-bd) !important; border-radius: 3px !important; box-shadow: inset 0 1px 2px rgba(0,0,0,.35) !important; }
& :is(${FIELDS}):focus { box-shadow: 0 0 0 3px rgba(90,160,255,.65), inset 0 1px 2px rgba(0,0,0,.35) !important; outline: 0 !important; }
& :is(${POPS}) { border: 1px solid var(--m-bd) !important; border-radius: 6px !important; box-shadow: 0 8px 22px rgba(0,0,0,.40) !important; }
& ::selection { background: #3d80df; color: #ffffff; }
`;

  /* ================= Liquid Glass (2025) ================= */
  // Rozmazanie len na kartách, hlavičke a vyskakovacích paneloch (nie na každom prvku). Záloha: nepriesvitné karty.
  const GLASS = `${CARDS}, fieldset`;
  const liquidglass = `
html[data-bu-theme="liquidglass"][data-bu-mode="light"] { --g-bg: radial-gradient(60% 50% at 15% 10%, #ffb8d9 0, transparent 60%), radial-gradient(55% 50% at 85% 15%, #9ad0ff 0, transparent 60%), radial-gradient(60% 55% at 70% 92%, #b9f0d6 0, transparent 60%), radial-gradient(50% 50% at 8% 85%, #d6c2ff 0, transparent 60%), linear-gradient(180deg, #eef2fb, #e4eaf7); --g-card: rgba(255,255,255,.40); --g-pop: rgba(255,255,255,.72); --g-solid: #ffffff; --g-bdr: rgba(255,255,255,.55); --g-btn: rgba(255,255,255,.50); --g-field: rgba(255,255,255,.60); --g-hi: inset 0 1px 0 rgba(255,255,255,.6), inset 0 -1px 0 rgba(255,255,255,.12); --g-sh: 0 8px 32px rgba(40,60,140,.16); }
html[data-bu-theme="liquidglass"][data-bu-mode="dark"] { --g-bg: radial-gradient(60% 50% at 15% 10%, #4a1f7a 0, transparent 60%), radial-gradient(55% 50% at 85% 15%, #0e4a8a 0, transparent 60%), radial-gradient(60% 55% at 70% 92%, #0b5b57 0, transparent 60%), radial-gradient(50% 50% at 8% 85%, #6a1f5a 0, transparent 60%), linear-gradient(180deg, #0d1024, #080a18); --g-card: rgba(32,36,76,.46); --g-pop: rgba(24,28,64,.78); --g-solid: #1a1d3a; --g-bdr: rgba(255,255,255,.18); --g-btn: rgba(255,255,255,.12); --g-field: rgba(0,0,0,.30); --g-hi: inset 0 1px 0 rgba(255,255,255,.28), inset 0 -1px 0 rgba(255,255,255,.05); --g-sh: 0 8px 32px rgba(0,0,0,.40); }
& { background-image: var(--g-bg) !important; background-attachment: fixed !important; }
& body { background-image: var(--g-bg) !important; background-attachment: fixed !important; }
& #header, & .sd-header { background: var(--g-card) !important; backdrop-filter: blur(20px) saturate(180%); -webkit-backdrop-filter: blur(20px) saturate(180%); border-bottom: 1px solid var(--g-bdr) !important; box-shadow: var(--g-hi) !important; }
& nav[aria-label="breadcrumb"] { background: transparent !important; border-top: 0 !important; border-bottom: 1px solid var(--g-bdr) !important; }
& :is(${GLASS}) { background: var(--g-card) !important; backdrop-filter: blur(20px) saturate(180%); -webkit-backdrop-filter: blur(20px) saturate(180%); border: 1px solid var(--g-bdr) !important; border-radius: 24px !important; box-shadow: var(--g-hi), var(--g-sh) !important; }
& :is(${HEADS}) { background: color-mix(in srgb, #ffffff 14%, transparent) !important; border-bottom: 1px solid var(--g-bdr) !important; }
& :is(th, thead td):not(.bu-keep) { background: color-mix(in srgb, #ffffff 14%, transparent) !important; border-color: var(--g-bdr) !important; }
& :is(${BTNS}), & #bu-ctl .bu-btn { background: var(--g-btn) !important; border: 1px solid var(--g-bdr) !important; border-radius: 999px !important; padding-left: 16px; padding-right: 16px; box-shadow: var(--g-hi), 0 2px 8px rgba(0,0,0,.12) !important; }
& #bu-ctl .bu-btn { padding-left: 0; padding-right: 0; }
& input[type="submit"] { background: var(--accent) !important; color: var(--on-accent) !important; border-color: transparent !important; }
& :is(${FIELDS}) { background: var(--g-field) !important; border: 1px solid var(--g-bdr) !important; border-radius: 14px !important; box-shadow: inset 0 1px 2px rgba(0,0,0,.10) !important; }
& :is(${POPS}) { background: var(--g-pop) !important; backdrop-filter: blur(28px) saturate(180%); -webkit-backdrop-filter: blur(28px) saturate(180%); border: 1px solid var(--g-bdr) !important; border-radius: 22px !important; box-shadow: var(--g-hi), 0 16px 48px rgba(0,0,0,.28) !important; }
& img.bu-avatar { box-shadow: 0 0 0 2px var(--g-bdr), 0 4px 14px rgba(0,0,0,.25) !important; }
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
& :is(${GLASS}), & #header, & .sd-header { background: var(--g-solid) !important; }
& :is(${POPS}) { background: var(--g-solid) !important; }
}
@media (prefers-reduced-transparency: reduce) {
& :is(${GLASS}), & #header, & .sd-header, & :is(${POPS}) { background: var(--g-solid) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
}
`;

  /* ================= Wii (biela konzola) ================= */
  const wii = `
html[data-bu-theme="wii"][data-bu-mode="light"] { --w-card:#ffffff; --w-line:#c6dcec; --w-in: inset 0 2px 0 #ffffff, inset 0 -12px 18px -8px rgba(140,190,225,.38); --w-sh: 0 6px 16px rgba(60,130,190,.22); --w-bar:#ffffff; --w-top: radial-gradient(ellipse 80% 40% at 50% -5%, #ffffff 0, transparent 70%); }
html[data-bu-theme="wii"][data-bu-mode="dark"] { --w-card:#132a4d; --w-line:#2b4a7a; --w-in: inset 0 1px 0 rgba(255,255,255,.12), inset 0 -12px 18px -8px rgba(62,198,255,.14); --w-sh: 0 6px 18px rgba(0,0,0,.45); --w-bar:#0a1830; --w-top: radial-gradient(ellipse 80% 40% at 50% -5%, rgba(62,198,255,.16) 0, transparent 70%); }
& { background-image: var(--w-top) !important; background-attachment: fixed !important; }
& body { background-image: var(--w-top) !important; background-attachment: fixed !important; padding-bottom: 64px !important; }
& body::after { content: ""; position: fixed; left: 0; right: 0; bottom: 0; height: 52px; z-index: 9000; pointer-events: none; background: var(--w-bar); border-top: 2px solid var(--w-line); border-radius: 50% 50% 0 0 / 24px 24px 0 0; box-shadow: 0 -4px 14px rgba(60,130,190,.18); }
& #header, & .sd-header { border-bottom: 1px solid var(--w-line) !important; box-shadow: 0 4px 14px rgba(60,130,190,.14) !important; }
& :is(${CARDS}), & fieldset { background: var(--w-card) !important; border: 1px solid var(--w-line) !important; border-radius: 18px !important; box-shadow: var(--w-in), var(--w-sh) !important; }
& :is(${CARDS}):is(:hover, :focus-within) { border-color: #3ec6ff !important; box-shadow: var(--w-in), 0 0 0 4px #3ec6ff !important; }
& :is(${HEADS}) { background: transparent !important; border-bottom: 1px solid var(--w-line) !important; font-weight: 700; }
& :is(${BTNS}), & #bu-ctl .bu-btn { background: var(--w-card) !important; border: 1px solid var(--w-line) !important; border-radius: 999px !important; box-shadow: var(--w-in), 0 2px 6px rgba(60,130,190,.18) !important; }
& :is(${BTNS}):hover, & #bu-ctl .bu-btn:hover { box-shadow: var(--w-in), 0 0 0 3px #3ec6ff !important; border-color: #3ec6ff !important; }
& input[type="submit"] { background: var(--accent) !important; color: var(--on-accent) !important; }
& :is(a, button, input, select, textarea):focus-visible { outline: 0 !important; box-shadow: 0 0 0 4px #3ec6ff !important; }
& :is(${FIELDS}) { border: 1px solid var(--w-line) !important; border-radius: 12px !important; }
& :is(${POPS}) { background: var(--w-card) !important; border: 1px solid var(--w-line) !important; border-radius: 18px !important; box-shadow: var(--w-in), 0 12px 32px rgba(60,130,190,.30) !important; }
& img.bu-avatar { border: 3px solid var(--w-card) !important; box-shadow: 0 0 0 1px var(--w-line), 0 3px 10px rgba(60,130,190,.30) !important; }
`;

  /* ================= Amiga Workbench (4 farby) ================= */
  // Modrá #0055aa, biela, čierna, oranžová #ff8800. Palety majú tmavšiu oranžovú pre kontrast; výplne používajú presnú #ff8800.
  const amiga = `
& { background: #0055aa !important; }
& body { background: #ffffff !important; margin: 12px !important; min-height: calc(100vh - 24px); box-sizing: border-box; border: 2px solid #000000; }
& #header, & .sd-header { background: #ffffff !important; border-bottom: 2px solid #000000 !important; box-shadow: none !important; }
& ${HDR_TXT} { color: #000000 !important; }
& nav[aria-label="breadcrumb"] { background: #ffffff !important; border-top: 0 !important; border-bottom: 2px solid #000000 !important; }
& :is(${CARDS}), & fieldset { background: #ffffff !important; border: 2px solid #000000 !important; border-radius: 0 !important; box-shadow: none !important; transform: none !important; }
& :is(${HEADS}) { background: #0055aa !important; border-bottom: 2px solid #000000 !important; }
& :is(${HEADS}) :is(a, span, b, strong, div) { color: #ffffff !important; }
& :is(${HEADS})::before, & :is(${HEADS})::after { content: ""; flex: 0 0 18px; width: 18px; height: 14px; box-sizing: border-box; background: #ffffff; border: 2px solid #000000; }
& :is(${HEADS})::after { margin-left: auto; }
& :is(th, thead td):not(.bu-keep) { background: #0055aa !important; border: 2px solid #000000 !important; }
& :is(th, thead td):not(.bu-keep) :is(a, span, b, div, font) { color: #ffffff !important; }
& tr:hover > :is(td, th):not(.bu-keep), & #bu-mail .bu-mail-list li:hover { background: #ff8800 !important; color: #000000 !important; }
& tr:hover > td :is(a, span, b, font), & #bu-mail .bu-mail-list li:hover :is(a, span, b, strong, div) { color: #000000 !important; }
& :is(${BTNS}), & #bu-ctl .bu-btn { background: #ffffff !important; color: #000000 !important; border: 2px solid #000000 !important; border-radius: 0 !important; box-shadow: none !important; transform: none !important; }
& :is(${BTNS}):hover, & #bu-ctl .bu-btn:hover { background: #ff8800 !important; }
& :is(${BTNS}):active, & #bu-ctl .bu-btn:active { background: #000000 !important; color: #ffffff !important; }
& #bu-ctl .bu-btn svg { stroke: #000000; }
& #bu-ctl .bu-btn:active svg { stroke: #ffffff; }
& :is(${FIELDS}) { background: #ffffff !important; border: 2px solid #000000 !important; border-radius: 0 !important; }
& :is(${FIELDS}):focus { outline: 2px solid #ff8800 !important; outline-offset: 0; }
& :is(${POPS}) { background: #ffffff !important; border: 2px solid #000000 !important; border-radius: 0 !important; box-shadow: none !important; }
& img.bu-avatar { border-radius: 0 !important; border: 2px solid #000000 !important; }
& li.bu-links a.bu-link, & #bu-mail .bu-mail-badge { border-radius: 0 !important; }
& ::selection { background: #ff8800; color: #000000; }
`;

  /* ================= BeOS (žltá záložka) ================= */
  const beos = `
& #header, & .sd-header { border-bottom: 1px solid #000000 !important; box-shadow: inset 0 -3px 0 #ffcb00 !important; }
& ${HDR_TXT} { color: #000000 !important; }
& :is(${CARDS}), & fieldset { background: #e8e8e8 !important; border: 1px solid #000000 !important; border-radius: 0 !important; box-shadow: inset 1px 1px 0 #ffffff, inset -1px -1px 0 #898989, 2px 2px 0 rgba(0,0,0,.25) !important; transform: none !important; }
& :is(${HEADS}) { background: #cbcbcb !important; padding: 0 !important; gap: 0 !important; align-items: flex-end; border-bottom: 1px solid #000000 !important; }
& :is(${HEADS}) > :is(a, span, b, strong, div):first-of-type { background: #ffcb00 !important; color: #000000 !important; padding: 3px 20px 3px 10px !important; font-weight: 700; border-top: 1px solid #000000; border-left: 1px solid #000000; clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 100%, 0 100%); }
& :is(th, thead td):not(.bu-keep) { background: #cbcbcb !important; border: 0 !important; box-shadow: inset 1px 1px 0 #ffffff, inset -1px -1px 0 #898989 !important; }
& tr:hover > :is(td, th):not(.bu-keep), & #bu-mail .bu-mail-list li:hover { background: #fff0b3 !important; }
& :is(${BTNS}), & #bu-ctl .bu-btn { background: #e8e8e8 !important; border: 1px solid #6b6b6b !important; border-radius: 3px !important; box-shadow: inset 1px 1px 0 #ffffff, inset -1px -1px 0 #a0a0a0 !important; }
& :is(${BTNS}):hover, & #bu-ctl .bu-btn:hover { background: #f4f4f4 !important; }
& :is(${BTNS}):active, & #bu-ctl .bu-btn:active { box-shadow: inset 1px 1px 0 #8a8a8a, inset -1px -1px 0 #ffffff !important; }
& input[type="submit"] { outline: 1px solid #000000; outline-offset: 1px; }
& :is(${FIELDS}) { background: #ffffff !important; border: 1px solid #6b6b6b !important; border-radius: 0 !important; box-shadow: inset 1px 1px 0 #898989, inset -1px -1px 0 #ffffff !important; }
& :is(${POPS}) { background: #e8e8e8 !important; border: 1px solid #000000 !important; border-radius: 0 !important; box-shadow: inset 1px 1px 0 #ffffff, inset -1px -1px 0 #898989, 3px 3px 0 rgba(0,0,0,.3) !important; }
& img.bu-avatar { border-radius: 0 !important; border: 1px solid #000000 !important; }
& li.bu-links a.bu-link { border-radius: 3px !important; }
& ::selection { background: #ffcb00; color: #000000; }
`;

  /* ================= NeXT (grafit) ================= */
  const next = `
html[data-bu-theme="next"][data-bu-mode="dark"] { --n-up: inset 1px 1px 0 #8a8a8a, inset 2px 2px 0 #5a5a5a, inset -1px -1px 0 #000000, inset -2px -2px 0 #1a1a1a; --n-dn: inset 1px 1px 0 #000000, inset 2px 2px 0 #1a1a1a, inset -1px -1px 0 #8a8a8a; }
& #header, & .sd-header { border-bottom: 1px solid #000000 !important; box-shadow: inset 0 -1px 0 #5a5a5a !important; }
& :is(${CARDS}), & fieldset { border: 1px solid #000000 !important; border-radius: 0 !important; box-shadow: var(--n-up), 3px 3px 0 #000000 !important; transform: none !important; }
& :is(${HEADS}) { background: #000000 !important; border-bottom: 1px solid #5a5a5a !important; font-weight: 700; }
& :is(${HEADS}) :is(a, span, b, strong, div) { color: #e6e6e6 !important; }
& :is(th, thead td):not(.bu-keep) { background-color: #4a4a4a !important; border: 1px solid #000000 !important; box-shadow: var(--n-up) !important; }
& tr:hover > :is(td, th):not(.bu-keep), & #bu-mail .bu-mail-list li:hover { background: #cfcfcf !important; color: #000000 !important; }
& tr:hover > :is(td, th) :is(a, span, b, font), & #bu-mail .bu-mail-list li:hover :is(a, span, b, strong, div) { color: #000000 !important; }
& :is(${BTNS}), & #bu-ctl .bu-btn { background-color: #4a4a4a !important; border: 1px solid #000000 !important; border-radius: 0 !important; box-shadow: var(--n-up) !important; transform: none !important; }
& :is(${BTNS}):hover, & #bu-ctl .bu-btn:hover { background-color: #5c5c5c !important; }
& :is(${BTNS}):active, & #bu-ctl .bu-btn:active { box-shadow: var(--n-dn) !important; }
& :is(${FIELDS}) { background-color: #1f1f1f !important; border: 1px solid #000000 !important; border-radius: 0 !important; box-shadow: var(--n-dn) !important; }
& :is(${POPS}) { border: 1px solid #000000 !important; border-radius: 0 !important; box-shadow: var(--n-up), 4px 4px 0 #000000 !important; }
& a:not(.bu-keep) { text-decoration: underline !important; }
& img.bu-avatar { border-radius: 0 !important; border: 1px solid #000000 !important; filter: grayscale(1); }
& li.bu-links a.bu-link, & #bu-mail .bu-mail-badge { border-radius: 0 !important; }
& ::selection { background: #dcdcdc; color: #000000; }
`;

  /* ================= Aero (sklenená modrá) ================= */
  const aero = `
html[data-bu-theme="aero"][data-bu-mode="light"] { --a-glass: linear-gradient(180deg, rgba(255,255,255,.80) 0, rgba(255,255,255,.25) 49%, rgba(255,255,255,0) 50%), linear-gradient(180deg, #bcd9f5, #7fb0e3); --a-btn: linear-gradient(180deg, #f2f2f2 0, #ebebeb 49%, #dddddd 50%, #cfcfcf 100%); --a-btn-h: linear-gradient(180deg, #eaf6fd 0, #d9f0fc 49%, #bee6fd 50%, #a7d9f5 100%); --a-btn-a: linear-gradient(180deg, #c4e5f6 0, #b5ddf2 49%, #98d1ef 50%, #68b3db 100%); }
& #header, & .sd-header { background-image: var(--a-glass) !important; border-bottom: 1px solid #5b7fa8 !important; box-shadow: inset 0 -1px 0 rgba(255,255,255,.6), 0 2px 8px rgba(0,0,0,.25) !important; }
& ${HDR_TXT} { color: #101010 !important; text-shadow: 0 0 8px #ffffff, 0 0 2px #ffffff; }
& nav[aria-label="breadcrumb"] { background-image: linear-gradient(180deg, #ffffff, #eaf1fa) !important; border-top: 0 !important; border-bottom: 1px solid #b9cbe2 !important; }
& :is(${CARDS}), & fieldset { border: 1px solid rgba(0,0,0,.45) !important; border-radius: 7px 7px 3px 3px !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.7), 0 3px 12px rgba(0,0,0,.28) !important; }
& :is(${HEADS}) { background-image: var(--a-glass) !important; border-bottom: 1px solid #5b7fa8 !important; }
& :is(${HEADS}) :is(a, span, b, strong, div) { color: #101010 !important; text-shadow: 0 0 8px #ffffff, 0 0 2px #ffffff; }
& :is(${HEADS})::after { content: ""; margin-left: auto; flex: 0 0 34px; width: 34px; height: 16px; border: 1px solid #5a1a0f; border-top: 0; border-radius: 0 0 4px 4px; background: linear-gradient(180deg, #e8a79a 0, #c8452f 49%, #b02a14 50%, #d4553c 100%); box-shadow: inset 0 0 0 1px rgba(255,255,255,.5); }
& :is(th, thead td):not(.bu-keep) { background-image: linear-gradient(180deg, #ffffff, #e9eff7) !important; border: 1px solid #d5dfe5 !important; }
& tr:hover > :is(td, th):not(.bu-keep), & #bu-mail .bu-mail-list li:hover { background-color: #e5f3fb !important; }
& :is(${BTNS}), & #bu-ctl .bu-btn { background-image: var(--a-btn) !important; border: 1px solid #707070 !important; border-radius: 3px !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.75) !important; }
& :is(${BTNS}):hover, & #bu-ctl .bu-btn:hover { background-image: var(--a-btn-h) !important; border-color: #3c7fb1 !important; }
& :is(${BTNS}):active, & #bu-ctl .bu-btn:active { background-image: var(--a-btn-a) !important; border-color: #2c628b !important; }
& input[type="submit"] { border-color: #3c7fb1 !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.75), inset 0 0 3px 1px #7bc8f0 !important; }
& :is(${FIELDS}) { border: 1px solid #abadb3 !important; border-radius: 2px !important; box-shadow: inset 0 1px 1px rgba(0,0,0,.12) !important; }
& :is(${POPS}) { border: 1px solid #5b7fa8 !important; border-radius: 6px !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.7), 0 6px 18px rgba(0,0,0,.35) !important; }
& img.bu-avatar { border: 2px solid #ffffff !important; box-shadow: 0 0 0 1px #5b7fa8, 0 2px 6px rgba(0,0,0,.3) !important; }
& ::selection { background: #3399ff; color: #ffffff; }
`;

  /* ================= XMB (fialová vlna) ================= */
  const xmb = `
& { background-image: radial-gradient(ellipse 120% 40% at 20% 108%, transparent 0 58%, rgba(170,150,255,.30) 59%, rgba(170,150,255,0) 62%), radial-gradient(ellipse 110% 45% at 78% 112%, transparent 0 58%, rgba(120,170,255,.26) 59%, rgba(120,170,255,0) 63%), radial-gradient(ellipse 140% 50% at 50% 120%, rgba(120,70,220,.45) 0 55%, transparent 56%), radial-gradient(ellipse 90% 40% at 85% 0%, rgba(90,140,255,.25), transparent 70%), linear-gradient(180deg, #0a0a2e 0%, #2a1163 58%, #47208a 100%) !important; background-attachment: fixed !important; }
& body { background: transparent !important; }
& #header, & .sd-header { background: linear-gradient(180deg, rgba(10,6,40,.88), rgba(25,12,70,.72)) !important; border-bottom: 1px solid rgba(190,170,255,.35) !important; box-shadow: none !important; }
& nav[aria-label="breadcrumb"] { background: transparent !important; border-top: 0 !important; border-bottom: 1px solid rgba(190,170,255,.25) !important; }
& :is(${CARDS}), & fieldset { background: rgba(18,10,56,.60) !important; border: 1px solid rgba(190,170,255,.35) !important; border-radius: 14px !important; box-shadow: 0 8px 28px rgba(5,0,40,.50), inset 0 1px 0 rgba(255,255,255,.12) !important; }
& :is(${CARDS}):hover { box-shadow: 0 0 18px rgba(170,190,255,.45), inset 0 1px 0 rgba(255,255,255,.18) !important; border-color: rgba(220,210,255,.7) !important; }
& :is(${HEADS}) { background: linear-gradient(90deg, rgba(150,130,255,.28), rgba(150,130,255,0)) !important; border-bottom: 1px solid rgba(190,170,255,.35) !important; }
& :is(th, thead td):not(.bu-keep) { background: rgba(150,130,255,.18) !important; border-bottom: 1px solid rgba(190,170,255,.45) !important; }
& tr:hover > :is(td, th):not(.bu-keep), & #bu-mail .bu-mail-list li:hover { background: rgba(255,255,255,.10) !important; }
& :is(${BTNS}), & #bu-ctl .bu-btn { background: rgba(255,255,255,.08) !important; border: 1px solid rgba(255,255,255,.40) !important; border-radius: 999px !important; box-shadow: none !important; }
& :is(${BTNS}):hover, & #bu-ctl .bu-btn:hover { background: rgba(255,255,255,.18) !important; box-shadow: 0 0 14px rgba(180,200,255,.70) !important; }
& input[type="submit"] { background: var(--accent) !important; color: var(--on-accent) !important; border-color: transparent !important; }
& :is(${FIELDS}) { background: rgba(0,0,0,.35) !important; border: 1px solid rgba(190,170,255,.40) !important; border-radius: 8px !important; }
& :is(${POPS}) { background: rgba(14,8,48,.96) !important; border: 1px solid rgba(190,170,255,.40) !important; border-radius: 14px !important; box-shadow: 0 12px 36px rgba(5,0,40,.65) !important; }
& img.bu-avatar { border: 2px solid rgba(200,190,255,.7) !important; box-shadow: 0 0 14px rgba(170,150,255,.6) !important; }
`;

  /* ================= Material (tónové povrchy) ================= */
  const material = `
html[data-bu-theme="material"][data-bu-mode="light"] { --md-sc:#e8def8; --md-on:#1d192b; --md-field:#e7e0ec; --md-el: 0 1px 2px rgba(0,0,0,.30), 0 1px 3px 1px rgba(0,0,0,.15); }
html[data-bu-theme="material"][data-bu-mode="dark"] { --md-sc:#4a4458; --md-on:#e8def8; --md-field:#36343b; --md-el: 0 1px 2px rgba(0,0,0,.50), 0 1px 3px 1px rgba(0,0,0,.30); }
& #header, & .sd-header { border-bottom: 0 !important; box-shadow: var(--md-el) !important; }
& li.bu-links a.bu-link { border-radius: 999px !important; }
& :is(${CARDS}), & fieldset { border: 1px solid var(--border) !important; border-radius: 28px !important; box-shadow: none !important; }
& :is(${HEADS}) { background-color: var(--md-sc) !important; border-bottom: 0 !important; }
& :is(${HEADS}) :is(a, span, b, strong, div) { color: var(--md-on) !important; }
& :is(th, thead td):not(.bu-keep) { background-color: var(--md-sc) !important; border-color: var(--border) !important; }
& tr:hover > :is(td, th):not(.bu-keep), & #bu-mail .bu-mail-list li:hover { background-color: color-mix(in srgb, var(--accent) 8%, transparent) !important; }
& :is(${BTNS}), & #bu-ctl .bu-btn { background-color: var(--md-sc) !important; color: var(--md-on) !important; border: 0 !important; border-radius: 999px !important; padding-left: 20px; padding-right: 20px; box-shadow: none !important; }
& #bu-ctl .bu-btn { padding-left: 0; padding-right: 0; }
& :is(${BTNS}):hover, & #bu-ctl .bu-btn:hover { box-shadow: var(--md-el) !important; }
& input[type="submit"] { background-color: var(--accent) !important; color: var(--on-accent) !important; }
& :is(${FIELDS}) { background-color: var(--md-field) !important; border: 0 !important; border-bottom: 2px solid var(--muted) !important; border-radius: 12px 12px 4px 4px !important; }
& :is(${FIELDS}):focus { border-bottom-color: var(--accent) !important; outline: 0 !important; }
& :is(${POPS}) { border: 0 !important; border-radius: 20px !important; box-shadow: 0 4px 12px rgba(0,0,0,.25) !important; }
& img.bu-avatar { border-radius: 50% !important; }
& ::selection { background: var(--md-sc); color: var(--md-on); }
`;

  const MONO = 'ui-monospace, "Cascadia Mono", Consolas, "Courier New", monospace';
  const ROUND = 'ui-rounded, "SF Pro Rounded", Nunito, "Segoe UI", system-ui, sans-serif';

  const FUN = {
    retroxp: {
      name: 'Retro XP', tagline: 'Modré okno, béžové tlačidlá, nostalgia z roku 2001', radius: 4, font: 'Tahoma, "Segoe UI", Verdana, sans-serif', group: 'fun',
      mode: 'light',
      light: P('#ece9d8', '#f5f4ea', '#ffffff', '#ece9d8', '#aca899', '#111111', '#4d4a3c', '#0033cc', '#316ac5', '#0a5bc4', '#8a5a00', '#b3261e'),
      css: build('retroxp', retroxp),
    },
    retro95: {
      name: 'Retro 95', tagline: 'Sivé skosené okná a tmavomodrý titulok', radius: 0, font: 'Tahoma, "Microsoft Sans Serif", Arial, sans-serif', group: 'fun',
      mode: 'light',
      light: P('#c0c0c0', '#c0c0c0', '#d4d4d4', '#b4b4b4', '#808080', '#000000', '#2b2b2b', '#0000a8', '#000080', '#00508a', '#674700', '#a00000'),
      css: build('retro95', retro95),
    },
    crtamber: {
      name: 'Jantárový terminál', tagline: 'Jantár na čiernej, jemné scanlines', radius: 0, font: MONO, group: 'fun',
      dark:  P('#0a0700', '#0f0a00', '#171000', '#221800', '#6b4a00', '#ffb000', '#d09000', '#ffd24d', '#ffb000', '#ffcc66', '#ffdd88', '#ff7043'),
      mode: 'dark',
      css: build('crtamber', crtamber),
    },
    gameboy: {
      name: 'Game Boy', tagline: 'Štyri odtiene zelenej, pixelové tiene', radius: 0, font: MONO, group: 'fun',
      mode: 'light',
      light: P('#8bac0f', '#9bbc0f', '#a8c716', '#8bac0f', '#0f380f', '#0f380f', '#173f17', '#0f380f', '#306230', '#0f380f', '#173f17', '#3a1a0f'),
      css: build('gameboy', gameboy),
    },
    c64: {
      name: 'Commodore 64', tagline: 'Modrá obrazovka a svetlomodrý rám', radius: 0, font: MONO, group: 'fun',
      dark:  P('#352879', '#40318d', '#4a3ba0', '#5547b0', '#7869c4', '#e6e2ff', '#cfcaff', '#ffffaa', '#a99bff', '#aaeeff', '#ffe08a', '#ffb0a0'),
      mode: 'dark',
      css: build('c64', c64),
    },
    synthwave: {
      name: 'Synthwave', tagline: 'Fialová noc, ružový a tyrkysový neón', radius: 6, font: '', group: 'fun',
      dark:  P('#120a24', '#1a1033', '#241547', '#2f1b5c', '#5b3a9e', '#f3e8ff', '#c0a8e8', '#4df0ff', '#ff2bd6', '#4df0ff', '#ffd166', '#ff6b8a'),
      mode: 'dark',
      css: build('synthwave', synthwave),
    },
    crt: {
      name: 'CRT', tagline: 'Zelený fosforový terminál, jemné scanlines', radius: 0, font: MONO, group: 'fun',
      mode: 'dark',
      dark:  P('#000a00', '#000f00', '#001700', '#002200', '#00a000', '#33ff66', '#00d090', '#66ff99', '#00ff66', '#66ffaa', '#aaff88', '#ff7043'),
      css: build('crt', crt),
    },
    newspaper: {
      name: 'Noviny', tagline: 'Pätkové písmo, dvojité linky, krémový papier', radius: 0, font: 'Georgia, "Times New Roman", serif', group: 'fun',
      mode: 'light',
      light: P('#f1ead7', '#f7f1e1', '#fbf7ea', '#ebe3cb', '#3b3226', '#1b1710', '#544a3a', '#6b1a1a', '#8b1a1a', '#1d4e7a', '#7a4a00', '#9b1c1c'),
      css: build('newspaper', newspaper),
    },
    dos: {
      name: 'DOS (Norton)', tagline: 'Modrý panel, tyrkysová lišta, dvojité rámy', radius: 0, font: MONO, group: 'fun',
      dark:  P('#00007a', '#0000aa', '#0000b4', '#2c2cc8', '#55ffff', '#ffffff', '#d0d0ff', '#ffff55', '#55ffff', '#55ffff', '#ffff55', '#ff7777'),
      mode: 'dark',
      css: build('dos', dos),
    },
    lisa: {
      name: 'Lisa', tagline: 'Jednobitový dither a srafované titulky (Lisa, 1983)', radius: 0, font: 'Chicago, ChicagoFLF, Geneva, ui-monospace, "Cascadia Mono", Consolas, monospace', group: 'fun',
      dark:  P('#000000', '#000000', '#000000', '#000000', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff'),
      light: P('#ffffff', '#ffffff', '#ffffff', '#ffffff', '#000000', '#000000', '#000000', '#000000', '#000000', '#000000', '#000000', '#000000'),
      css: build('lisa', lisa),
    },
    ubuntu: {
      name: 'Ubuntu (Yaru)', tagline: 'Oranžový akcent, baklažánová hlavička (Ubuntu)', radius: 6, font: 'Ubuntu, "Ubuntu Sans", Cantarell, system-ui, sans-serif', group: 'fun',
      dark:  P('#2c001e', '#2b2630', '#35303a', '#413b47', '#554e5c', '#f2f2f2', '#c3bccb', '#ff9a73', '#e95420', '#7fbcff', '#f5c05a', '#ff8f87'),
      light: P('#ebe9e7', '#fafafa', '#ffffff', '#f0eeec', '#cdc7c2', '#333333', '#5e5c64', '#b6360a', '#e95420', '#0b5fa5', '#8a5a00', '#c01c28'),
      css: build('ubuntu', ubuntu),
    },
    ps2: {
      name: 'PlayStation 2', tagline: 'Tmavomodré pozadie, azúrová žiara a veže (PS2)', radius: 10, font: '', group: 'fun',
      dark:  P('#02051a', '#050d3a', '#071045', '#0c1a66', '#2f6fd0', '#ffffff', '#b4cdf5', '#6fd3ff', '#2ec4ff', '#8fd8ff', '#ffd36b', '#ff9a9a'),
      light: P('#cfe0f7', '#eef5fd', '#ffffff', '#dce9f9', '#9dbbe6', '#0a1a4d', '#41578f', '#0a4fc2', '#0a7fd8', '#0a62a6', '#7a5200', '#b3261e'),
      css: build('ps2', ps2),
    },
    macosx: {
      name: 'Mac OS X', tagline: 'Pásikové pozadie, lesklé pilulky a semafor (Aqua, 2001)', radius: 6, font: '"Lucida Grande", "Lucida Sans Unicode", system-ui, sans-serif', group: 'fun',
      dark:  P('#303032', '#3a3a3c', '#46464a', '#56565a', '#1a1a1a', '#f2f2f2', '#ceced1', '#afd0ff', '#6aa6f7', '#8cc4ff', '#f0c060', '#ff9a90'),
      light: P('#dedede', '#ececec', '#ffffff', '#dcdcdc', '#a5a5a5', '#111111', '#555555', '#0a3fc0', '#2f7be0', '#0a5fb0', '#7a5200', '#b3261e'),
      css: build('macosx', macosx),
    },
    liquidglass: {
      name: 'Liquid Glass', tagline: 'Priesvitné sklo nad farebným pozadím (Apple, 2025)', radius: 24, font: 'system-ui, -apple-system, "SF Pro Text", "Segoe UI", sans-serif', group: 'fun',
      dark:  P('#12152e', '#0d1024', '#1a1d3a', '#262a52', '#4a4f86', '#f4f6ff', '#b9bfe6', '#7dbbff', '#0a84ff', '#8cc8ff', '#f5c562', '#ff9a94'),
      light: P('#eaeffa', '#eef2fb', '#ffffff', '#e2e8f6', '#c4cde6', '#141a33', '#4a5373', '#0a56c8', '#0a7aff', '#0a62b0', '#7a5200', '#b3261e'),
      css: build('liquidglass', liquidglass),
    },
    wii: {
      name: 'Wii', tagline: 'Kanály s modrou žiarou a spodná lišta (Wii)', radius: 18, font: ROUND, group: 'fun',
      dark:  P('#0a1830', '#0c1d38', '#132a4d', '#1a3560', '#2b4a7a', '#eaf6ff', '#a6c4e0', '#7fd8ff', '#3ec6ff', '#7fd8ff', '#ffd27a', '#ff9a94'),
      light: P('#ffffff', '#e9f1f7', '#ffffff', '#dcebf5', '#b9d3e6', '#1c3347', '#4d687e', '#0a62a8', '#0e7fc0', '#0a62a8', '#7a5200', '#b3261e'),
      css: build('wii', wii),
    },
    amiga: {
      name: 'Amiga Workbench', tagline: 'Modrý podklad, biele okná, oranžový výber (Amiga)', radius: 0, font: '"Topaz New", Topaz, ui-monospace, "Cascadia Mono", Consolas, monospace', group: 'fun',
      mode: 'light',
      light: P('#ffffff', '#ffffff', '#ffffff', '#ffffff', '#000000', '#000000', '#000000', '#0055aa', '#b35400', '#0055aa', '#8a4b00', '#a00000'),
      css: build('amiga', amiga),
    },
    beos: {
      name: 'BeOS', tagline: 'Žltá záložka titulku na sivom okne (BeOS)', radius: 0, font: '"Bitstream Vera Sans", Verdana, "DejaVu Sans", sans-serif', group: 'fun',
      mode: 'light',
      light: P('#d8d8d8', '#d8d8d8', '#e8e8e8', '#cbcbcb', '#898989', '#000000', '#2e2e2e', '#0033a0', '#7a5c00', '#0a4f8f', '#6e4a00', '#a00000'),
      css: build('beos', beos),
    },
    next: {
      name: 'NeXTSTEP', tagline: 'Tmavosivé skosené okná, minimum farieb (NeXT)', radius: 0, font: 'Helvetica, Arial, "Liberation Sans", sans-serif', group: 'fun',
      mode: 'dark',
      dark:  P('#1a1a1a', '#2b2b2b', '#3a3a3a', '#333333', '#000000', '#f0f0f0', '#c8c8c8', '#ffffff', '#e0e0e0', '#cfcfcf', '#e6c878', '#f0968a'),
      css: build('next', next),
    },
    aero: {
      name: 'Windows Aero', tagline: 'Lesklá modrá hlavička a tlačidlá (Vista / Windows 7)', radius: 6, font: '"Segoe UI", system-ui, Arial, sans-serif', group: 'fun',
      mode: 'light',
      light: P('#a9cbee', '#f0f4f9', '#ffffff', '#e4edf8', '#8ea8c8', '#1a1a1a', '#47586d', '#0a50b0', '#2a73c8', '#0a5aa0', '#7a5200', '#b3261e'),
      css: build('aero', aero),
    },
    xmb: {
      name: 'XMB', tagline: 'Fialovo-modrý podklad s vlnami (XrossMediaBar)', radius: 14, font: '', group: 'fun',
      mode: 'dark',
      dark:  P('#0d0a2c', '#150f40', '#1f1760', '#2c2282', '#6a58b8', '#f4f0ff', '#c4baf2', '#a8d8ff', '#9aa8ff', '#9fd8ff', '#ffd884', '#ff9aaa'),
      css: build('xmb', xmb),
    },
    material: {
      name: 'Material You', tagline: 'Pastelové povrchy, zaoblenie 28 px, pilulky (Material You)', radius: 28, font: 'Roboto, "Google Sans", system-ui, sans-serif', group: 'fun',
      dark:  P('#211f26', '#141218', '#1d1b20', '#2b2930', '#49454f', '#e6e0e9', '#cac4d0', '#d0bcff', '#d0bcff', '#8fcdff', '#f1c36a', '#f2b8b5'),
      light: P('#f3edf7', '#fef7ff', '#f7f2fa', '#ece6f0', '#cac4d0', '#1d1b20', '#49454f', '#6750a4', '#6750a4', '#00639b', '#7d5700', '#b3261e'),
      css: build('material', material),
    },
  };

  for (const t of Object.values(FUN)) if (t.mode) t[t.mode === 'light' ? 'dark' : 'light'] = t[t.mode];
  BU.THEMES.nostalgia.group = 'fun';
  Object.assign(BU.THEMES, FUN);
  BU.FUN_THEME_IDS = Object.keys(FUN).concat('nostalgia');
})(self);
