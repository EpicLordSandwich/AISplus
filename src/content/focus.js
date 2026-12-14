// AIS+ Focus Mode: a local, reversible focus state shared across AIS page navigations.
(function () {
  'use strict';
  const AP = self.AP;
  const KEY = 'ui:focusMode';
  let state = { enabled: false, taskId: '' };

  function apply() {
    if (!AP.page || !AP.page.isTop) return;
    if (AP.page.setFocusMode) AP.page.setFocusMode(state.enabled);
    window.dispatchEvent(new CustomEvent('ap:focus', { detail: Object.assign({}, state) }));
  }

  async function load() {
    const r = await chrome.storage.local.get(KEY).catch(() => ({}));
    const raw = r[KEY] && typeof r[KEY] === 'object' ? r[KEY] : {};
    state = { enabled: raw.enabled === true, taskId: String(raw.taskId || '').slice(0, 40) };
    apply();
    return Object.assign({}, state);
  }

  async function set(enabled, taskId) {
    state = { enabled: !!enabled, taskId: String(taskId || state.taskId || '').slice(0, 40) };
    await chrome.storage.local.set({ [KEY]: state }).catch((e) => AP.debug('focus mode save', e));
    apply();
    return Object.assign({}, state);
  }

  AP.focusMode = {
    load,
    get: () => Object.assign({}, state),
    set,
    toggle: (taskId) => set(!state.enabled, taskId || state.taskId),
    selectTask: (taskId) => set(state.enabled, taskId),
  };

  load();
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[KEY]) return;
    const raw = changes[KEY].newValue && typeof changes[KEY].newValue === 'object' ? changes[KEY].newValue : {};
    state = { enabled: raw.enabled === true, taskId: String(raw.taskId || '').slice(0, 40) };
    apply();
  });
})();
