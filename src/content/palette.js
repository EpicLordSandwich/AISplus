// AIS+ content script, part 4: command palette, keyboard shortcuts and actions.
(function () {
  'use strict';
  const AP = self.AP;
  const el = AP.el;
  const ui = AP.ui;
  const page = AP.page;

  /* ---------- actions ---------- */
  let lastRun = 0;
  function once() { const now = performance.now(); if (now - lastRun < 300) return false; lastRun = now; return true; }

  function toggleHomePanel(id) {
    const order = Array.isArray(page.S.ui.order) ? page.S.ui.order.slice() : [];
    const next = order.includes(id) ? order.filter((x) => x !== id) : order.concat(id);
    const ui = Object.assign({}, page.S.ui, { order: next });
    for (const panel of ['today', 'mail', 'schedule', 'todo', 'pomodoro']) ui[panel] = next.includes(panel);
    page.saveSettings({ ui });
  }
  AP.toggleHomePanel = toggleHomePanel;

  function runAction(action) {
    switch (action) {
      case 'palette': palette.toggle(); return;
      case 'toggleNotifications': if (AP.notificationCenter) AP.notificationCenter.toggle(); return;
      case 'toggleMode': AP.toggleMode(page); return;
      case 'openSettings': ui.openSettings(); return;
      case 'editTheme': if (AP.themeEditor) AP.themeEditor.open(); return;
      case 'addPage': AP.addCurrentPage(page); return;
      case 'toggleHere': {
        const pages = page.S.disabledPages.includes(page.path)
          ? page.S.disabledPages.filter((p) => p !== page.path) : page.S.disabledPages.concat(page.path);
        page.saveSettings({ disabledPages: pages });
        return;
      }
      case 'goHome': ui.navigate('/auth/?lang=' + AP.lang()); return;
      case 'goMail': ui.navigate('/auth/posta/slozka.pl?lang=' + AP.lang()); return;
      case 'goDocs': ui.navigate('/auth/dok_server/nove_dok.pl?lang=' + AP.lang()); return;
      case 'goSchedule': if (AP.schedulePanel) ui.navigate(AP.schedulePanel.fullUrl()); return;
      // AIS's own help link is per page: the question mark in the breadcrumb carries the id of
      // the page you are on. Hiding that button only hides it, so the link is still there to
      // read. Where the page has none, the documentation index is the honest fallback.
      case 'goHelp': {
        const own = document.querySelector('.helpinbreadcrumbs a[href]');
        ui.navigate(own ? own.getAttribute('href') : '/auth/dok/help.pl?lang=' + AP.lang());
        return;
      }
      case 'reloadMail': if (AP.mailPanel) AP.mailPanel.refresh(); return;
      case 'reloadSchedule': if (AP.schedulePanel) AP.schedulePanel.refresh(); return;
      case 'toggleMailPanel': toggleHomePanel('mail'); return;
      case 'toggleSchedulePanel': toggleHomePanel('schedule'); return;
      case 'toggleTodoPanel': toggleHomePanel('todo'); return;
      case 'dump': if (AP.devtools) AP.devtools.dump(); return;
      case 'pick': if (AP.devtools) AP.devtools.pick(); return;
      default:
        if (action.startsWith('goLink:')) {
          const link = page.S.links.find((l) => l.id === action.slice(7));
          if (link) ui.navigate(link.url);
        }
    }
  }
  AP.runAction = runAction;

  /* ---------- search index ---------- */
  function buildIndex() {
    const items = [];
    const seen = new Set();
    const push = (item) => {
      const key = item.kind + '|' + (item.href || item.action) + '|' + item.label;
      if (!item.label || seen.has(key)) return;
      seen.add(key);
      items.push(item);
    };
    for (const l of page.S.links) push({ label: l.name, href: l.url, group: AP.t('myLinks'), kind: 'link' });
    for (const card of document.querySelectorAll('#vsechny-polozky .polozky-obal')) {
      const title = card.querySelector('.sekce-nadpis b');
      const group = title ? title.textContent.trim() : '';
      for (const a of card.querySelectorAll('ul li a[href]')) push({ label: a.textContent.trim().replace(/\s+/g, ' '), href: a.href, group, kind: 'link' });
    }
    for (const a of document.querySelectorAll('table.portal_menu a[href]')) {
      push({ label: a.textContent.trim().replace(/\s+/g, ' '), href: a.href, group: document.title, kind: 'link' });
    }
    for (const a of AP.ACTIONS) push({ label: a.name, action: a.id, group: AP.t('actions'), kind: 'action' });
    if (AP.mailPanel) for (const m of AP.mailPanel.items()) push({ label: m.subject, href: m.href, group: AP.t('mail'), kind: 'link' });
    if (AP.schedulePanel) for (const ev of AP.schedulePanel.events()) push({ label: ev.subject + ' · ' + ev.day + ' ' + ev.start, href: ev.url || AP.schedulePanel.fullUrl(), group: AP.t('schedule'), kind: 'link' });
    for (const href of ui.recent()) {
      let label = href;
      try { const u = new URL(href); label = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || u.pathname); } catch (_) { /* keep href */ }
      push({ label, href, group: AP.t('recent'), kind: 'recent' });
    }
    return items;
  }

  // Highlights the matched part of a label; matching ignores diacritics.
  function highlight(label, query) {
    const span = el('span');
    const needle = AP.text.fold(query).trim();
    const chars = [...label];
    const folded = chars.map((c) => AP.text.fold(c));
    const flat = folded.join('');
    const at = needle ? flat.indexOf(needle) : -1;
    if (at < 0) { span.textContent = label; return span; }
    let pos = 0, start = -1, end = chars.length;
    for (let i = 0; i < chars.length; i++) {
      if (start < 0 && pos >= at) start = i;
      pos += folded[i].length;
      if (pos >= at + needle.length) { end = i + 1; break; }
    }
    const mark = el('mark', '', chars.slice(start, end).join(''));
    span.append(chars.slice(0, start).join(''), mark, chars.slice(end).join(''));
    return span;
  }

  /* ---------- palette ---------- */
  const palette = {
    node: null,
    toggle() { if (this.node) this.close(); else this.open(); },
    close() {
      if (!this.node) return;
      this.node.remove();
      this.node = null;
      document.removeEventListener('mousedown', this.onOutside, true);
      if (this.previous && this.previous.focus) this.previous.focus();
    },
    open() {
      if (!page.isTop || !page.features || !document.body) return;
      const items = buildIndex();
      const box = el('div', 'ap-ui');
      box.id = 'ap-palette';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-label', AP.t('paletteTitle'));
      const input = el('input');
      input.type = 'text';
      input.placeholder = AP.t('searchPh');
      input.setAttribute('role', 'combobox');
      input.setAttribute('aria-expanded', 'true');
      input.setAttribute('aria-controls', 'ap-palette-list');
      input.setAttribute('aria-autocomplete', 'list');
      const list = el('ul');
      list.id = 'ap-palette-list';
      list.setAttribute('role', 'listbox');
      box.append(input, list, el('div', 'ap-pal-hint', AP.t('palHint')));
      this.previous = document.activeElement;
      this.node = box;
      document.body.appendChild(box);

      let shown = [];
      let selected = 0;
      const render = () => {
        const raw = input.value;
        const prefix = raw.startsWith('>') ? '>' : '';
        const query = prefix ? raw.slice(1) : raw;
        const recent = ui.recent();
        const scored = items
          .filter((it) => !prefix || it.kind === 'action')
          .map((it) => {
            const r = it.href ? recent.indexOf(it.href) : -1;
            const score = Math.max(AP.text.fuzzyScore(query, it.label), AP.text.fuzzyScore(query, it.group) * 0.5) + (r >= 0 ? (8 - r) : 0);
            return { it, score };
          })
          .filter((x) => x.score > 0)
          .sort((a, b) => b.score - a.score);
        const groups = new Map();
        for (const { it } of scored) {
          const g = groups.get(it.group) || [];
          if (g.length < 8) g.push(it);
          groups.set(it.group, g);
        }
        shown = [...groups.values()].flat();
        selected = Math.min(selected, Math.max(0, shown.length - 1));
        list.replaceChildren();
        if (!shown.length) { list.appendChild(el('li', 'ap-pal-empty', AP.t('noResults'))); input.removeAttribute('aria-activedescendant'); return; }
        let group = null;
        shown.forEach((it, i) => {
          if (it.group !== group) {
            group = it.group;
            const head = el('li', 'ap-pal-group', group || AP.t('other'));
            head.setAttribute('role', 'presentation');
            list.appendChild(head);
          }
          const li = el('li');
          li.id = 'ap-pal-' + i;
          li.setAttribute('role', 'option');
          li.setAttribute('aria-selected', i === selected ? 'true' : 'false');
          li.appendChild(highlight(it.label, query));
          if (it.kind === 'action') li.appendChild(el('span', 'ap-pal-kind', AP.t('action')));
          li.addEventListener('mousedown', (e) => e.preventDefault());
          li.addEventListener('click', () => activate(it));
          list.appendChild(li);
        });
        input.setAttribute('aria-activedescendant', 'ap-pal-' + selected);
        const current = list.querySelector('[aria-selected="true"]');
        if (current) current.scrollIntoView({ block: 'nearest' });
      };
      const activate = (it) => {
        this.close();
        if (it.kind === 'action') runAction(it.action); else ui.navigate(it.href);
      };
      input.addEventListener('input', () => { selected = 0; render(); });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.preventDefault(); this.close(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); selected = Math.min(selected + 1, shown.length - 1); render(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); selected = Math.max(selected - 1, 0); render(); }
        else if (e.key === 'Enter') { e.preventDefault(); if (shown[selected]) activate(shown[selected]); }
      });
      this.onOutside = (e) => { if (this.node && !this.node.contains(e.target)) this.close(); };
      setTimeout(() => document.addEventListener('mousedown', this.onOutside, true), 0);
      render();
      input.focus();
    },
  };
  AP.palette = palette;

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', (e) => {
    if (!page.isTop || !page.features || e.repeat || e.isComposing) return;
    const combo = AP.comboFromEvent(e);
    if (!combo) return;
    const t = e.target;
    const editing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const kb = page.S.keybinds.find((k) => k.combo === combo);
    // The notification drawer shortcut is deliberately usable while typing in AIS search,
    // forms or task fields. Other non-Command shortcuts stay suppressed in editable controls.
    if (editing && !combo.includes('Mod') && (!kb || kb.action !== 'toggleNotifications')) return;
    if (!kb) return;
    if (!page.signedIn && !['toggleMode', 'openSettings', 'editTheme'].includes(kb.action)) return;
    if (kb.action === 'toggleNotifications' && !page.S.ui.notifications) return;
    e.preventDefault();
    if (once()) runAction(kb.action);
  }, true);

  // Manifest commands are a fallback for the defaults; they share the debounce above.
  chrome.runtime.onMessage.addListener((msg, sender) => {
    if (!msg || sender.id !== chrome.runtime.id || msg.type !== 'command' || !page.isTop || !page.features || !once()) return;
    const map = { 'toggle-mode': 'toggleMode', dump: 'dump', pick: 'pick' };
    if (map[msg.name] && (page.signedIn || map[msg.name] === 'toggleMode')) runAction(map[msg.name]);
  });

  AP.features.register({ id: 'palette', top: true, stop() { palette.close(); } });
})();
