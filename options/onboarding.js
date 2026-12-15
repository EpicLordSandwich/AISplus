// AIS+ settings: the first-run welcome ("ahoj" written by hand over a soft gradient) and a short
// guided tour through the settings. Shown once; the Pomocník panel can start it again.
(function () {
  'use strict';
  const DONE_KEY = 'ap:onboarding';
  const AHOJ = 'M18 140 C34 141 44 132 52 122 C62 108 80 100 95 106 C84 96 58 104 50 124 C44 146 78 148 95 116 '
    + 'C96 128 95 140 105 142 C125 138 150 95 152 60 C154 35 135 32 133 55 C130 85 128 120 127 142 '
    + 'C132 115 150 100 165 103 C180 107 176 130 178 138 C180 145 190 143 200 136 '
    + 'C205 125 215 104 232 102 C252 100 262 125 250 138 C238 150 215 145 217 125 C219 108 240 100 262 104 '
    + 'C275 106 285 100 290 100 C292 130 294 165 288 190 C282 212 255 210 258 192 C262 175 290 160 322 140';
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  // Each step opens its panel (if any) and points at one element on it.
  const STEPS = [
    { title: 'Toto sú nastavenia AIS+', text: 'Za minútu ti ukážem, čo kde nájdeš. Všetko, čo tu zmeníš, sa hneď uloží a prejaví v AIS.' },
    { panel: 'prehlad', target: '.nav', title: 'Menu', text: 'Nastavenia sú rozdelené podľa toho, čo chceš upraviť: vzhľad, domovskú stránku, produktivitu, AIS a osobné veci.' },
    { panel: 'prehlad', target: '#settingsSearch', title: 'Hľadanie', text: 'Nevieš, kde niečo je? Napíš to sem, napríklad „tmavý režim“. Funguje aj Ctrl + K.' },
    { panel: 'vzhlad', target: '#store .theme-group', title: 'Témy', text: 'Vyber si vzhľad AIS. Default je naša podpisová téma, ostatné menia farby alebo celý štýl.' },
    { panel: 'vzhlad', target: '#modeRow', title: 'Svetlý alebo tmavý režim', text: 'Prepni ručne, nechaj ho riadiť systémom, alebo podľa času.' },
    { panel: 'pozadie', target: '#bgCard', title: 'Vlastné pozadie', text: 'Nahraj tapetu pre domovskú stránku, zvlášť pre svetlý a tmavý režim. Karty môžu byť priehľadné.' },
    { panel: 'domov', target: '#layoutEditor', title: 'Widgety', text: 'Panely Dnes, Pošta, Rozvrh, Úlohy a Pomodoro pridáš, odoberieš a poprehadzuješ priamo v tomto náhľade.' },
    { panel: 'volitelne', target: '#optionalFeatureControls', title: 'Voliteľné funkcie', text: 'Notifikačné centrum so všetkými oznamami na jednom mieste a drobnosti v hlavičke AIS.' },
    { panel: 'skratky', target: '#keybinds', title: 'Klávesové skratky', text: 'Rýchle hľadanie, prepnutie režimu či otvorenie pošty. Každú skratku si môžeš zmeniť.' },
    { panel: 'profil', target: '#nick', title: 'Profil', text: 'Prezývka a vlastná fotka v hlavičke. Ostávajú iba v tomto prehliadači.' },
    { panel: 'zaloha', target: '#exportSettings', title: 'Záloha', text: 'Nastavenia si ulož do súboru a prenes do iného prehliadača.' },
    { target: '.history-actions', title: 'Krok späť', text: 'Pomýlil si sa? Späť a Znova, alebo Ctrl + Z a Ctrl + Y.' },
    { title: 'Hotovo', text: 'To je všetko. Otvor AIS a pozri sa, ako vyzerá. Sprievodcu kedykoľvek spustíš znova v časti Pomocník.', last: true },
  ];

  let layer = null;
  let index = 0;
  let previousFocus = null;

  function markDone() { chrome.storage.local.set({ [DONE_KEY]: { done: true, at: Date.now() } }).catch(() => {}); }

  /* ---------- welcome ---------- */
  function welcome() {
    return new Promise((resolve) => {
      const screen = el('div', 'ob-hello');
      screen.setAttribute('role', 'dialog');
      screen.setAttribute('aria-modal', 'true');
      screen.setAttribute('aria-label', 'Vitaj v AIS+');
      const blobs = el('div', 'ob-blobs');
      for (let i = 1; i <= 4; i++) blobs.appendChild(el('span', 'ob-blob ob-blob-' + i));
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 340 230');
      svg.setAttribute('class', 'ob-ahoj');
      svg.setAttribute('aria-hidden', 'true');
      for (const [d, cls] of [[AHOJ, 'ob-stroke'], ['M291 72 l2 3', 'ob-stroke ob-dot']]) {
        const path = document.createElementNS(ns, 'path');
        path.setAttribute('d', d);
        path.setAttribute('pathLength', '1');
        path.setAttribute('class', cls);
        svg.appendChild(path);
      }
      const title = el('h1', 'ob-visually-hidden', 'Ahoj');
      const sub = el('p', 'ob-hello-sub', 'Vitaj v AIS+');
      const go = el('button', 'ob-hello-go', 'Pokračovať');
      go.type = 'button';
      const skip = el('button', 'ob-skip', 'Preskočiť sprievodcu');
      skip.type = 'button';
      screen.append(blobs, title, svg, sub, go, skip);
      document.body.appendChild(screen);
      document.documentElement.classList.add('ob-lock');
      screen.tabIndex = -1;
      requestAnimationFrame(() => { screen.classList.add('is-in'); screen.focus({ preventScroll: true }); });
      let finished = false;
      const leave = (tour) => {
        if (finished) return;
        finished = true;
        screen.classList.add('is-out');
        setTimeout(() => { screen.remove(); document.documentElement.classList.remove('ob-lock'); resolve(tour); }, reduced() ? 0 : 450);
      };
      go.addEventListener('click', () => leave(true));
      skip.addEventListener('click', () => leave(false));
      screen.addEventListener('keydown', (e) => { if (e.key === 'Escape') leave(false); });
      setTimeout(() => go.focus({ preventScroll: true }), reduced() ? 0 : 2600);
    });
  }

  /* ---------- tour ---------- */
  function buildLayer() {
    layer = el('div', 'ob-tour');
    const dim = el('div', 'ob-dim');
    const spot = el('div', 'ob-spot');
    const card = el('div', 'ob-card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'obTitle');
    card.setAttribute('aria-describedby', 'obText');
    const count = el('p', 'ob-count');
    const title = el('h2', 'ob-title'); title.id = 'obTitle'; title.tabIndex = -1;
    const text = el('p', 'ob-text'); text.id = 'obText';
    const finish = el('div', 'ob-finish');
    card.append(count, title, text, finish);
    const nav = el('div', 'ob-nav');
    const prev = el('button', 'ob-btn', 'Predošlý krok'); prev.type = 'button';
    const next = el('button', 'ob-btn ob-btn-primary', 'Ďalší krok'); next.type = 'button';
    nav.append(prev, next);
    const skip = el('button', 'ob-skip', 'Preskočiť sprievodcu'); skip.type = 'button';
    layer.append(dim, spot, card, nav, skip);
    prev.addEventListener('click', () => go(index - 1));
    next.addEventListener('click', () => (STEPS[index].last ? end() : go(index + 1)));
    skip.addEventListener('click', end);
    layer.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); end(); }
      else if (e.key === 'ArrowRight' && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); if (!STEPS[index].last) go(index + 1); }
      else if (e.key === 'ArrowLeft' && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); if (index > 0) go(index - 1); }
      else if (e.key === 'Tab') trapFocus(e);
    });
    addEventListener('resize', place);
    addEventListener('scroll', place, true);
    document.body.appendChild(layer);
    return layer;
  }
  function trapFocus(e) {
    const items = [...layer.querySelectorAll('button:not([disabled]), a[href]')].filter((n) => n.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function target() {
    const step = STEPS[index];
    if (!step.target) return null;
    const node = document.querySelector(step.target);
    return node && node.getClientRects().length ? node : null;
  }
  function go(i) {
    index = Math.max(0, Math.min(STEPS.length - 1, i));
    const step = STEPS[index];
    if (step.panel && location.hash !== '#' + step.panel) location.hash = step.panel;
    const card = layer.querySelector('.ob-card');
    layer.querySelector('.ob-count').textContent = (index + 1) + ' / ' + STEPS.length;
    layer.querySelector('.ob-title').textContent = step.title;
    layer.querySelector('.ob-text').textContent = step.text;
    const finish = layer.querySelector('.ob-finish');
    finish.replaceChildren();
    if (step.last) {
      const open = el('a', 'ob-btn ob-btn-primary', 'Otvoriť AIS');
      open.href = 'https://is.stuba.sk/auth/';
      open.target = '_blank';
      open.rel = 'noopener';
      open.addEventListener('click', end);
      finish.appendChild(open);
    }
    const [prev, next] = layer.querySelectorAll('.ob-nav .ob-btn');
    prev.disabled = index === 0;
    next.textContent = step.last ? 'Zavrieť' : index === 0 ? 'Začať' : 'Ďalší krok';
    layer.querySelector('.ob-skip').hidden = !!step.last;
    card.classList.remove('is-shown');
    // The panel switch scrolls and lays out first; place the card after that.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const node = target();
      if (node) node.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
      setTimeout(() => { place(); card.classList.add('is-shown'); layer.querySelector('.ob-title').focus({ preventScroll: true }); }, node && !reduced() ? 320 : 0);
    }));
  }
  function place() {
    if (!layer) return;
    const spot = layer.querySelector('.ob-spot');
    const card = layer.querySelector('.ob-card');
    const node = target();
    const narrow = innerWidth < 700;
    const dim = layer.querySelector('.ob-dim');
    layer.classList.toggle('is-centered', !node);
    if (!node) { spot.style.cssText = ''; dim.style.clipPath = ''; card.style.left = card.style.top = ''; return; }
    const r = node.getBoundingClientRect();
    const pad = 6;
    const top = Math.max(8, r.top - pad), left = Math.max(8, r.left - pad);
    const bottom = Math.min(innerHeight - 8, r.bottom + pad), right = Math.min(innerWidth - 8, r.right + pad);
    Object.assign(spot.style, { top: top + 'px', left: left + 'px', width: Math.max(0, right - left) + 'px', height: Math.max(0, bottom - top) + 'px' });
    // The dimmed layer with a rectangular hole over the element being explained.
    dim.style.clipPath = 'polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, '
      + left + 'px ' + top + 'px, ' + left + 'px ' + bottom + 'px, ' + right + 'px ' + bottom + 'px, ' + right + 'px ' + top + 'px, ' + left + 'px ' + top + 'px)';
    if (narrow) { card.style.left = card.style.top = ''; return; }
    const cw = card.offsetWidth, ch = card.offsetHeight, gap = 16, navSpace = 84;
    let x, y;
    if (right + gap + cw < innerWidth - 12) { x = right + gap; y = top; }          // beside, right
    else if (left - gap - cw > 12) { x = left - gap - cw; y = top; }               // beside, left
    else if (bottom + gap + ch < innerHeight - navSpace) { x = left; y = bottom + gap; } // below
    else { x = left; y = top - gap - ch; }                                        // above
    x = Math.max(12, Math.min(innerWidth - cw - 12, x));
    y = Math.max(12, Math.min(innerHeight - ch - navSpace, y));
    card.style.left = x + 'px';
    card.style.top = y + 'px';
  }
  function end() {
    markDone();
    if (!layer) return;
    removeEventListener('resize', place);
    removeEventListener('scroll', place, true);
    layer.classList.add('is-out');
    const node = layer;
    layer = null;
    setTimeout(() => node.remove(), reduced() ? 0 : 200);
    document.documentElement.classList.remove('ob-lock');
    if (previousFocus && previousFocus.focus) previousFocus.focus({ preventScroll: true });
  }

  async function start(options) {
    if (layer || document.querySelector('.ob-hello')) return;
    previousFocus = document.activeElement;
    const tour = options && options.skipWelcome ? true : await welcome();
    if (!tour) { markDone(); return; }
    buildLayer();
    go(0);
  }

  async function maybeStart() {
    const stored = await chrome.storage.local.get(DONE_KEY).catch(() => ({}));
    if (stored[DONE_KEY]) return;
    // A page opened to a specific section (#…) came from a link; let the user do what they came for.
    if (location.hash && location.hash !== '#prehlad') return;
    start();
  }

  self.AISOnboarding = { start, maybeStart };
  const replay = $('replayTour');
  if (replay) replay.addEventListener('click', () => start({ skipWelcome: false }));
  if (document.readyState === 'complete') setTimeout(maybeStart, 300);
  else addEventListener('load', () => setTimeout(maybeStart, 300), { once: true });
})();
