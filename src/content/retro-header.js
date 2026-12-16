// AIS+ content script: the old UIS header for retro themes (Nostalgia).
//
// The theme is skinless and "retro", so AIS keeps its own look and AIS+ adds no panels.
// The only thing we put on the page is this header, a rebuild of the pre-2019 UIS one:
// burgundy bar, STU banner, name day and clock, language flags, faculty links and counts.
// Everything it shows is read from the AIS header and user menu that the theme hides.
(function () {
  'use strict';
  const AP = self.AP;
  const el = AP.el;
  const ID = 'ap-retro-header';

  /* ---------- what the old header showed ---------- */

  function pad(n) { return String(n).padStart(2, '0'); }
  function stamp(now) {
    return pad(now.getDate()) + '. ' + pad(now.getMonth() + 1) + '. ' + now.getFullYear()
      + '  ' + pad(now.getHours()) + ':' + pad(now.getMinutes());
  }

  /** Slovak count: 0/5+ "správ", 1 "správa", 2-4 "správy". */
  function plural(n, one, few, many) {
    return n === 1 ? one : n >= 2 && n <= 4 ? few : many;
  }

  function infoDivs() {
    const info = document.querySelector('#header .info');
    if (!info) return [];
    return [...info.children].filter((d) => d.tagName === 'DIV' && !d.classList.contains('dvdr'));
  }

  /** Name day without the AIS "Meniny:" label, which the old header printed as its own icon.
      It is a calendar fact, the same for everyone, so demo mode keeps the real one. */
  function nameDay() {
    const divs = infoDivs();
    return divs.length >= 3 ? divs[0].textContent.replace(/^[^:]*:\s*/, '').trim() : '';
  }

  function userName(page) {
    if (page.profile.nick) return page.profile.nick;
    if (page.demo) return AP.demo.profile.name;
    const divs = infoDivs();
    return divs.length ? divs[divs.length - 1].textContent.trim() : '';
  }

  function badge(sysid) {
    const b = document.querySelector('#menu-popup a.item .uf-icon[data-sysid="' + sysid + '"] ~ .badge');
    const n = b ? b.textContent.trim() : '';
    return /^\d+$/.test(n) ? Number(n) : 0;
  }
  function counts(page) {
    if (page.demo) {
      return { mail: AP.demo.mails(Date.now()).filter((m) => m.unread).length, docs: 0, todo: 0 };
    }
    return { mail: badge('usermenu-email'), docs: badge('usermenu-ds'), todo: badge('usermenu-todo') };
  }

  /** The current page in another language, the way the old header's flags linked. */
  function langUrl(lang) {
    const u = new URL(location.href);
    const q = u.search.replace(/([?;&])lang=\w+/g, '$1').replace(/[?;&]+$/, '');
    u.search = q ? q + ';lang=' + lang : '?lang=' + lang;
    return u.pathname + u.search;
  }

  /** AIS offers the languages you are not reading, so a hardcoded pair strands you in English.
   *  Its own switcher is mirrored when present, and the page language decides the rest. */
  function languages() {
    const own = [...document.querySelectorAll('#menu-popup .lang-switcher a')]
      .map((a) => ({ code: (a.getAttribute('title') || '').trim().toLowerCase(), href: a.getAttribute('href') || '' }))
      .filter((x) => /^(sk|cz|en)$/.test(x.code));
    if (own.length) return own;
    const now = (document.documentElement.getAttribute('lang') || 'sk').slice(0, 2).toLowerCase();
    const code = now === 'cs' ? 'cz' : now;
    return ['sk', 'cz', 'en'].filter((x) => x !== code).map((x) => ({ code: x, href: langUrl(x) }));
  }

  const FACULTIES = [
    ['SvF', 'https://www.svf.stuba.sk/'], ['SjF', 'https://www.sjf.stuba.sk/'],
    ['FEI', 'https://www.fei.stuba.sk/'], ['FCHPT', 'https://www.fchpt.stuba.sk/'],
    ['FAD', 'https://www.fad.stuba.sk/'], ['MTF', 'https://www.mtf.stuba.sk/'],
    ['FIIT', 'https://www.fiit.stuba.sk/'],
  ];

  /* ---------- building it ---------- */

  function link(href, text, cls, title) {
    const a = el('a', cls || '', text);
    a.href = href;
    if (title) a.title = title;
    return a;
  }

  // The stylesheet is a content script, so its relative url() would resolve against is.stuba.sk.
  // The images therefore come in as custom properties, built from the extension's own origin.
  const IMAGES = ['clock', 'nameday', 'flag-sk', 'flag-en', 'flag-cz', 'logout', 'sep'];

  // The university mark is the school's own file, taken from the page we are already running on:
  // every school running UIS serves its own mark, and the theme hides the header it sits in. The
  // extension ships no school's logo, so none is distributed with it, and the right mark shows up
  // on every school by itself. The name beside it comes from the school list in core/text.js.
  // The faculty links stay STU's: they are STU's faculties, so elsewhere that row is left out.
  const isStu = () => location.hostname === 'is.stuba.sk';
  const STU_MARK_URL = 'https://is.stuba.sk/img/loga/stuba/main.png';
  const UNI_LINES = () => AP.text.aisName(location.hostname);

  /** The school's own mark as AIS serves it on this page, whatever element it sits in. */
  function markUrl() {
    const slot = document.getElementById('uis-logo');
    const img = slot && (slot.tagName === 'IMG' ? slot : slot.querySelector('img'));
    const src = img && (img.currentSrc || img.src || img.getAttribute('src'));
    if (src) return src;
    const style = slot && getComputedStyle(slot).backgroundImage;
    const fromCss = style && style !== 'none' && style.match(/url\(["']?([^"')]+)["']?\)/);
    if (fromCss) return fromCss[1];
    // Only STU has a known address to fall back on; elsewhere the banner goes without a mark.
    return isStu() ? STU_MARK_URL : '';
  }

  function build() {
    const box = el('div', 'ap-ui');
    box.id = ID;
    for (const name of IMAGES) {
      box.style.setProperty('--ap-n-' + name, 'url("' + chrome.runtime.getURL('icons/retro/' + name + '.png') + '")');
    }

    const ie1 = el('div', 'ap-n-banner');
    const mark = el('img', 'ap-n-mark');
    mark.alt = '';
    const src = markUrl();
    if (src) mark.src = src;
    // If AIS ever moves the file, drop the slot rather than leave a gap where a logo should be.
    mark.addEventListener('error', () => mark.remove());
    if (!src) mark.remove();
    const uniName = el('div', 'ap-n-uniname');
    for (const line of UNI_LINES()) uniName.append(el('span', '', line));
    ie1.append(mark, uniName);
    const day = el('div', 'ap-n-day');
    day.append(el('span', 'ap-n-clock'), el('span', 'ap-n-date'), el('span', 'ap-n-nameday-icon'), el('span', 'ap-n-nameday'));
    const flags = el('div', 'ap-n-flags');
    ie1.append(day, flags);

    const uni = el('div', 'ap-n-uni', 'Akademický informačný systém');

    const menu = el('div', 'ap-n-menu');
    const fac = el('div', 'ap-n-faculties');
    (isStu() ? FACULTIES : []).forEach(([name, href], i) => {
      if (i) fac.append(document.createTextNode(' | '));
      const a = link(href, name);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      fac.append(a);
    });
    const icons = el('div', 'ap-n-icons');
    icons.append(link('/auth/system/logout.pl?lang=sk', '', 'ap-n-logout', 'Odhlásenie'));
    const ema = el('div', 'ap-n-counts');
    const log = el('div', 'ap-n-log');
    menu.append(fac, icons, ema, log);

    box.append(ie1, uni, menu);
    return box;
  }

  /** Fills in everything that can change while the page is open. */
  function fill(box, page) {
    const now = new Date();
    box.querySelector('.ap-n-date').textContent = stamp(now);
    const nd = nameDay();
    box.querySelector('.ap-n-nameday').textContent = nd;
    box.querySelector('.ap-n-nameday-icon').hidden = !nd;

    const TITLES = { sk: 'Slovenská verzia', cz: 'Česká verze', en: 'English version' };
    const langs = languages();
    const flags = box.querySelector('.ap-n-flags');
    if (flags.dataset.langs !== JSON.stringify(langs)) {
      flags.dataset.langs = JSON.stringify(langs);
      flags.replaceChildren(...langs.map((l) => link(l.href, '', 'ap-n-flag ap-n-' + l.code, TITLES[l.code])));
    }

    const c = counts(page);
    const ema = box.querySelector('.ap-n-counts');
    const parts = [
      [c.mail, '/auth/posta/?lang=sk', plural(c.mail, 'správa', 'správy', 'správ')],
      [c.docs, '/auth/dok_server/nove_dok.pl?lang=sk', plural(c.docs, 'dokument', 'dokumenty', 'dokumentov')],
      [c.todo, '/auth/todo/?lang=sk', plural(c.todo, 'úloha', 'úlohy', 'úloh')],
    ];
    const signature = JSON.stringify(parts);
    if (ema.dataset.signature !== signature) {
      ema.dataset.signature = signature;
      ema.replaceChildren();
      for (const [n, href, word] of parts) {
        ema.append(link(href, String(n), 'ap-n-num'), link(href, word, 'ap-n-word'), el('span', 'ap-n-sep'));
      }
    }

    box.querySelector('.ap-n-menu').style.display = page.signedIn ? '' : 'none';
    const name = userName(page);
    box.querySelector('.ap-n-log').textContent = name ? 'Prihlásený: ' + name : '';
  }

  /* ---------- feature ---------- */

  let timer = null;

  /** Right above the breadcrumb, so no wrapper's padding can open a gap between the two. */
  function seat() {
    return document.querySelector('nav[aria-label="breadcrumb"]')
      || document.getElementById('header')
      || (document.querySelector('.wholepage') || document.body).firstElementChild;
  }

  function render(page) {
    if (!document.body) return;
    const before = seat();
    let box = document.getElementById(ID);
    if (!box) box = build();
    if (before ? box.nextElementSibling !== before || box.parentNode !== before.parentNode : !box.parentNode) {
      if (before) before.parentNode.insertBefore(box, before);
      else document.body.insertBefore(box, document.body.firstChild);
    }
    fill(box, page);
  }
  function remove() {
    const box = document.getElementById(ID);
    if (box) box.remove();
  }

  AP.features.register({
    id: 'retroHeader',
    top: true,
    design: true,
    enabled: (page) => page.bare,
    start(page) {
      render(page);
      // The old header printed a live clock; a minute is close enough and costs nothing.
      timer = setInterval(() => { if (!document.hidden) render(AP.page); }, 30000);
    },
    update(page) { render(page); },
    stop() {
      if (timer) { clearInterval(timer); timer = null; }
      remove();
    },
  });
})();
