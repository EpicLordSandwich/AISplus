// AIS+ text helpers shared by the content script and tests (no DOM, no chrome.*).
(function (g) {
  'use strict';
  const AP = g.AP;

  /** Lowercase without diacritics, so "skusky" matches "Skúšky". */
  function fold(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }

  /** Palette ranking: substring match (earlier is better) beats a subsequence match. */
  function fuzzyScore(query, text) {
    const q = fold(query).trim();
    const s = fold(text);
    if (!q) return 1;
    const idx = s.indexOf(q);
    if (idx >= 0) return 100 - Math.min(idx, 50) + (idx === 0 ? 20 : 0);
    let i = 0;
    for (const ch of s) if (ch === q[i]) i++;
    return i === q.length ? 10 : 0;
  }

  /**
   * Removes personal values from diagnostic output: photo URLs, numeric IDs and
   * names in query strings, e-mail addresses.
   */
  function redact(s) {
    return String(s || '')
      .replace(/(?:https?:\/\/[^"'\s]*)?\/[^"'\s]*foto\.pl[^"'\s]*/gi, '<photo>')
      .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '<email>')
      .replace(/([?;&](?:id|osobne_cislo|oid|uid|kod|token|login|meno|user|name|email|studium|rozvrh_student)=)([^&;"'\s]*)/gi,
        (m, k, v) => k + (/^\d+$/.test(v) ? '<n>' : '<text>'))
      .replace(/([?;&][^&;"'\s=]*=)(\d{5,})(?=&|;|"|'|\s|$)/g, (m, k) => k + '<n>');
  }

  const NAMED = { red: '#ff0000', green: '#008000', blue: '#0000ff', yellow: '#ffff00', orange: '#ffa500', purple: '#800080', maroon: '#800000', navy: '#000080', teal: '#008080', olive: '#808000', lime: '#00ff00', aqua: '#00ffff', fuchsia: '#ff00ff', gold: '#ffd700' };
  function parseColor(str) {
    let s = String(str || '').trim().toLowerCase();
    if (!s || s === 'transparent' || s === 'inherit') return null;
    if (NAMED[s]) s = NAMED[s];
    let m = /^#([0-9a-f]{3})$/.exec(s);
    if (m) return m[1].split('').map((c) => parseInt(c + c, 16) / 255).concat(1);
    m = /^#([0-9a-f]{6})/.exec(s);
    if (m) { const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => x / 255).concat(1); }
    m = /^rgba?\(([^)]+)\)/.exec(s);
    if (m) {
      const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
      if (p.length >= 3 && p.slice(0, 3).every(Number.isFinite)) {
        return p.slice(0, 3).map((x) => Math.min(255, Math.max(0, x)) / 255).concat(p.length >= 4 && Number.isFinite(p[3]) ? p[3] : 1);
      }
    }
    return null;
  }
  /** True for clearly colored values (status colors), false for grays. */
  function isSaturated(str) {
    const c = parseColor(str);
    if (!c || c[3] === 0) return false;
    const [r, gr, b] = c;
    const mx = Math.max(r, gr, b), mn = Math.min(r, gr, b);
    if (mx === mn) return false;
    const l = (mx + mn) / 2;
    const sat = l > 0.5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn);
    return sat > 0.3 && l > 0.12 && l < 0.88;
  }

  function idParam(src) {
    const m = /(?:^|[?;&])id=(\d+)/.exec(String(src || ''));
    return m ? m[1] : '';
  }
  function isGamePage(path) {
    return /^\/auth\/herna\/(?:housenka|soliter|kamenozrout)\.pl(?:[?;]|$)/i.test(String(path || ''));
  }
  function isAuthPage(path) { return /^\/auth(?:\/|$)/i.test(String(path || '')); }
  function isAuthLandingPage(path) { return /^\/auth\/?$/i.test(String(path || '')); }
  function isLoginPage(path) { return /^\/system\/login\.pl/i.test(String(path || '')); }

  // The schools that run the same university information system (UIS). AIS+ only trusts links and
  // requests to these, and tools/sync-hosts.mjs copies the addresses into the manifest, so this
  // list is the one place a school is added. A school needs nothing of its own here: every
  // installation serves the same pages, so its address is the whole of the work.
  // `name` is the school's own name, written the way the school writes it, for the places that
  // print it in full (the old UIS header the Nostalgia theme rebuilds).
  // `logo` je priečinok, z ktorého UIS podáva znak školy: /img/loga/<logo>/main.png. Nie je to
  // doména, ale skratka školy, a tie dve sa nie vždy zhodujú: is.uniag.sk má `spu`,
  // is.mendelu.cz má `mzlu` a is.paneurouni.com dokonca `baspu`. Každý kód je overený otvorením
  // súboru, hádaný nie je ani jeden. Prázdna hodnota znamená, že škola znak v UIS vôbec nemá
  // (TUZVO ho nemá ani v okne „o systéme“), takže sa oň ani nepokúšame a v hlavičke ostane sám
  // názov školy — žiadny zbytočný request, ktorý by aj tak spadol.
  const AIS_SCHOOLS = [
    { host: 'is.stuba.sk', label: 'STU', name: ['Slovenská technická', 'univerzita v Bratislave'], logo: 'stuba' },
    { host: 'is.uniag.sk', label: 'SPU', name: ['Slovenská poľnohospodárska', 'univerzita v Nitre'], logo: 'spu' },
    { host: 'is.tuzvo.sk', label: 'TUZVO', name: ['Technická univerzita', 'vo Zvolene'], logo: '' },
    { host: 'is.euba.sk', label: 'EUBA', name: ['Ekonomická univerzita', 'v Bratislave'], logo: 'euba' },
    { host: 'is.paneurouni.com', label: 'PEVŠ', name: ['Paneurópska', 'vysoká škola'], logo: 'baspu' },
    { host: 'is.mendelu.cz', label: 'MENDELU', name: ['Mendelova univerzita', 'v Brně'], logo: 'mzlu' },
    { host: 'is.czu.cz', label: 'ČZU', name: ['Česká zemědělská', 'univerzita v Praze'], logo: 'czu' },
    { host: 'insis.vse.cz', label: 'VŠE', name: ['Vysoká škola', 'ekonomická v Praze'], logo: 'vse' },
    { host: 'is.vskk.cz', label: 'VŠKK', name: ['Vysoká škola', 'kreativní komunikace'], logo: 'vskk' },
  ];
  const AIS_HOSTS = AIS_SCHOOLS.map((school) => school.host);
  const isAisHost = (host) => AIS_HOSTS.includes(String(host || '').toLowerCase());
  const aisSchool = (host) => AIS_SCHOOLS.find((school) => school.host === String(host || '').toLowerCase()) || null;
  /** The school's short name for a host, for places that name the site to the user. */
  const aisLabel = (host) => { const s = aisSchool(host); return s ? s.label : String(host || ''); };
  /** The school's full name, as lines to print. Falls back to the address of an unknown site. */
  const aisName = (host) => { const s = aisSchool(host); return s ? s.name.slice() : [String(host || '')]; };
  /**
   * Address of the school's own mark on a host, as UIS serves it. UIS keeps the mark out of the
   * ordinary page: the only place it appears is the "o systéme" box, which is built on demand, so
   * there is usually no element to read it from and the address has to be put together.
   */
  const aisMark = (host) => { const s = aisSchool(host); return s && s.logo ? 'https://' + s.host + '/img/loga/' + s.logo + '/main.png' : ''; };
  // Origin the page itself runs on when that is one of the sites above, STU otherwise (tests, options page).
  const aisOrigin = () => (typeof location !== 'undefined' && location && isAisHost(location.hostname)) ? location.origin : 'https://' + AIS_HOSTS[0];

  // The public pages of is.stuba.sk (the root, the login) have no signed-in area behind them, so the
  // AIS+ quick links (mail, documents) would only lead to a login. Anywhere else the links stay.
  function isPublicAisPage(host, path) {
    return isAisHost(host) && !/^\/auth\//i.test(String(path || ''));
  }

  AP.text = { AIS_SCHOOLS, AIS_HOSTS, isAisHost, aisSchool, aisLabel, aisName, aisMark, aisOrigin, isPublicAisPage, fold, fuzzyScore, redact, parseColor, isSaturated, idParam, isGamePage, isLoginPage, isAuthPage, isAuthLandingPage };
})(self);
