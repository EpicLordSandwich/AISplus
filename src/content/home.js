// AIS+ content script, part 5: the panel area above the cards on the AIS home page.
(function () {
  'use strict';
  const AP = self.AP;
  const el = AP.el;
  const ORDER = ['ap-today', 'ap-mail', 'ap-todo', 'ap-pomodoro', 'ap-schedule'];

  /** Section for a panel inside #ap-home (created in a fixed order), or null outside the home page. */
  function slot(id) {
    const anchor = document.getElementById('menitko');
    if (!anchor || !anchor.parentNode) return null;
    let home = document.getElementById('ap-home');
    if (!home) {
      home = el('div', 'ap-ui');
      home.id = 'ap-home';
      anchor.parentNode.insertBefore(home, anchor);
    }
    let section = document.getElementById(id);
    if (!section) {
      section = el('section', 'ap-panel');
      section.id = id;
      const next = ORDER.slice(ORDER.indexOf(id) + 1).map((x) => document.getElementById(x)).find(Boolean);
      home.insertBefore(section, next || null);
    }
    const panelKey = id.replace(/^ap-/, '');
    const ui = AP.page && AP.page.S && AP.page.S.ui ? AP.page.S.ui : {};
    const order = Array.isArray(ui.order) ? ui.order : [];
    const slotIndex = order.indexOf(panelKey);
    // Slot positions are stable even when a panel is hidden: the blank tile in the editor
    // remains blank on AIS too, so the preview never silently rearranges the user's choices.
    document.documentElement.style.setProperty('--ap-side-rows', String(Math.max(1, order.length - 1)));
    home.dataset.apCount = String(order.length);
    if (slotIndex >= 0) {
      section.dataset.apSlot = String(slotIndex);
      section.style.setProperty('--ap-panel-order', String(slotIndex));
      section.style.setProperty('--ap-side-row', String(slotIndex < 2 ? slotIndex + 1 : slotIndex));
    } else {
      delete section.dataset.apSlot;
      section.style.removeProperty('--ap-panel-order');
      section.style.removeProperty('--ap-side-row');
    }
    return section;
  }
  function remove(id) {
    const section = document.getElementById(id);
    if (section) section.remove();
    const home = document.getElementById('ap-home');
    if (home && !home.children.length) home.remove();
  }

  /** Standard panel header: optional collapse toggle, title link, badge, status and refresh. */
  function header(opts) {
    const head = el('header', 'ap-panel-head');
    if (opts.onToggle) {
      const b = AP.ui.iconButton(opts.collapsed ? 'chevronRight' : 'chevronDown', opts.collapsed ? AP.t('expand') : AP.t('collapse'));
      b.setAttribute('aria-expanded', opts.collapsed ? 'false' : 'true');
      b.addEventListener('click', opts.onToggle);
      head.appendChild(b);
    }
    const h = el('h2', 'ap-panel-title');
    if (opts.href) { const a = el('a', '', opts.title); a.href = opts.href; h.appendChild(a); } else h.textContent = opts.title;
    head.appendChild(h);
    if (opts.badge) head.appendChild(el('span', 'ap-badge', String(opts.badge)));
    if (opts.extra) head.appendChild(opts.extra);
    head.appendChild(el('span', 'ap-panel-status', opts.status || ''));
    if (opts.onRefresh) {
      const r = AP.ui.iconButton('refresh', AP.t('refresh'));
      r.addEventListener('click', opts.onRefresh);
      head.appendChild(r);
    }
    if (opts.actions) for (const a of opts.actions) head.appendChild(a);
    return head;
  }

  /** Decodes a fetched AIS page using the charset from the header or the meta tag. */
  async function readHtml(res) {
    const buf = await res.arrayBuffer();
    let charset = ((res.headers.get('content-type') || '').match(/charset=([^;\s]+)/i) || [])[1];
    if (!charset) charset = (new TextDecoder('latin1').decode(buf.slice(0, 2048)).match(/charset=["']?([\w-]+)/i) || [])[1];
    try { return new TextDecoder(charset || 'utf-8').decode(buf); } catch (_) { return new TextDecoder('utf-8').decode(buf); }
  }
  async function fetchPage(url, ms) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms || 10000);
    try {
      const res = await fetch(url, { credentials: 'include', cache: 'no-store', signal: ctrl.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return { html: await readHtml(res), url: res.url || url };
    } finally { clearTimeout(timer); }
  }
  const looksLikeLogin = (html) => /name=["']credential_1["']|\/system\/login\.pl/i.test(html) && !/id=["']menu-popup["']/i.test(html);

  /* ---------- collapsing ----------
     Every panel folds away the same way, so the state lives here rather than in each one: a
     local flag per panel id, because which panels you keep folded is about this browser and has
     no business in the synced settings. Mail had this first, under its own key, which is read
     once and retired so an already folded mailbox does not spring open on upgrade. */
  const PREFIX = 'ui:collapsed:';
  const MAIL_LEGACY = 'ui:mailCollapsed';
  const folded = Object.create(null);

  // Panels start independently and in no fixed order, so the read is shared: whichever gets
  // there first does it and the rest await the same promise.
  let loading = null;
  const loadCollapsed = () => loading || (loading = readCollapsed());

  async function readCollapsed() {
    const keys = ORDER.map((id) => PREFIX + id).concat(MAIL_LEGACY);
    const r = await chrome.storage.local.get(keys).catch(() => ({}));
    for (const id of ORDER) folded[id] = r[PREFIX + id] === true;
    if (r[MAIL_LEGACY] === true && folded['ap-mail'] !== true) {
      folded['ap-mail'] = true;
      chrome.storage.local.set({ [PREFIX + 'ap-mail']: true }).catch(() => {});
    }
    if (MAIL_LEGACY in r) chrome.storage.local.remove(MAIL_LEGACY).catch(() => {});
  }

  /** Header options that give a panel its fold toggle. Spread into the header() call. */
  function collapsible(id, rerender) {
    return {
      collapsed: folded[id] === true,
      onToggle: () => {
        folded[id] = !folded[id];
        chrome.storage.local.set({ [PREFIX + id]: folded[id] }).catch((e) => AP.debug('collapse', e));
        rerender();
      },
    };
  }
  const isCollapsed = (id) => folded[id] === true;

  AP.home = { slot, remove, header, fetchPage, looksLikeLogin, loadCollapsed, collapsible, isCollapsed };
})();
