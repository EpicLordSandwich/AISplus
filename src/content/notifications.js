// AIS+ notification centre: configurable contextual blocks inside an accessible side drawer.
(function () {
  'use strict';
  const AP = self.AP;
  const el = AP.el;
  const DISMISSED_KEY = 'notice:dismissed';
  const BLOCKS = ['alerts', 'schedule', 'tasks', 'mail'];
  const BLOCK_LABELS = { alerts: 'Upozornenia', schedule: 'Rozvrh', tasks: 'Úlohy', mail: 'Pošta' };
  let dismissed = [];
  let notices = [];
  let sourceStatus = '';
  let blockData = { mail: null, schedule: null, tasks: [] };
  let timer = 0;
  let overlay = null;
  let drawer = null;
  let trigger = null;
  let returnFocus = null;
  let previousBodyOverflow = '';
  let bodyLocked = false;
  let drawerState = 'closed';
  let transitionToken = 0;
  let closeTimer = 0;
  let started = false;
  let generation = 0;
  let collectGeneration = 0;
  let listenersAttached = false;

  const dueLabel = (value) => {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString(AP.lang() === 'en' ? 'en-GB' : 'sk-SK', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  const safeHref = (href) => {
    if (!href) return '';
    try { const u = new URL(href, location.origin); return u.origin === location.origin ? u.href : ''; }
    catch (_) { return ''; }
  };
  function blockOrder() {
    const raw = AP.page && AP.page.S && AP.page.S.ui ? AP.page.S.ui.notificationBlocks : null;
    if (!Array.isArray(raw)) return ['alerts', 'schedule', 'tasks'];
    return raw.filter((id, i, all) => BLOCKS.includes(id) && all.indexOf(id) === i);
  }
  /* ---------- AIS's own notices ----------
     The dashboard shows university notices in .zasadky-container (critical, warning, info and
     possibly other zasadky-* kinds). They are read there and kept per host, so the centre can
     list them on every page, also when they are hidden on the dashboard itself. */
  const AIS_NOTICE_KEY = 'notice:ais:' + location.hostname;
  const AIS_NOTICE_TYPES = { 'zasadky-crit': 'critical', 'zasadky-warning': 'warning', 'zasadky-info': 'info' };
  const AIS_NOTICE_TITLES = { critical: 'Kritický oznam AIS', warning: 'Upozornenie AIS', info: 'Oznam AIS' };
  const AIS_NOTICE_ORDER = { critical: 0, warning: 1, info: 2 };
  let lastAisNotices = null;
  function textHash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  function noticeType(node) {
    for (const cls of node.classList) if (AIS_NOTICE_TYPES[cls]) return AIS_NOTICE_TYPES[cls];
    return 'info';
  }
  function readAisNotices() {
    const containers = document.querySelectorAll('.zasadky-container');
    // No notice box on a page other than the dashboard says nothing; on the dashboard it means none.
    if (!containers.length) return document.getElementById('menitko') ? [] : null;
    const items = [];
    for (const container of containers) {
      const outermost = (list) => list.filter((node) => !list.some((other) => other !== node && other.contains(node)));
      // Known kinds first; an unknown zasadky-* kind is taken from the container's own children.
      let nodes = outermost([...container.querySelectorAll(Object.keys(AIS_NOTICE_TYPES).map((c) => '.' + c).join(','))]);
      if (!nodes.length) nodes = [...container.children].filter((node) => [...node.classList].some((c) => c.startsWith('zasadky-')));
      for (const node of nodes.length ? nodes : [container]) {
        const text = String(node.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 400);
        if (!text) continue;
        const type = noticeType(node);
        const link = node.querySelector('a[href]');
        items.push({ id: 'ais:' + type + ':' + textHash(text), type, text, href: link ? safeHref(link.getAttribute('href')) : '' });
      }
    }
    return items.filter((item, i, all) => all.findIndex((other) => other.id === item.id) === i).slice(0, 20);
  }
  function captureAisNotices() {
    if (!AP.page.isTop || !AP.page.signedIn) return;
    const items = readAisNotices();
    if (!items) return;
    const json = JSON.stringify(items);
    if (json === lastAisNotices) return;
    lastAisNotices = json;
    chrome.storage.local.set({ [AIS_NOTICE_KEY]: { at: Date.now(), items } }).catch((e) => AP.debug('ais notices', e));
  }

  async function loadDismissed() {
    const r = await chrome.storage.local.get(DISMISSED_KEY).catch(() => ({}));
    dismissed = Array.isArray(r[DISMISSED_KEY]) ? r[DISMISSED_KEY].filter((x) => typeof x === 'string').slice(-200) : [];
  }

  async function collect() {
    if (!started) return;
    const run = ++collectGeneration;
    const now = Date.now();
    const enabledBlocks = blockOrder();
    const mail = AP.mailPanel && AP.mailPanel.snapshot ? AP.mailPanel.snapshot() : null;
    const schedule = AP.schedulePanel && AP.schedulePanel.snapshot ? AP.schedulePanel.snapshot() : null;
    const taskKey = AP.page.demo ? 'todo:demo' : 'todo';
    const taskStore = await chrome.storage.local.get(taskKey).catch(() => ({}));
    if (!started || run !== collectGeneration) return;
    const rawTasks = Array.isArray(taskStore[taskKey]) ? taskStore[taskKey]
      : (AP.page.demo && AP.demo && AP.demo.todos ? AP.demo.todos(now) : []);
    const tasks = rawTasks.map((task) => AP.normalizeTask ? AP.normalizeTask(task) : task)
      .filter(Boolean);
    blockData = { mail, schedule, tasks };

    const list = [];
    const unavailable = [];
    if ((!mail || !mail.time || mail.error) && (enabledBlocks.includes('mail') || enabledBlocks.includes('alerts'))) unavailable.push('pošta');
    if ((!schedule || !schedule.time || schedule.error) && (enabledBlocks.includes('schedule') || enabledBlocks.includes('alerts'))) unavailable.push('rozvrh');

    if (mail && mail.time && Array.isArray(mail.items)) {
      const unread = mail.items.filter((item) => item && item.unread);
      for (const item of unread) {
        list.push({ id: 'mail:' + String(item.href || item.subject), kind: 'mail', title: 'Neprečítaná správa', detail: [item.sender, item.subject].filter(Boolean).join(' · '), href: safeHref(item.href) });
      }
      if (!unread.length && mail.unread > 0) list.push({ id: 'mail:unread-count:' + mail.unread, kind: 'mail', title: mail.unread + ' neprečítaných správ', detail: 'Otvor poštu a skontroluj doručené správy.', href: '/auth/posta/slozka.pl?lang=' + encodeURIComponent(AP.lang()) });
    }

    for (const task of tasks) {
      if (task.done || !task.due) continue;
      const due = new Date(task.due).getTime();
      if (!Number.isFinite(due) || due > now + 24 * 60 * 60 * 1000) continue;
      list.push({
        id: 'task:' + String(task.id) + ':' + String(task.due), kind: 'task',
        title: due < now ? 'Úloha po termíne' : 'Blížiaci sa termín',
        detail: String(task.title || 'Úloha') + ' · ' + dueLabel(task.due), href: '',
      });
    }

    const model = schedule && schedule.model;
    if (model && AP.schedule) {
      const date = new Date();
      const selected = String(AP.page.S.ui.scheduleGroups || '').split(',').map((x) => x.trim()).filter(Boolean);
      const nowMin = date.getHours() * 60 + date.getMinutes();
      const minute = (v) => /^\d{2}:\d{2}$/.test(String(v || '')) ? Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5)) : -1;
      const upcoming = (model.events || []).filter((ev) => AP.schedule.isEventActive(ev, model.notes, date, selected)
        && AP.schedule.isGroupSelected(ev, model.notes, selected))
        .filter((ev) => minute(ev.start) > nowMin && minute(ev.start) - nowMin <= 45)
        .sort((a, b) => String(a.start).localeCompare(String(b.start)))[0];
      if (upcoming) list.push({
        id: 'class:' + date.toISOString().slice(0, 10) + ':' + upcoming.start + ':' + upcoming.subject,
        kind: 'schedule', title: 'Blíži sa hodina',
        detail: [upcoming.subject, upcoming.start, upcoming.room].filter(Boolean).join(' · '),
        href: AP.schedulePanel.fullUrl(),
      });
    }

    const stored = await chrome.storage.local.get(['notice:schedule-change', AIS_NOTICE_KEY]).catch(() => ({}));
    if (!started || run !== collectGeneration) return;
    const aisNotices = stored[AIS_NOTICE_KEY] && Array.isArray(stored[AIS_NOTICE_KEY].items) ? stored[AIS_NOTICE_KEY].items : [];
    for (const item of aisNotices) {
      if (!item || typeof item.id !== 'string' || !AIS_NOTICE_TITLES[item.type]) continue;
      list.push({ id: item.id, kind: 'ais-' + item.type, rank: AIS_NOTICE_ORDER[item.type], title: AIS_NOTICE_TITLES[item.type], detail: String(item.text || '').slice(0, 400), href: safeHref(item.href) });
    }
    const change = stored['notice:schedule-change'];
    if (change && change.at) list.push({
      id: 'schedule-change:' + change.at, kind: 'schedule',
      title: 'Zmena rozvrhu', detail: change.summary || 'Rozvrh sa zmenil. Skontroluj aktuálne hodiny.',
      href: AP.schedulePanel ? AP.schedulePanel.fullUrl() : '/auth/katalog/rozvrhy_view.pl',
    });

    sourceStatus = unavailable.length ? 'Nie je dostupné: ' + [...new Set(unavailable)].join(', ') + '. Skontroluj prihlásenie v AIS.' : '';
    // AIS's own critical notices first, then its warnings and info, then the rest.
    const order = { schedule: 3, task: 4, mail: 5 };
    const rank = (item) => item.rank != null ? item.rank : (order[item.kind] != null ? order[item.kind] : 6);
    notices = list.filter((item) => !dismissed.includes(item.id)).sort((a, b) => rank(a) - rank(b));
    render();
  }
  async function safeCollect() {
    try { await collect(); }
    catch (error) {
      AP.warn('notification centre refresh', error);
      if (started) {
        sourceStatus = 'Notifikačné centrum sa nepodarilo obnoviť. Skús to znova.';
        render();
      }
    }
  }

  function mountTrigger() {
    if (!trigger) return;
    const toolbar = document.getElementById('ap-ctl');
    if (toolbar) {
      trigger.removeAttribute('data-floating');
      if (trigger.parentElement !== toolbar) toolbar.appendChild(trigger);
    } else {
      trigger.dataset.floating = 'true';
      if (trigger.parentElement !== document.body) document.body.appendChild(trigger);
    }
  }
  function ensureDrawer() {
    if (overlay && overlay.isConnected) { mountTrigger(); return; }
    // A script left over from before an extension reload keeps its own bell and drawer in the page;
    // drop them so only this instance's remain.
    document.querySelectorAll('.ap-notice-trigger, .ap-notice-overlay').forEach((n) => n.remove());
    overlay = el('div', 'ap-notice-overlay');
    overlay.hidden = true;
    overlay.addEventListener('mousedown', (event) => { if (event.target === overlay) close(); });
    drawer = el('aside', 'ap-notice-drawer');
    drawer.id = 'ap-notice-drawer';
    drawer.tabIndex = -1;
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-labelledby', 'ap-notice-drawer-title');
    const head = el('header', 'ap-notice-drawer-head');
    const titleBox = el('div', 'ap-notice-drawer-titlebox');
    const title = el('h2', '', 'Notifikačné centrum');
    title.id = 'ap-notice-drawer-title';
    const count = el('span', 'ap-notice-count', '0');
    count.id = 'ap-notice-drawer-count';
    titleBox.append(title, count);
    const actions = el('div', 'ap-notice-drawer-actions');
    const clear = el('button', 'ap-notice-action', 'Vymazať upozornenia');
    clear.type = 'button'; clear.id = 'ap-notice-clear';
    clear.addEventListener('click', async () => {
      dismissed = dismissed.concat(notices.map((n) => n.id)).slice(-200);
      await chrome.storage.local.set({ [DISMISSED_KEY]: dismissed }).catch((e) => AP.debug('notice clear', e));
      await safeCollect();
    });
    const closeButton = el('button', 'ap-notice-close', '×');
    closeButton.type = 'button'; closeButton.setAttribute('aria-label', 'Zavrieť notifikačné centrum');
    closeButton.addEventListener('click', close);
    actions.append(clear, closeButton);
    head.append(titleBox, actions);
    const status = el('p', 'ap-notice-source-status');
    status.id = 'ap-notice-source-status';
    const list = el('div', 'ap-notice-drawer-body');
    list.id = 'ap-notice-drawer-body';
    drawer.append(head, status, list);
    overlay.appendChild(drawer);
    document.body.appendChild(overlay);

    trigger = el('button', 'ap-ctl-btn ap-notice-trigger');
    trigger.type = 'button';
    trigger.setAttribute('aria-label', 'Otvoriť notifikačné centrum');
    trigger.setAttribute('aria-controls', 'ap-notice-drawer');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.title = 'Notifikačné centrum';
    trigger.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span class="ap-notice-trigger-count" hidden></span>';
    trigger.addEventListener('click', toggle);
    mountTrigger();
  }

  function itemNode(notice) {
    const row = el('article', 'ap-notice ap-notice-' + notice.kind);
    const content = el('div', 'ap-notice-content');
    content.appendChild(el('strong', '', notice.title));
    if (notice.detail) content.appendChild(el('small', '', notice.detail));
    const href = safeHref(notice.href);
    if (href) { const a = el('a', '', 'Otvoriť'); a.href = href; content.appendChild(a); }
    const closeButton = el('button', 'ap-notice-dismiss', 'Skryť');
    closeButton.type = 'button'; closeButton.title = 'Skryť upozornenie';
    closeButton.addEventListener('click', () => dismiss(notice.id));
    row.append(content, closeButton);
    return row;
  }
  function section(id, content) {
    const box = el('section', 'ap-notice-block ap-notice-block-' + id);
    box.setAttribute('aria-labelledby', 'ap-notice-block-title-' + id);
    const heading = el('h3', 'ap-notice-block-title', BLOCK_LABELS[id]);
    heading.id = 'ap-notice-block-title-' + id;
    box.append(heading, content);
    return box;
  }
  function renderAlerts() {
    const list = el('div', 'ap-notice-list');
    if (!notices.length) list.appendChild(el('p', 'ap-notice-empty', 'Zatiaľ nemáš nové upozornenia.'));
    else notices.slice(0, 12).forEach((notice) => list.appendChild(itemNode(notice)));
    return list;
  }
  function renderSchedule() {
    const wrap = el('div', 'ap-notice-context-list');
    const snap = blockData.schedule;
    const model = snap && snap.model;
    if (!model) {
      wrap.appendChild(el('p', 'ap-notice-empty', snap && snap.error ? 'Rozvrh sa nepodarilo načítať.' : 'Rozvrh zatiaľ nie je načítaný.'));
      return wrap;
    }
    const date = new Date();
    const selected = String(AP.page.S.ui.scheduleGroups || '').split(',').map((x) => x.trim()).filter(Boolean);
    const events = (model.events || []).filter((ev) => AP.schedule.isEventActive(ev, model.notes, date, selected)
      && AP.schedule.isGroupSelected(ev, model.notes, selected))
      .sort((a, b) => String(a.start).localeCompare(String(b.start)));
    if (!events.length) { wrap.appendChild(el('p', 'ap-notice-empty', 'Dnes nemáš v rozvrhu žiadne hodiny.')); return wrap; }
    for (const ev of events.slice(0, 7)) {
      const row = el('div', 'ap-notice-context-row');
      const time = el('span', 'ap-notice-context-time', String(ev.start || '') + (ev.end ? '–' + ev.end : ''));
      const details = el('div', 'ap-notice-context-detail');
      const link = safeHref(ev.url);
      const subject = el(link ? 'a' : 'strong', 'ap-notice-context-title', ev.subject || 'Hodina');
      if (link) subject.href = link;
      details.appendChild(subject);
      const meta = [ev.room, ev.group].filter(Boolean).join(' · ');
      if (meta) details.appendChild(el('small', '', meta));
      row.append(time, details); wrap.appendChild(row);
    }
    const more = el('a', 'ap-notice-block-more', 'Otvoriť celý rozvrh');
    more.href = safeHref(AP.schedulePanel && AP.schedulePanel.fullUrl()) || '/auth/katalog/rozvrhy_view.pl';
    wrap.appendChild(more);
    return wrap;
  }
  function renderTasks() {
    const wrap = el('div', 'ap-notice-context-list');
    const tasks = blockData.tasks.filter((task) => !task.done)
      .sort((a, b) => {
        const ad = a.due ? new Date(a.due).getTime() : Number.MAX_SAFE_INTEGER;
        const bd = b.due ? new Date(b.due).getTime() : Number.MAX_SAFE_INTEGER;
        return ad - bd;
      });
    if (!tasks.length) { wrap.appendChild(el('p', 'ap-notice-empty', 'Nemáš žiadne otvorené úlohy.')); return wrap; }
    for (const task of tasks.slice(0, 7)) {
      const row = el('div', 'ap-notice-context-row');
      const title = el('strong', 'ap-notice-context-title', task.title);
      const meta = task.due ? dueLabel(task.due) : 'Bez termínu';
      const details = el('div', 'ap-notice-context-detail');
      details.append(title, el('small', '', meta));
      row.appendChild(details); wrap.appendChild(row);
    }
    const more = el('span', 'ap-notice-block-more', 'Úlohy sú uložené lokálne v tomto prehliadači.');
    wrap.appendChild(more);
    return wrap;
  }
  function renderMail() {
    const wrap = el('div', 'ap-notice-context-list');
    const mail = blockData.mail;
    if (!mail || !mail.time) {
      wrap.appendChild(el('p', 'ap-notice-empty', mail && mail.error ? 'Poštu sa nepodarilo načítať.' : 'Pošta zatiaľ nie je načítaná.'));
      return wrap;
    }
    if (mail.unread > 0) wrap.appendChild(el('p', 'ap-notice-mail-count', mail.unread + ' neprečítaných správ'));
    const items = Array.isArray(mail.items) ? mail.items : [];
    if (!items.length) wrap.appendChild(el('p', 'ap-notice-empty', 'V priečinku nie sú žiadne správy.'));
    for (const item of items.slice(0, 6)) {
      const row = el('div', 'ap-notice-context-row' + (item.unread ? ' is-unread' : ''));
      const details = el('div', 'ap-notice-context-detail');
      const href = safeHref(item.href);
      const subject = el(href ? 'a' : 'strong', 'ap-notice-context-title', item.subject || 'Správa');
      if (href) subject.href = href;
      details.append(subject, el('small', '', [item.sender, item.date].filter(Boolean).join(' · ')));
      row.appendChild(details); wrap.appendChild(row);
    }
    const more = el('a', 'ap-notice-block-more', 'Otvoriť poštu');
    more.href = '/auth/posta/slozka.pl?lang=' + encodeURIComponent(AP.lang());
    wrap.appendChild(more);
    return wrap;
  }

  function renderDrawer() {
    ensureDrawer();
    if (!drawer) return;
    mountTrigger();
    const count = drawer.querySelector('#ap-notice-drawer-count');
    const status = drawer.querySelector('#ap-notice-source-status');
    const body = drawer.querySelector('#ap-notice-drawer-body');
    const clear = drawer.querySelector('#ap-notice-clear');
    if (count) count.textContent = String(notices.length);
    if (status) { status.textContent = sourceStatus; status.hidden = !sourceStatus; }
    if (clear) clear.disabled = !notices.length;
    if (body) {
      body.replaceChildren();
      const renderers = { alerts: renderAlerts, schedule: renderSchedule, tasks: renderTasks, mail: renderMail };
      const active = blockOrder();
      if (!active.length) body.appendChild(el('p', 'ap-notice-empty', 'Zatiaľ nemáš vybraté žiadne bloky. Vyber si ich v Nastaveniach → Produktivita → Notifikačné centrum.'));
      for (const id of active) body.appendChild(section(id, renderers[id]()));
    }
    if (trigger) {
      const badge = trigger.querySelector('.ap-notice-trigger-count');
      if (badge) { badge.textContent = notices.length > 99 ? '99+' : String(notices.length); badge.hidden = notices.length === 0; }
      const shortcut = (AP.page.S.keybinds.find((item) => item.action === 'toggleNotifications') || {}).combo || 'Mod+Shift+P';
      const modLabel = /Mac/i.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl';
      const shortcutLabel = shortcut.replace(/^Mod\+/, modLabel + '+').split('+').join(' + ');
      trigger.setAttribute('aria-label', 'Otvoriť notifikačné centrum, ' + notices.length + ' upozornení. Skratka ' + shortcutLabel);
      trigger.title = 'Notifikačné centrum · ' + shortcutLabel;
    }
  }
  function render() { renderDrawer(); }

  function open() {
    if (!AP.page.S.ui.notifications) return;
    if (!overlay || !overlay.isConnected) ensureDrawer();
    if (!overlay || drawerState === 'open' || drawerState === 'opening') return;
    const token = ++transitionToken;
    clearTimeout(closeTimer);
    closeTimer = 0;
    returnFocus = document.activeElement;
    // Do not overwrite another component's scroll lock; this drawer owns the lock
    // only while its own open lifecycle is active.
    if (!bodyLocked && document.body) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      bodyLocked = true;
    }
    drawerState = 'opening';
    const openingOverlay = overlay;
    openingOverlay.hidden = false;
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => {
      if (transitionToken !== token || overlay !== openingOverlay || openingOverlay.hidden) return;
      openingOverlay.classList.add('is-open');
      drawerState = 'open';
    });
    document.addEventListener('keydown', onDrawerKeydown, true);
    const closeButton = drawer && drawer.querySelector('.ap-notice-close');
    if (closeButton) closeButton.focus();
    else if (drawer) drawer.focus();
  }
  function close() {
    if (!overlay || overlay.hidden || drawerState === 'closed' || drawerState === 'closing') return;
    const token = ++transitionToken;
    const closingOverlay = overlay;
    drawerState = 'closing';
    closingOverlay.classList.remove('is-open');
    document.removeEventListener('keydown', onDrawerKeydown, true);
    // Restore only the value we changed. Another dialog may have taken over
    // body scrolling while the notification drawer was open.
    if (bodyLocked && document.body) {
      if (document.body.style.overflow === 'hidden') document.body.style.overflow = previousBodyOverflow;
    }
    bodyLocked = false;
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    const target = returnFocus && returnFocus.isConnected ? returnFocus : trigger;
    if (target && target.focus) target.focus();
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      if (transitionToken !== token || overlay !== closingOverlay || closingOverlay.classList.contains('is-open')) return;
      closingOverlay.hidden = true;
      drawerState = 'closed';
      closeTimer = 0;
    }, 180);
  }
  function toggle() {
    if (!AP.page.S.ui.notifications) return;
    if (drawerState === 'open' || drawerState === 'opening') close(); else open();
  }
  function onDrawerKeydown(event) {
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key !== 'Tab' || !drawer) return;
    const focusable = [...drawer.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),[tabindex]:not([tabindex="-1"])')];
    if (!focusable.length) { event.preventDefault(); drawer.focus(); return; }
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
  async function dismiss(id) {
    dismissed = dismissed.concat(id).slice(-200);
    await chrome.storage.local.set({ [DISMISSED_KEY]: dismissed }).catch((e) => AP.debug('notice dismiss', e));
    await safeCollect();
  }
  function changed(e) { if (!e || !e.detail || ['mail', 'schedule', 'todo'].includes(e.detail.source)) safeCollect(); }
  function storageChanged(changes, area) {
    if (area === 'local' && (changes['notice:schedule-change'] || changes[AIS_NOTICE_KEY] || changes['cache:mail'] || changes.todo || changes['todo:demo'])) safeCollect();
  }

  AP.notificationCenter = { refresh: safeCollect, items: () => notices.slice(), open, close, toggle };
  AP.features.register({
    id: 'notifications', top: true, chrome: true,
    enabled: (p) => p.S.ui.notifications,
    async start() {
      started = true;
      const token = ++generation;
      ensureDrawer();
      captureAisNotices();
      await Promise.all([
        loadDismissed(),
        AP.mailPanel && AP.mailPanel.loadCache ? AP.mailPanel.loadCache().catch((error) => { AP.warn('notification mail cache', error); }) : Promise.resolve(),
        AP.schedulePanel && AP.schedulePanel.loadCache ? AP.schedulePanel.loadCache().catch((error) => { AP.warn('notification schedule cache', error); }) : Promise.resolve(),
      ]);
      if (!started || token !== generation) return;
      if (!listenersAttached) {
        window.addEventListener('ap:data', changed);
        chrome.storage.onChanged.addListener(storageChanged);
        listenersAttached = true;
      }
      await safeCollect();
      if (!started || token !== generation) return;
      const mail = AP.mailPanel && AP.mailPanel.snapshot ? AP.mailPanel.snapshot() : null;
      const schedule = AP.schedulePanel && AP.schedulePanel.snapshot ? AP.schedulePanel.snapshot() : null;
      if (!mail || !mail.time || Date.now() - mail.time > 3 * 60 * 1000) AP.mailPanel && AP.mailPanel.refresh({ silent: true }).catch((error) => AP.warn('notification mail refresh', error));
      if (!schedule || !schedule.time || Date.now() - schedule.time > 30 * 60 * 1000) AP.schedulePanel && AP.schedulePanel.refresh({ silent: true }).catch((error) => AP.warn('notification schedule refresh', error));
      clearInterval(timer);
      timer = setInterval(() => { if (started && !document.hidden) safeCollect(); }, 60 * 1000);
    },
    update() { if (started) { ensureDrawer(); captureAisNotices(); render(); } },
    stop() {
      started = false;
      generation++;
      collectGeneration++;
      clearInterval(timer);
      if (listenersAttached) {
        window.removeEventListener('ap:data', changed);
        chrome.storage.onChanged.removeListener(storageChanged);
        listenersAttached = false;
      }
      document.removeEventListener('keydown', onDrawerKeydown, true);
      ++transitionToken;
      clearTimeout(closeTimer);
      closeTimer = 0;
      if (bodyLocked && document.body && document.body.style.overflow === 'hidden') document.body.style.overflow = previousBodyOverflow;
      bodyLocked = false;
      drawerState = 'closed';
      if (overlay) overlay.remove();
      if (trigger) trigger.remove();
      overlay = drawer = trigger = null;
      returnFocus = null;
    },
  });
})();
