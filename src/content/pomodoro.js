// AIS+ content script: the pomodoro panel.
//
// AIS is a multi-page application, so the content script is torn down and rebuilt on every click.
// A timer counting down in a variable would therefore reset itself constantly. What is stored is
// the moment the current phase ends, as an absolute time, and the display is worked out from it;
// a paused timer stores what is left instead. The ticking is only repainting, never the clock.
(function () {
  'use strict';
  const AP = self.AP;
  const el = AP.el;
  const home = AP.home;
  const ui = AP.ui;

  const KEY = 'ui:pomodoro';
  const PHASES = { work: 'pomodoroWork', brk: 'pomodoroBreak' };

  // { phase: 'work' | 'brk', endsAt: ms | 0, left: ms, done: n }
  let state = { phase: 'work', endsAt: 0, left: 0, done: 0 };
  let timer = 0;

  const minutes = (S, phase) => (phase === 'work' ? S.pomodoro.work : S.pomodoro.brk) * 60000;
  const running = () => state.endsAt > 0;
  const remaining = () => (running() ? Math.max(0, state.endsAt - Date.now()) : state.left);

  function clock(ms) {
    const total = Math.ceil(ms / 1000);
    return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
  }

  const save = () => chrome.storage.local.set({ [KEY]: state }).catch((e) => AP.debug('pomodoro save', e));

  function reset(S, phase) {
    state = { phase: phase || state.phase, endsAt: 0, left: minutes(S, phase || state.phase), done: state.done };
    save();
    render();
  }

  /* The phase that just ended rolls into the other one, stopped, so nothing starts running while
     nobody is looking: coming back to a page hours later should not show a break half over. */
  function finish(S) {
    const next = state.phase === 'work' ? 'brk' : 'work';
    const done = state.done + (state.phase === 'work' ? 1 : 0);
    state = { phase: next, endsAt: 0, left: minutes(S, next), done };
    save();
    render();
    ui.toast(AP.t(state.phase === 'brk' ? 'pomodoroWorkOver' : 'pomodoroBreakOver'));
  }

  function tick() {
    const page = AP.page;
    if (!page || !running()) return;
    if (remaining() > 0) { paint(); return; }
    finish(page.S);
  }

  function start(S) {
    state.endsAt = Date.now() + (state.left || minutes(S, state.phase));
    state.left = 0;
    save();
    render();
  }

  function pause() {
    state.left = remaining();
    state.endsAt = 0;
    save();
    render();
  }

  /** Repaints only the digits, so the panel is not rebuilt once a second. */
  function paint() {
    const value = clock(remaining());
    const out = document.getElementById('ap-pomo-clock');
    const focusOut = document.getElementById('ap-focus-clock');
    if (out) out.textContent = value;
    if (focusOut) focusOut.textContent = value;
  }

  AP.pomodoroPanel = {
    running, remaining, clock: () => clock(remaining()),
    toggle: () => (running() ? pause() : start(AP.page.S)),
  };

  function render() {
    const panel = home.slot('ap-pomodoro');
    if (!panel) return;
    const S = AP.page.S;
    if (!state.left && !running()) state.left = minutes(S, state.phase);
    const collapsed = home.isCollapsed('ap-pomodoro');
    panel.toggleAttribute('data-collapsed', collapsed);
    panel.toggleAttribute('data-phase', true);
    panel.setAttribute('data-phase', state.phase);

    const head = home.header(Object.assign({
      title: AP.t('pomodoro'),
      badge: state.done || '',
      status: AP.t(PHASES[state.phase]),
    }, home.collapsible('ap-pomodoro', render)));

    const body = el('div', 'ap-panel-body ap-pomo');
    body.hidden = collapsed;

    const out = el('p', 'ap-pomo-clock', clock(remaining()));
    out.id = 'ap-pomo-clock';
    out.setAttribute('role', 'timer');
    out.setAttribute('aria-live', 'off');

    const row = el('div', 'ap-pomo-actions');
    const go = el('button', 'ap-btn ap-btn-primary', AP.t(running() ? 'pomodoroPause' : 'pomodoroStart'));
    go.type = 'button';
    go.addEventListener('click', () => (running() ? pause() : start(S)));
    const again = el('button', 'ap-btn', AP.t('pomodoroReset'));
    again.type = 'button';
    again.addEventListener('click', () => reset(S));
    const swap = el('button', 'ap-btn', AP.t(state.phase === 'work' ? 'pomodoroToBreak' : 'pomodoroToWork'));
    swap.type = 'button';
    swap.addEventListener('click', () => reset(S, state.phase === 'work' ? 'brk' : 'work'));
    row.append(go, again, swap);

    body.append(out, row);
    panel.replaceChildren(head, body);
  }

  AP.features.register({
    id: 'pomodoro',
    top: true,
    chrome: true,
    enabled: (page) => (page.S.ui.pomodoro || page.demo) && !!document.getElementById('menitko'),
    async start(page) {
      const r = await chrome.storage.local.get(KEY).catch(() => ({}));
      const saved = r[KEY];
      state = saved && typeof saved === 'object'
        ? {
          phase: saved.phase === 'brk' ? 'brk' : 'work',
          endsAt: Number(saved.endsAt) || 0,
          left: Number(saved.left) || 0,
          done: Number(saved.done) || 0,
        }
        : { phase: 'work', endsAt: 0, left: 0, done: 0 };
      // A phase that ran out while the tab was closed is settled before anything is drawn.
      if (running() && remaining() <= 0) finish(page.S);
      await home.loadCollapsed();
      render();
      window.dispatchEvent(new CustomEvent('ap:data', { detail: { source: 'pomodoro' } }));
      clearInterval(timer);
      timer = setInterval(tick, 1000);
    },
    update() { if (!document.getElementById('ap-pomodoro')) render(); },
    stop() { clearInterval(timer); timer = 0; home.remove('ap-pomodoro'); },
  });
})();
