// AIS+ Intelligent Today panel. It only renders data supplied by AIS or the user's local task list.
(function () {
  'use strict';
  const AP = self.AP;
  const el = AP.el;
  const home = AP.home;
  const TODO_KEY = () => AP.page.demo ? 'todo:demo' : 'todo';
  let tasks = [];
  let timer = 0;
  let focus = { enabled: false, taskId: '' };
  let mailRefresh = false;
  let scheduleRefresh = false;

  const cleanTasks = (raw) => Array.isArray(raw)
    ? raw.map((task) => AP.normalizeTask ? AP.normalizeTask(task) : task).filter((task) => task && task.title)
    : [];

  async function loadTasks() {
    const r = await chrome.storage.local.get(TODO_KEY()).catch(() => ({}));
    const raw = r[TODO_KEY()];
    tasks = cleanTasks(raw);
    if (AP.page.demo && !raw && AP.demo && AP.demo.todos) tasks = cleanTasks(AP.demo.todos(Date.now()));
  }

  function scheduleData() {
    const snap = AP.schedulePanel && AP.schedulePanel.snapshot ? AP.schedulePanel.snapshot() : null;
    const model = snap && snap.model;
    if (!snap || !model || !AP.schedule) return { state: 'missing', events: [] };
    const today = new Date();
    const selected = String(AP.page.S.ui.scheduleGroups || '').split(',').map((x) => x.trim()).filter(Boolean);
    const events = (model.events || []).filter((ev) => AP.schedule.isEventActive(ev, model.notes, today, selected)
      && AP.schedule.isGroupSelected(ev, model.notes, selected))
      .sort((a, b) => a.start.localeCompare(b.start));
    return { state: snap.error ? (model ? 'stale' : 'error') : 'ready', events, time: snap.time, error: snap.error, demo: snap.demo };
  }

  function dueTasks() {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const end = new Date(start); end.setDate(end.getDate() + 1);
    return tasks.filter((task) => !task.done && task.due && new Date(task.due) < end)
      .sort((a, b) => new Date(a.due) - new Date(b.due));
  }

  function timeLabel(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString(AP.lang() === 'en' ? 'en-GB' : 'sk-SK', { hour: '2-digit', minute: '2-digit' });
  }

  function classSummary(data) {
    if (data.state !== 'ready') return null;
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const minute = (v) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5));
    const current = data.events.find((ev) => minute(ev.start) <= nowMin && nowMin < minute(ev.end));
    const next = data.events.find((ev) => minute(ev.start) > nowMin);
    return { current, next };
  }

  function textRow(title, detail, href) {
    const row = el('div', 'ap-today-row');
    const strong = el(href ? 'a' : 'strong', 'ap-today-title', title);
    if (href) strong.href = href;
    row.appendChild(strong);
    if (detail) row.appendChild(el('small', 'ap-today-detail', detail));
    return row;
  }

  function focusBlock() {
    const box = el('section', 'ap-focus-box' + (focus.enabled ? ' active' : ''));
    const openTasks = tasks.filter((task) => !task.done);
    const selected = openTasks.find((task) => task.id === focus.taskId) || openTasks[0] || null;
    const head = el('div', 'ap-focus-head');
    head.append(el('strong', '', 'Focus Mode'), el('span', 'ap-focus-state', focus.enabled ? 'Zapnutý' : 'Vypnutý'));
    box.appendChild(head);
    const main = el('div', 'ap-focus-main');

    if (openTasks.length) {
      const select = el('select', 'ap-focus-select ap-input');
      select.setAttribute('aria-label', 'Úloha na sústredenie');
      for (const task of openTasks) {
        const option = el('option', '', task.title);
        option.value = task.id;
        select.appendChild(option);
      }
      select.value = selected ? selected.id : '';
      select.addEventListener('change', () => {
        focus.taskId = select.value;
        if (AP.focusMode) AP.focusMode.selectTask(focus.taskId);
        render();
      });
      main.appendChild(select);
      // The list already names the task; the bold line is for while Focus Mode runs.
      if (selected && focus.enabled) main.appendChild(el('p', 'ap-focus-task', selected.title));
    } else {
      main.appendChild(el('p', 'ap-panel-msg', 'Nemáš otvorenú úlohu. Pridaj si ju v paneli Úlohy a potom ju môžeš vybrať na sústredenie.'));
    }

    box.appendChild(main);
    const actions = el('div', 'ap-focus-actions');
    const toggle = el('button', 'ap-btn ap-btn-primary', focus.enabled ? 'Ukončiť Focus Mode' : 'Zapnúť Focus Mode');
    toggle.type = 'button';
    toggle.disabled = !openTasks.length && !focus.enabled;
    if (toggle.disabled) toggle.title = 'Najprv pridaj úlohu v paneli Úlohy.';
    toggle.addEventListener('click', async () => {
      const taskId = selected ? selected.id : '';
      focus = AP.focusMode ? await AP.focusMode.set(!focus.enabled, taskId) : { enabled: !focus.enabled, taskId };
      render();
    });
    actions.appendChild(toggle);

    if (focus.enabled && AP.page.S.ui.pomodoro && AP.pomodoroPanel) {
      const start = el('button', 'ap-btn', AP.pomodoroPanel.running() ? 'Pozastaviť Pomodoro' : 'Spustiť Pomodoro');
      start.type = 'button';
      start.addEventListener('click', () => AP.pomodoroPanel.toggle());
      actions.appendChild(start);
      const clock = el('span', 'ap-focus-timer', AP.pomodoroPanel.clock());
      clock.id = 'ap-focus-clock';
      actions.appendChild(clock);
    }
    box.appendChild(actions);
    return box;
  }

  function render() {
    const panel = home.slot('ap-today');
    if (!panel) return;
    const S = AP.page.S;
    const data = scheduleData();
    const summary = classSummary(data);
    const due = dueTasks();
    const mail = AP.mailPanel && AP.mailPanel.snapshot ? AP.mailPanel.snapshot() : null;
    const actions = [];
    const refresh = AP.ui.iconButton('refresh', 'Obnoviť údaje');
    refresh.addEventListener('click', refreshSources);
    actions.push(refresh);
    panel.toggleAttribute('data-collapsed', home.isCollapsed('ap-today'));
    const head = home.header(Object.assign({
      title: 'Dnes', badge: AP.page.demo ? 'DEMO' : '', status: 'Údaje z AIS a lokálnych úloh', actions,
    }, home.collapsible('ap-today', render)));
    const body = el('div', 'ap-panel-body ap-today');
    body.hidden = home.isCollapsed('ap-today');

    const columns = el('div', 'ap-today-grid');
    const classes = el('section', 'ap-today-section');
    classes.appendChild(el('h3', '', 'Rozvrh'));
    if (data.state === 'ready' || data.state === 'stale') {
      if (data.state === 'stale') classes.appendChild(el('p', 'ap-panel-msg ap-error', (data.error || 'Aktualizácia rozvrhu zlyhala.') + ' Zobrazuje sa posledná uložená verzia.'));
      if (!data.events.length) classes.appendChild(el('p', 'ap-panel-msg', 'V AIS rozvrhu na dnes nie je nájdená žiadna hodina.'));
      else {
        if (summary && summary.current) classes.appendChild(textRow('Prebieha: ' + summary.current.subject, summary.current.start + '–' + summary.current.end + (summary.current.room ? ' · ' + summary.current.room : '')));
        else if (summary && summary.next) classes.appendChild(textRow('Najbližšia hodina: ' + summary.next.subject, summary.next.start + '–' + summary.next.end + (summary.next.room ? ' · ' + summary.next.room : '')));
        for (const ev of data.events) classes.appendChild(textRow(ev.subject, ev.start + '–' + ev.end + (ev.room ? ' · ' + ev.room : ''), ev.url));
      }
    } else classes.appendChild(el('p', 'ap-panel-msg', data.state === 'error' ? (data.error || 'Rozvrh sa nepodarilo načítať.') : 'Rozvrh zatiaľ nie je načítaný. Skontroluj prihlásenie v AIS.'));
    columns.appendChild(classes);

    const tasksBox = el('section', 'ap-today-section');
    tasksBox.appendChild(el('h3', '', 'Termíny'));
    if (!tasks.length) tasksBox.appendChild(el('p', 'ap-panel-msg', AP.page.demo ? 'V demo profile nie sú uložené žiadne úlohy.' : 'Zatiaľ nemáš uložené úlohy.'));
    else if (!due.length) tasksBox.appendChild(el('p', 'ap-panel-msg', 'Na dnes nemáš úlohu s termínom.'));
    else for (const task of due) {
      const dueDate = new Date(task.due);
      const label = dueDate < new Date() ? 'Po termíne' : 'Dnes';
      tasksBox.appendChild(textRow(task.title, label + (timeLabel(task.due) ? ' · ' + timeLabel(task.due) : '')));
    }
    columns.appendChild(tasksBox);

    const mailBox = el('section', 'ap-today-section');
    mailBox.appendChild(el('h3', '', 'Pošta'));
    if (mail && mail.error) mailBox.appendChild(el('p', 'ap-panel-msg ap-error', mail.error + (mail.time ? ' Zobrazuje sa posledná uložená verzia.' : '')));
    if (!mail || !mail.time) {
      if (!mail || !mail.error) mailBox.appendChild(el('p', 'ap-panel-msg', 'Pošta zatiaľ nie je načítaná.'));
    } else if (!mail.unread) mailBox.appendChild(el('p', 'ap-panel-msg', 'Nemáš neprečítané správy.'));
    else {
      mailBox.appendChild(el('p', 'ap-today-mail-count', mail.unread + ' neprečítaných správ'));
      for (const item of mail.items.filter((message) => message.unread).slice(0, 3)) {
        const a = el('a', 'ap-today-mail', item.subject || 'Správa');
        a.href = item.href;
        mailBox.appendChild(a);
      }
    }
    columns.appendChild(mailBox);
    body.append(columns, focusBlock());
    panel.replaceChildren(head, body);
  }

  async function refreshSources() {
    if (AP.mailPanel && AP.mailPanel.refresh && !mailRefresh) {
      mailRefresh = true;
      try { await AP.mailPanel.refresh({ silent: true }); } finally { mailRefresh = false; }
    }
    if (AP.schedulePanel && AP.schedulePanel.refresh && !scheduleRefresh) {
      scheduleRefresh = true;
      try { await AP.schedulePanel.refresh({ silent: true }); } finally { scheduleRefresh = false; }
    }
    await loadTasks();
    render();
  }

  function onData(e) {
    const source = e && e.detail && e.detail.source;
    if (source === 'todo') loadTasks().then(render);
    else render();
  }
  function onFocus(e) { focus = e.detail || focus; render(); }

  AP.features.register({
    id: 'today', top: true, chrome: true,
    enabled: (p) => p.S.ui.today && !!document.getElementById('menitko'),
    async start() {
      await Promise.all([
        home.loadCollapsed(), loadTasks(), AP.focusMode ? AP.focusMode.load() : Promise.resolve(),
        AP.mailPanel && AP.mailPanel.loadCache ? AP.mailPanel.loadCache() : Promise.resolve(),
        AP.schedulePanel && AP.schedulePanel.loadCache ? AP.schedulePanel.loadCache() : Promise.resolve(),
      ]);
      focus = AP.focusMode ? AP.focusMode.get() : focus;
      if (AP.page && AP.page.setFocusMode) AP.page.setFocusMode(focus.enabled);
      window.addEventListener('ap:data', onData);
      window.addEventListener('ap:focus', onFocus);
      render();
      const mail = AP.mailPanel && AP.mailPanel.snapshot ? AP.mailPanel.snapshot() : null;
      const schedule = AP.schedulePanel && AP.schedulePanel.snapshot ? AP.schedulePanel.snapshot() : null;
      if (!mail || !mail.time || Date.now() - mail.time > 3 * 60 * 1000) AP.mailPanel && AP.mailPanel.refresh({ silent: true });
      if (!schedule || !schedule.time || Date.now() - schedule.time > 30 * 60 * 1000) AP.schedulePanel && AP.schedulePanel.refresh({ silent: true });
      timer = setInterval(() => { if (!document.hidden) { loadTasks().then(render); } }, 60 * 1000);
    },
    update() { if (document.getElementById('ap-today')) render(); },
    stop() {
      clearInterval(timer);
      window.removeEventListener('ap:data', onData);
      window.removeEventListener('ap:focus', onFocus);
      home.remove('ap-today');
      if (AP.page && AP.page.setFocusMode) AP.page.setFocusMode(false);
      if (AP.page && AP.page.S && !AP.page.S.ui.today && focus.enabled && AP.focusMode) AP.focusMode.set(false, '');
    },
  });
})();
