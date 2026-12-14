// AIS+ content script, part 8: timetable panel on the home page.
// Fetches the current week of rozvrhy_view.pl with the user's session and parses it locally.
(function () {
  'use strict';
  const AP = self.AP;
  const el = AP.el;
  const ui = AP.ui;
  const home = AP.home;
  const S_ = AP.schedule;

  const CACHE_KEY = 'cache:schedule';
  const REFRESH_MS = 30 * 60 * 1000;
  const DAYS = ['Po', 'Ut', 'St', 'Št', 'Pi'];

  let state = { html: '', url: '', time: 0, status: '', error: '', detail: '' };
  let model = null;
  let modelHtml = '';
  let timer = 0;
  let busy = false;
  let narrow = false;
  const mq = typeof matchMedia === 'function' ? matchMedia('(max-width: 760px)') : null;

  const page = () => AP.page;
  const groups = () => String(page().S.ui.scheduleGroups || '').split(',').map((x) => x.trim()).filter(Boolean);
  const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

  function urls() {
    const id = page().demo ? AP.demo.profile.id : AP.ownId();
    if (!id) return [];
    const r = S_.weekRange(new Date());
    return [S_.buildScheduleUrl(id, r.from, r.to, 'souhrn'), S_.buildScheduleUrl(id, r.from, r.to, 'konani')];
  }
  function fullUrl() { return state.url || urls()[0] || '/auth/katalog/rozvrhy_view.pl'; }

  function parsed() {
    if (!state.html) return null;
    if (modelHtml !== state.html) { model = S_.parseSchedule(state.html, state.url); modelHtml = state.html; }
    return model;
  }

  /* ---------- list view ---------- */
  function eventRow(ev, mark, compact) {
    const row = el('div', 'ap-sched-event ap-sched-' + ev.type);
    if (mark) row.classList.add('ap-sched-' + mark);
    row.appendChild(el('span', 'ap-sched-time', ev.start + '–' + ev.end));
    row.appendChild(el('span', 'ap-sched-type', AP.t(ev.type === 'pred' ? 'lecture' : 'seminar')));
    const subj = el(ev.url ? 'a' : 'span', 'ap-sched-subject', ev.subject);
    if (ev.url) subj.href = ev.url;
    row.appendChild(subj);
    const where = el('span', 'ap-sched-where');
    if (ev.room) {
      const room = el(ev.roomUrl ? 'a' : 'span', '', ev.room);
      if (ev.roomUrl) room.href = ev.roomUrl;
      where.appendChild(room);
    }
    if (!compact && ev.group) where.append(' · ' + ev.group);
    if (!compact && ev.teacher) where.append(' · ' + ev.teacher);
    row.appendChild(where);
    const notes = (ev.noteRefs || []).map((n) => (model && model.notes[n]) || '').filter(Boolean);
    if (notes.length) row.title = notes.join('\n');
    return row;
  }

  function dayList(date, data, nowMin, compact, emptyText) {
    const wrap = el('div', 'ap-sched-list');
    const g = groups();
    const events = data.events
      .filter((ev) => S_.isEventActive(ev, data.notes, date, g) && S_.isGroupSelected(ev, data.notes, g))
      .sort((a, b) => a.start.localeCompare(b.start) || a.subject.localeCompare(b.subject));
    if (!events.length) { wrap.appendChild(el('p', 'ap-panel-msg', emptyText)); return wrap; }
    const variants = new Map();
    for (const ev of events) {
      const k = [ev.subjectId || ev.subject, ev.start, ev.end, ev.type].join('|');
      if (!variants.has(k)) variants.set(k, []);
      variants.get(k).push(ev);
    }
    let nextMarked = false;
    for (const list of variants.values()) {
      const first = list[0];
      let mark = '';
      if (nowMin != null && toMin(first.start) <= nowMin && nowMin < toMin(first.end)) mark = 'now';
      else if (nowMin != null && !nextMarked && toMin(first.start) > nowMin) { mark = 'next'; nextMarked = true; }
      wrap.appendChild(eventRow(first, mark, compact));
      if (list.length > 1 && !compact) {
        const more = el('details', 'ap-sched-more');
        more.appendChild(el('summary', '', AP.t('moreVariants') + (list.length - 1)));
        for (const ev of list.slice(1)) more.appendChild(eventRow(ev, '', false));
        wrap.appendChild(more);
      }
    }
    return wrap;
  }

  function weekView(data, today) {
    const week = el('div', 'ap-sched-week');
    const monday = S_.weekRange(today).monday;
    DAYS.forEach((day, i) => {
      const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      const col = el('div', 'ap-sched-day');
      if (date.toDateString() === today.toDateString()) col.classList.add('today');
      col.appendChild(el('h3', 'ap-sched-dayname', day + ' ' + date.getDate() + '. ' + (date.getMonth() + 1) + '.'));
      col.appendChild(dayList(date, data, null, true, AP.t('freeDay')));
      week.appendChild(col);
    });
    return week;
  }

  /* ---------- grid view ---------- */
  function gridView(data, today) {
    const grid = S_.renderScheduleGrid(data, { today, selected: groups() });
    const scroll = el('div', 'ap-grid-scroll');
    const table = el('div', 'ap-grid');
    const axis = el('div', 'ap-grid-axis');
    axis.appendChild(el('div'));
    for (const h of grid.hours) axis.appendChild(el('div', 'ap-grid-hour' + (h.current ? ' current' : ''), h.label));
    table.appendChild(axis);
    for (const d of grid.days) {
      const row = el('div', 'ap-grid-row' + (d.isToday ? ' today' : ''));
      row.appendChild(el('div', 'ap-grid-dayname', d.day));
      const track = el('div', 'ap-grid-track');
      track.style.setProperty('--lanes', String(d.laneCount));
      if (d.isToday && grid.nowCol >= 0 && grid.nowCol <= 132) {
        const now = el('div', 'ap-grid-now');
        now.style.setProperty('--col', String(grid.nowCol));
        track.appendChild(now);
      }
      for (const c of d.cards) {
        const card = el('div', 'ap-grid-card ap-sched-' + c.type + (c.selected ? '' : ' dimmed'));
        card.style.setProperty('--col', String(c.col));
        card.style.setProperty('--span', String(c.span));
        card.style.setProperty('--row', String(c.lane));
        card.title = [c.start + '–' + c.end, c.subject, c.room, c.group, c.teacher, c.note].filter(Boolean).join('\n');
        const subj = el(c.url ? 'a' : 'span', '', c.subject);
        if (c.url) subj.href = c.url;
        card.append(subj, el('span', 'ap-grid-room', [c.room, c.group].filter(Boolean).join(' · ')), el('span', 'ap-grid-teacher', c.teacher));
        if (c.more) card.appendChild(el('span', 'ap-grid-more', '+' + c.more));
        track.appendChild(card);
      }
      row.appendChild(track);
      table.appendChild(row);
    }
    scroll.appendChild(table);
    return scroll;
  }

  /* ---------- panel ---------- */
  function setUi(patch) {
    page().saveSettings({ ui: Object.assign({}, page().S.ui, patch) });
  }
  function segmented(options, value, onPick) {
    const seg = el('div', 'ap-seg');
    for (const [id, label] of options) {
      const b = el('button', '', label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(id === value));
      b.addEventListener('click', () => onPick(id));
      seg.appendChild(b);
    }
    return seg;
  }

  function render() {
    const panel = home.slot('ap-schedule');
    if (!panel) return;
    const S = page().S;
    const format = narrow ? 'compact' : S.ui.scheduleFormat;
    const formatSeg = narrow ? null : segmented([['compact', AP.t('overview')], ['grid', AP.t('weekGrid')]], format, (v) => setUi({ scheduleFormat: v }));
    const collapsed = home.isCollapsed('ap-schedule');
    panel.toggleAttribute('data-collapsed', collapsed);
    const head = home.header(Object.assign({ title: AP.t('schedule'), href: fullUrl(), status: state.status,
      extra: formatSeg, onRefresh: () => refresh() }, home.collapsible('ap-schedule', render)));
    const body = el('div', 'ap-panel-body');
    body.hidden = collapsed;
    const nodes = [head];
    if (format === 'compact') {
      const tabs = el('div', 'ap-sched-tabs');
      tabs.appendChild(segmented([['today', AP.t('today')], ['tomorrow', AP.t('tomorrow')], ['week', AP.t('week')]], S.ui.scheduleDay, (v) => setUi({ scheduleDay: v })));
      nodes.push(tabs);
    }
    nodes.push(body);
    const data = parsed();
    if (state.error) {
      body.appendChild(el('p', 'ap-panel-msg ap-error', state.error));
      if (state.detail) body.appendChild(el('p', 'ap-panel-msg', state.detail));
    } else if (!data) {
      const sk = el('div', 'ap-skeleton');
      for (let i = 0; i < 3; i++) sk.appendChild(el('span'));
      body.appendChild(sk);
    } else {
      const today = new Date();
      if (format === 'grid') body.appendChild(gridView(data, today));
      else if (S.ui.scheduleDay === 'week') body.appendChild(weekView(data, today));
      else {
        const date = new Date(today);
        const tomorrow = S.ui.scheduleDay === 'tomorrow';
        if (tomorrow) date.setDate(date.getDate() + 1);
        body.appendChild(dayList(date, data, tomorrow ? null : today.getHours() * 60 + today.getMinutes(), false, AP.t(tomorrow ? 'noClassTomorrow' : 'noClassToday')));
      }
    }
    const foot = el('div', 'ap-panel-foot');
    const full = el('a', '', AP.t('fullSchedule'));
    full.href = fullUrl();
    foot.append(full, el('span', 'ap-spacer'));
    if (data && data.events.length) {
      const monday = S_.weekRange(new Date()).monday;
      for (const [fmt, mime, label] of [['csv', 'text/csv;charset=utf-8', 'CSV'], ['ics', 'text/calendar;charset=utf-8', 'ICS']]) {
        const b = el('button', 'ap-btn', label);
        b.type = 'button';
        b.title = (AP.lang() === 'en' ? 'Export this week as ' : 'Exportovať tento týždeň ako ') + label;
        b.addEventListener('click', () => {
          const text = fmt === 'csv' ? '﻿' + S_.eventsToCsv(data, monday, groups()) : S_.eventsToIcs(data, monday, groups());
          ui.toast(ui.download('rozvrh-' + S_.fmtDate(monday) + '.' + fmt, text, mime) ? AP.t('exported') : AP.t('exportFail'));
        });
        foot.appendChild(b);
      }
    }
    nodes.push(foot);
    panel.replaceChildren(...nodes);
  }

  async function refresh(options) {
    const silent = !!(options && options.silent);
    const draw = () => { if (!silent || document.getElementById('ap-schedule')) render(); };
    if (busy) return;
    if (page().demo) {
      state = { html: AP.demo.scheduleHtml(), url: AP.demo.scheduleUrl(Date.now()), time: Date.now(), status: 'demo', error: '', detail: '' };
      draw();
      window.dispatchEvent(new CustomEvent('ap:data', { detail: { source: 'schedule' } }));
      return;
    }
    const list = urls();
    if (!list.length) {
      state = Object.assign({}, state, { error: AP.t('noStudentId'), detail: AP.t('checkLogin') });
      draw();
      window.dispatchEvent(new CustomEvent('ap:data', { detail: { source: 'schedule' } }));
      return;
    }
    busy = true;
    state = Object.assign({}, state, { status: AP.t('updating'), error: '', detail: '' });
    draw();
    const problems = [];
    for (const url of list) {
      try {
        const res = await home.fetchPage(url);
        if (!S_.isScheduleHtml(res.html)) { problems.push(home.looksLikeLogin(res.html) ? 'login' : 'no timetable'); continue; }
        state = { html: res.html, url: res.url, time: Date.now(), status: AP.t('updatedAt') + ui.time(Date.now()), error: '', detail: '' };
        chrome.storage.local.set({ [CACHE_KEY]: { html: res.html, url: res.url, time: state.time } }).catch((e) => AP.debug('schedule cache', e));
        await rememberScheduleRevision();
        busy = false;
        draw();
        window.dispatchEvent(new CustomEvent('ap:data', { detail: { source: 'schedule' } }));
        return;
      } catch (e) { problems.push(e && e.name === 'AbortError' ? 'timeout' : 'network'); }
    }
    busy = false;
    state = Object.assign({}, state, { status: '', error: AP.t('schedError'), detail: problems.join(', ') });
    draw();
    window.dispatchEvent(new CustomEvent('ap:data', { detail: { source: 'schedule' } }));
  }

  async function rememberScheduleRevision() {
    const data = parsed();
    if (!data) return;
    const range = S_.weekRange(new Date());
    const week = range.from + ':' + range.to;
    const signature = JSON.stringify({
      week,
      events: data.events.map((ev) => [ev.day, ev.start, ev.end, ev.subject, ev.room, ev.group, ev.teacher]),
    });
    const key = 'notice:schedule-signature';
    try {
      const stored = await chrome.storage.local.get([key, 'notice:schedule-change']);
      let previous = null;
      try { previous = JSON.parse(stored[key] || 'null'); } catch (_) { /* older signature format */ }
      // A new teaching week naturally has a different timetable. Only notify about changes
      // within the same week, so Monday's normal rollover is not reported as an edit.
      if (previous && previous.week === week && stored[key] !== signature) {
        await chrome.storage.local.set({ 'notice:schedule-change': { at: Date.now(), signature, summary: 'Rozvrh sa zmenil. Skontroluj nové hodiny.' } });
      }
      if (stored[key] !== signature) await chrome.storage.local.set({ [key]: signature });
    } catch (e) { AP.debug('schedule revision', e); }
  }

  async function loadCache() {
    if (!page().demo) {
      const r = await chrome.storage.local.get(CACHE_KEY).catch(() => ({}));
      const cached = r[CACHE_KEY];
      if (cached && cached.html && S_.isScheduleHtml(cached.html)) {
        state = { html: cached.html, url: cached.url || '', time: cached.time || 0, status: AP.t('fromCache'), error: '', detail: '' };
        model = null;
        modelHtml = '';
        // Seed the revision from cached AIS data before refreshing it. A first load should not
        // create a change alert; a later real difference should.
        await rememberScheduleRevision();
      }
    }
    return snapshot();
  }
  function snapshot() {
    const data = parsed();
    return { model: data, events: data ? data.events.slice() : [], time: state.time, error: state.error, demo: page().demo };
  }
  const onNarrow = (e) => { narrow = e.matches; render(); };
  AP.schedulePanel = { refresh, loadCache, fullUrl, events: () => (parsed() ? parsed().events.slice() : []), snapshot };

  AP.features.register({
    id: 'schedule',
    top: true,
    chrome: true,
    enabled: (p) => (p.S.ui.schedule || p.demo) && !!document.getElementById('menitko'),
    async start(p) {
      state = { html: '', url: '', time: 0, status: '', error: '', detail: '' };
      await home.loadCollapsed();
      narrow = !!(mq && mq.matches);
      if (mq) mq.addEventListener('change', onNarrow);
      await loadCache();
      render();
      if (p.demo || Date.now() - state.time > REFRESH_MS || S_.weekRange(new Date(state.time)).from !== S_.weekRange(new Date()).from) refresh();
      timer = setInterval(() => { if (!document.hidden) refresh(); }, REFRESH_MS);
    },
    update() { if (document.getElementById('ap-schedule')) render(); else render(); },
    stop() { clearInterval(timer); if (mq) mq.removeEventListener('change', onNarrow); home.remove('ap-schedule'); },
  });
})();
