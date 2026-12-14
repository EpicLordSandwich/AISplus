// AIS+ content script, part 6: mail panel on the home page.
// Reads the inbox list with the user's session (same origin) and never sends anything.
(function () {
  'use strict';
  const AP = self.AP;
  const el = AP.el;
  const home = AP.home;

  const LIST_URL = '/auth/posta/slozka.pl';
  const MAX = 10;
  const REFRESH_MS = 3 * 60 * 1000;
  const CACHE_KEY = 'cache:mail';
  const UNREAD_RE = /(?:unread|nepre[cč]ítan\S*|nepře[cč]ten\S*)[^:\d]{0,20}:\s*(\d+)/i;

  let state = { items: [], unread: 0, time: 0, status: '', error: '' };
  let timer = 0;
  let busy = false;

  function parse(html, baseUrl) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const items = [];
    const rows = new Set();
    for (const a of doc.querySelectorAll('a[href*="email.pl"]')) {
      const row = a.closest('tr');
      const cell = a.closest('td');
      if (!row || !cell || rows.has(row)) continue;
      rows.add(row);
      const cells = [...row.cells];
      const i = cells.indexOf(cell);
      const clean = (s) => String(s || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
      items.push({
        href: new URL(a.getAttribute('href'), baseUrl).href,
        subject: clean(a.getAttribute('title') || a.textContent),
        sender: i > 0 ? clean(cells[i - 1].textContent) : '',
        date: cells[i + 1] ? clean(cells[i + 1].textContent) : '',
        unread: !!row.querySelector('b, strong') || /\b(unread|new)\b/i.test(row.className),
      });
      if (items.length >= MAX) break;
    }
    const summary = UNREAD_RE.exec((doc.body ? doc.body.textContent : '').replace(/ /g, ' '));
    const unread = Math.max(summary ? parseInt(summary[1], 10) : 0, items.filter((m) => m.unread).length);
    // A list page without message links is an empty folder, not an error.
    const isList = !!doc.querySelector('form[action*="slozka.pl"], a[href*="slozka.pl"], #menu-popup');
    return { items, unread, isList };
  }

  const safeHref = (href) => { try { const u = new URL(href, location.origin); return u.origin === location.origin ? u.href : ''; } catch (_) { return ''; } };

  function render() {
    const panel = home.slot('ap-mail');
    if (!panel) return;
    const collapsed = home.isCollapsed('ap-mail');
    panel.toggleAttribute('data-collapsed', collapsed);
    const head = home.header(Object.assign({
      title: AP.t('mail'), href: LIST_URL + '?lang=' + AP.lang(), badge: state.unread || '',
      status: state.status,
      onRefresh: () => refresh(),
    }, home.collapsible('ap-mail', render)));
    const body = el('div', 'ap-panel-body');
    body.hidden = collapsed;
    if (state.error) body.appendChild(el('p', 'ap-panel-msg ap-error', state.error));
    else if (!state.items.length) body.appendChild(el('p', 'ap-panel-msg', state.time ? AP.t('noMail') : AP.t('loading')));
    else {
      const ul = el('ul', 'ap-mail-list');
      for (const m of state.items) {
        const li = el('li', m.unread ? 'unread' : '');
        const a = el('a', 'ap-mail-subject', m.subject);
        const href = safeHref(m.href);
        if (href) a.href = href;
        li.append(el('span', 'ap-mail-sender', m.sender), a, el('span', 'ap-mail-date', m.date));
        ul.appendChild(li);
      }
      body.appendChild(ul);
    }
    panel.replaceChildren(head, body);
  }

  async function refresh(options) {
    const silent = !!(options && options.silent);
    const draw = () => { if (!silent || document.getElementById('ap-mail')) render(); };
    const page = AP.page;
    if (busy) return;
    if (page.demo) {
      const items = AP.demo.mails(Date.now());
      state = { items, unread: items.filter((m) => m.unread).length, time: Date.now(), status: 'demo', error: '' };
      draw();
      window.dispatchEvent(new CustomEvent('ap:data', { detail: { source: 'mail' } }));
      return;
    }
    busy = true;
    state = Object.assign({}, state, { status: AP.t('updating'), error: '' });
    draw();
    try {
      const { html, url } = await home.fetchPage(LIST_URL + '?lang=' + AP.lang());
      if (home.looksLikeLogin(html)) throw new Error('login');
      const parsed = parse(html, url);
      if (!parsed.items.length && !parsed.isList) throw new Error('unexpected page');
      state = { items: parsed.items, unread: parsed.unread, time: Date.now(), status: AP.t('updatedAt') + AP.ui.time(Date.now()), error: '' };
      chrome.storage.local.set({ [CACHE_KEY]: state }).catch((e) => AP.debug('mail cache', e));
      window.dispatchEvent(new CustomEvent('ap:data', { detail: { source: 'mail' } }));
    } catch (e) {
      AP.debug('mail', e);
      state = Object.assign({}, state, { status: '', error: AP.t('mailError') });
    } finally {
      busy = false;
      draw();
      window.dispatchEvent(new CustomEvent('ap:data', { detail: { source: 'mail' } }));
    }
  }

  async function loadCache() {
    if (!AP.page.demo) {
      const r = await chrome.storage.local.get(CACHE_KEY).catch(() => ({}));
      const cached = r[CACHE_KEY];
      if (cached && Array.isArray(cached.items)) {
        state = Object.assign({}, cached, { status: AP.t('fromCache'), error: '' });
      }
    }
    return snapshot();
  }
  function snapshot() {
    return { items: state.items.slice(), unread: state.unread, time: state.time, error: state.error };
  }

  AP.mailPanel = { refresh, loadCache, items: () => state.items.slice(), snapshot };

  AP.features.register({
    id: 'mail',
    top: true,
    chrome: true,
    enabled: (page) => (page.S.ui.mail || page.demo) && !!document.getElementById('menitko'),
    async start(page) {
      state = { items: [], unread: 0, time: 0, status: '', error: '' };
      await home.loadCollapsed();
      await loadCache();
      render();
      if (page.demo || Date.now() - state.time > REFRESH_MS) refresh();
      timer = setInterval(() => { if (!document.hidden) refresh(); }, REFRESH_MS);
    },
    update() { if (!document.getElementById('ap-mail')) render(); },
    stop() { clearInterval(timer); home.remove('ap-mail'); },
  });
})();
