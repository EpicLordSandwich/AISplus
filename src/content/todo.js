// AIS+ content script, part 7: local task list on the home page.
// Tasks live only in chrome.storage.local ("todo"; demo mode uses "todo:demo").
(function () {
  'use strict';
  const AP = self.AP;
  const el = AP.el;
  const ui = AP.ui;
  const home = AP.home;
  const TYPES = ['task', 'credit', 'exam'];
  const TYPE_LABEL = { task: 'typeTask', credit: 'typeCredit', exam: 'typeExam' };

  let items = [];
  let editing = null;     // null = no form, '' = new task, otherwise the id being edited
  const key = () => (AP.page.demo ? 'todo:demo' : 'todo');

  function normalizeTask(t) {
    if (!t || typeof t !== 'object') return null;
    const title = String(t.title || '').trim().slice(0, 160);
    if (!title) return null;
    return {
      id: String(t.id || AP.uid()).slice(0, 24),
      title,
      type: TYPES.includes(t.type) ? t.type : 'task',
      due: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(t.due || '') ? t.due : '',
      notes: String(t.notes || '').slice(0, 2000),
      done: !!t.done,
      subtasks: Array.isArray(t.subtasks) ? t.subtasks.slice(0, 30).map((s) => ({ title: String(s && s.title || '').slice(0, 160), done: !!(s && s.done) })).filter((s) => s.title) : [],
      created: Number(t.created) || Date.now(),
    };
  }
  AP.normalizeTask = normalizeTask;
  AP.todoPanel = { items: () => items.map((item) => Object.assign({}, item, { subtasks: item.subtasks.map((sub) => Object.assign({}, sub)) })) };

  async function load() {
    const r = await chrome.storage.local.get(key()).catch(() => ({}));
    const raw = r[key()];
    items = Array.isArray(raw) ? raw.map(normalizeTask).filter(Boolean) : (AP.page.demo ? AP.demo.todos(Date.now()).map(normalizeTask) : []);
  }
  function save() {
    chrome.storage.local.set({ [key()]: items }).catch((e) => AP.warn('todo save', e));
    window.dispatchEvent(new CustomEvent('ap:data', { detail: { source: 'todo' } }));
  }

  function dueLabel(due) {
    if (!due) return '';
    const d = new Date(due);
    return d.toLocaleString(AP.lang() === 'en' ? 'en-GB' : 'sk-SK', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function form(task) {
    const f = el('form', 'ap-form');
    const field = (label, control) => { const l = el('label', 'ap-field'); l.append(el('span', '', label), control); return l; };
    const title = el('input', 'ap-input');
    title.required = true;
    title.maxLength = 160;
    title.placeholder = AP.t('taskPlaceholder');
    title.value = task ? task.title : '';
    const type = el('select', 'ap-input');
    for (const tp of TYPES) { const o = el('option', '', AP.t(TYPE_LABEL[tp])); o.value = tp; type.appendChild(o); }
    type.value = task ? task.type : 'task';
    const due = el('input', 'ap-input');
    due.type = 'datetime-local';
    due.value = task ? task.due : '';
    const notes = el('textarea', 'ap-input');
    notes.rows = 2;
    notes.value = task ? task.notes : '';
    const subs = el('textarea', 'ap-input');
    subs.rows = 2;
    subs.placeholder = AP.lang() === 'en' ? 'One per line' : 'Každá na samostatnom riadku';
    subs.value = task ? task.subtasks.map((s) => s.title).join('\n') : '';
    const grid = el('div', 'ap-form-grid');
    grid.append(field(AP.t('taskType'), type), field(AP.t('taskDue') + ' (' + AP.t('optional') + ')', due));
    const actions = el('div', 'ap-form-actions');
    const cancel = el('button', 'ap-btn', AP.t('cancel'));
    cancel.type = 'button';
    const ok = el('button', 'ap-btn ap-btn-primary', AP.t('save'));
    ok.type = 'submit';
    actions.append(cancel, ok);
    f.append(field(AP.t('taskTitle'), title), grid, field(AP.t('taskNotes') + ' (' + AP.t('optional') + ')', notes),
      field((AP.lang() === 'en' ? 'Subtasks' : 'Podúlohy') + ' (' + AP.t('optional') + ')', subs), actions);
    cancel.addEventListener('click', () => { editing = null; render(); });
    f.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); editing = null; render(); } });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const prevSubs = task ? task.subtasks : [];
      const next = normalizeTask(Object.assign({}, task || { id: AP.uid(), created: Date.now(), done: false }, {
        title: title.value, type: type.value, due: due.value, notes: notes.value.trim(),
        subtasks: subs.value.split('\n').map((s) => s.trim()).filter(Boolean)
          .map((s) => ({ title: s, done: !!(prevSubs.find((p) => p.title === s) || {}).done })),
      }));
      if (!next) { title.focus(); ui.toast(AP.t('taskTitleRequired')); return; }
      items = task ? items.map((x) => (x.id === task.id ? next : x)) : items.concat(next);
      editing = null;
      save();
      render();
    });
    setTimeout(() => title.focus(), 0);
    return f;
  }

  function row(task) {
    const li = el('li', 'ap-todo');
    li.classList.toggle('done', task.done);
    li.classList.toggle('overdue', !!task.due && new Date(task.due) < new Date());
    const line = el('div', 'ap-todo-row');
    const check = el('input');
    check.type = 'checkbox';
    check.checked = task.done;
    check.setAttribute('aria-label', task.title);
    check.addEventListener('change', () => { task.done = check.checked; save(); render(); });
    const meta = el('span', 'ap-todo-meta', AP.t(TYPE_LABEL[task.type]));
    const due = el('span', 'ap-todo-meta ap-todo-due', dueLabel(task.due));
    const actions = el('div', 'ap-todo-actions');
    const edit = ui.iconButton('edit', AP.t('editTask'));
    edit.addEventListener('click', () => { editing = task.id; render(); });
    const del = ui.iconButton('trash', AP.t('deleteTask'));
    del.classList.add('ap-btn-danger');
    del.addEventListener('click', () => { items = items.filter((x) => x.id !== task.id); save(); render(); });
    actions.append(edit, del);
    line.append(check, el('span', 'ap-todo-title', task.title), meta, due, actions);
    li.appendChild(line);
    if (task.notes) li.appendChild(el('p', 'ap-todo-notes', task.notes));
    if (task.subtasks.length) {
      const ul = el('ul', 'ap-subtasks');
      task.subtasks.forEach((s) => {
        const item = el('li', s.done ? 'done' : '');
        const label = el('label');
        const box = el('input');
        box.type = 'checkbox';
        box.checked = s.done;
        box.addEventListener('change', () => { s.done = box.checked; save(); render(); });
        label.append(box, el('span', '', s.title));
        item.appendChild(label);
        ul.appendChild(item);
      });
      li.appendChild(ul);
    }
    return li;
  }

  function render() {
    const panel = home.slot('ap-todo');
    if (!panel) return;
    const add = ui.iconButton('plus', AP.t('addTask'));
    add.addEventListener('click', () => { editing = ''; render(); });
    const open = items.filter((t) => !t.done).length;
    const collapsed = home.isCollapsed('ap-todo');
    panel.toggleAttribute('data-collapsed', collapsed);
    const head = home.header(Object.assign({ title: AP.t('todo'), badge: open || '', actions: [add] },
      home.collapsible('ap-todo', render)));
    const body = el('div', 'ap-panel-body');
    body.hidden = collapsed;
    if (editing === '') body.appendChild(form(null));
    if (!items.length && editing !== '') body.appendChild(el('p', 'ap-panel-msg', AP.t('noTasks')));
    const sorted = items.slice().sort((a, b) => (a.done - b.done) || ((a.due ? Date.parse(a.due) : Infinity) - (b.due ? Date.parse(b.due) : Infinity)) || a.created - b.created);
    if (sorted.length) {
      const ul = el('ul', 'ap-todo-list');
      for (const t of sorted) {
        if (editing !== t.id) { ul.appendChild(row(t)); continue; }
        const li = el('li', 'ap-todo');
        li.appendChild(form(t));
        ul.appendChild(li);
      }
      body.appendChild(ul);
    }
    panel.replaceChildren(head, body);
  }

  AP.features.register({
    id: 'todo',
    top: true,
    chrome: true,
    enabled: (page) => (page.S.ui.todo || page.demo) && !!document.getElementById('menitko'),
    async start() { editing = null; await Promise.all([load(), home.loadCollapsed()]); render(); window.dispatchEvent(new CustomEvent('ap:data', { detail: { source: 'todo' } })); },
    update() { if (!document.getElementById('ap-todo')) render(); },
    stop() { home.remove('ap-todo'); },
  });
})();
