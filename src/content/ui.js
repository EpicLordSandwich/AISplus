// AIS+ content script, part 2: small UI helpers (toast, prompt, icons, navigation).
(function () {
  'use strict';
  const AP = self.AP;
  const el = AP.el;

  /* ---------- toast ---------- */
  let toastTimer = 0;
  function toast(message, ms) {
    if (!document.body) return;
    let node = document.getElementById('ap-toast');
    if (!node) {
      node = el('div', 'ap-ui');
      node.id = 'ap-toast';
      node.setAttribute('role', 'status');
      node.setAttribute('aria-live', 'polite');
      document.body.appendChild(node);
    }
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('show'), ms || 2400);
  }

  /* ---------- prompt dialog (replaces window.prompt) ----------
     Takes one field, or several when passed a list of { label, value, key }. With a list it
     resolves to an object keyed by `key`, and to null if the first field is left empty. */
  function prompt(label, value) {
    const fields = Array.isArray(label) ? label : [{ label, value, key: 'value' }];
    return new Promise((resolve) => {
      const overlay = el('div', 'ap-ui');
      overlay.id = 'ap-dialog';
      const card = el('form', 'ap-dialog-card');
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-modal', 'true');
      const inputs = fields.map((f, i) => {
        const id = 'ap-dialog-input-' + i;
        const lab = el('label', '', f.label);
        lab.htmlFor = id;
        const input = el('input', 'ap-input');
        input.id = id;
        input.type = 'text';
        input.value = f.value || '';
        card.append(lab, input);
        return input;
      });
      const input = inputs[0];
      const actions = el('div', 'ap-dialog-actions');
      const cancel = el('button', 'ap-btn', AP.t('cancel'));
      cancel.type = 'button';
      const ok = el('button', 'ap-btn ap-btn-primary', AP.t('ok'));
      ok.type = 'submit';
      actions.append(cancel, ok);
      card.append(actions);
      overlay.appendChild(card);
      const previous = document.activeElement;
      let done = false;
      const finish = (result) => {
        if (done) return;
        done = true;
        overlay.remove();
        document.removeEventListener('keydown', onKey, true);
        if (previous && previous.focus) previous.focus();
        resolve(result);
      };
      const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(null); } };
      card.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!input.value.trim()) return finish(null);
        if (!Array.isArray(label)) return finish(input.value.trim());
        const out = {};
        fields.forEach((f, i) => { out[f.key] = inputs[i].value.trim(); });
        finish(out);
      });
      cancel.addEventListener('click', () => finish(null));
      overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) finish(null); });
      document.addEventListener('keydown', onKey, true);
      document.body.appendChild(overlay);
      input.focus();
      input.select();
    });
  }

  /* ---------- icons ---------- */
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const PATHS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  };
  /** Builds an inline SVG icon from trusted constant paths. */
  function icon(name, label) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const markup = PATHS[name] || AP.ICONS[name] || AP.ICONS.link;
    const parsed = new DOMParser().parseFromString('<svg xmlns="' + SVG_NS + '">' + markup + '</svg>', 'image/svg+xml');
    for (const child of [...parsed.documentElement.childNodes]) svg.appendChild(document.importNode(child, true));
    if (label) { svg.setAttribute('aria-label', label); svg.removeAttribute('aria-hidden'); }
    return svg;
  }
  function iconButton(name, label, className) {
    const b = el('button', className || 'ap-icon-btn');
    b.type = 'button';
    b.title = label;
    b.setAttribute('aria-label', label);
    b.appendChild(icon(name));
    return b;
  }

  /* ---------- navigation ---------- */
  const RECENT_KEY = 'ap:recent';
  function recent() {
    try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch (_) { return []; }
  }
  function rememberRecent(href) {
    try { localStorage.setItem(RECENT_KEY, JSON.stringify([href].concat(recent().filter((h) => h !== href)).slice(0, 8))); } catch (e) { AP.debug('recent', e); }
  }
  function sameOrigin(href) {
    try { return new URL(href, location.href).origin === location.origin; } catch (_) { return false; }
  }
  function navigate(href) {
    let u;
    try { u = new URL(href, location.href); } catch (_) { return; }
    if (!/^https?:$/.test(u.protocol)) return;
    rememberRecent(u.href);
    if (u.origin === location.origin) location.href = u.href;
    else window.open(u.href, '_blank', 'noopener');
  }
  function openSettings() {
    try { chrome.runtime.sendMessage({ type: 'open-options' }); } catch (e) { AP.debug('open options', e); }
  }

  function download(name, text, mime) {
    try {
      const a = el('a');
      a.href = URL.createObjectURL(new Blob([text], { type: mime }));
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      return true;
    } catch (e) { AP.debug('download', e); return false; }
  }

  const time = (ms) => new Date(ms).toLocaleTimeString(AP.lang() === 'en' ? 'en-GB' : 'sk-SK', { hour: '2-digit', minute: '2-digit' });

  AP.ui = { toast, prompt, icon, iconButton, recent, rememberRecent, sameOrigin, navigate, openSettings, download, time };
})();
