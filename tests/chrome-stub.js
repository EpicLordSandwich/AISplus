// Minimal chrome.* stand-in for running the extension's scripts on a file:// fixture.
(() => {
  const data = window.__AP_STORE__ || {};
  // The settings page greets a first visit with a welcome and a tour. Tests of other things start
  // as a returning user; a test of the welcome itself sets __AP_ONBOARDING__.
  if (!window.__AP_ONBOARDING__) { data.local = data.local || {}; if (!('ap:onboarding' in data.local)) data.local['ap:onboarding'] = { done: true }; }
  const listeners = [];
  const area = (name) => ({
    async get(keys) {
      if (keys == null) return JSON.parse(JSON.stringify(data[name] || {}));
      const list = Array.isArray(keys) ? keys : typeof keys === 'string' ? [keys] : Object.keys(keys);
      const out = {};
      for (const k of list) if (data[name] && k in data[name]) out[k] = JSON.parse(JSON.stringify(data[name][k]));
      return out;
    },
    async set(items) {
      data[name] = data[name] || {};
      const changes = {};
      for (const [k, v] of Object.entries(items)) { changes[k] = { oldValue: data[name][k], newValue: v }; data[name][k] = JSON.parse(JSON.stringify(v)); }
      for (const l of listeners) l(changes, name);
    },
    // Like Chrome, removing a stored key reports the change (an oldValue without a newValue).
    async remove(keys) {
      const changes = {};
      for (const k of [].concat(keys)) if (data[name] && k in data[name]) { changes[k] = { oldValue: data[name][k] }; delete data[name][k]; }
      if (Object.keys(changes).length) for (const l of listeners) l(changes, name);
    },
  });
  window.chrome = {
    storage: { local: area('local'), sync: area('sync'), onChanged: { addListener: (f) => listeners.push(f) } },
    runtime: {
      id: 'test', getURL: (p) => '../../' + p, getManifest: () => ({ version: '2.0.0', version_name: '2.0.0-beta.2' }),
      onMessage: { addListener() {} }, sendMessage: async () => undefined, openOptionsPage() {},
    },
  };
})();
