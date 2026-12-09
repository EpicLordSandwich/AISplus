// AIS+ content script, part 9: diagnostics for bug reports.
// Output contains page structure only: every text node and every attribute value that could
// identify a person is replaced, so a dump can be shared without leaking personal data.
(function () {
  'use strict';
  const AP = self.AP;

  const KEEP_ATTRS = new Set(['id', 'class', 'type', 'role', 'name', 'for', 'colspan', 'rowspan', 'data-sysid', 'data-a', 'aria-expanded', 'aria-hidden', 'disabled', 'checked', 'selected', 'multiple', 'readonly']);
  const DROP_TAGS = new Set(['SCRIPT', 'NOSCRIPT', 'TEMPLATE', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'CANVAS']);
  const MAX_NODES = 6000;

  /** Keeps the path of a link with query values redacted; drops anything else. */
  function cleanHref(v) {
    try {
      const u = new URL(v, location.href);
      if (u.origin !== location.origin) return u.origin + '/…';
      return AP.text.redact(u.pathname + u.search.replace(/=([^&;]*)/g, (m, x) => (/^\d+$/.test(x) ? '=<n>' : x ? '=<v>' : '=')));
    } catch (_) { return '<href>'; }
  }

  function attrValue(name, value) {
    if (name === 'href' || name === 'action' || name === 'src') return cleanHref(value);
    if (name === 'id' || name === 'name' || name === 'for') return value.replace(/\d{4,}/g, '<n>');
    return value;
  }

  function serialize(root) {
    let count = 0;
    const out = [];
    const walk = (node, depth) => {
      if (count++ > MAX_NODES) return;
      if (node.nodeType === 3) {
        const len = node.nodeValue.trim().length;
        if (len) out.push('  '.repeat(depth) + '#text(' + len + ')');
        return;
      }
      if (node.nodeType !== 1) return;
      if (DROP_TAGS.has(node.tagName.toUpperCase())) { out.push('  '.repeat(depth) + '<' + node.tagName.toLowerCase() + ' …>'); return; }
      const attrs = [];
      for (const a of node.attributes) {
        if (a.name === 'style') { attrs.push('style'); continue; }
        if (a.name === 'href' || a.name === 'action' || a.name === 'src') { attrs.push(a.name + '="' + attrValue(a.name, a.value) + '"'); continue; }
        if (KEEP_ATTRS.has(a.name) || a.name.startsWith('data-ap')) attrs.push(a.name + '="' + attrValue(a.name, a.value) + '"');
        else if (a.name === 'value' || a.name === 'title' || a.name === 'alt' || a.name === 'placeholder') attrs.push(a.name);
      }
      out.push('  '.repeat(depth) + '<' + node.tagName.toLowerCase() + (attrs.length ? ' ' + attrs.join(' ') : '') + '>');
      for (const child of node.childNodes) walk(child, depth + 1);
    };
    walk(root, 0);
    if (count > MAX_NODES) out.push('… truncated');
    return out.join('\n');
  }

  function summary() {
    const p = AP.page;
    const css = [...document.styleSheets].map((s) => { try { return s.href ? cleanHref(s.href) : 'inline'; } catch (_) { return '?'; } });
    return {
      extension: chrome.runtime.getManifest().version,
      url: cleanHref(location.href),
      lang: document.documentElement.lang,
      viewport: innerWidth + 'x' + innerHeight,
      theme: p && p.computed ? p.computed.theme : '',
      mode: p && p.computed ? p.computed.mode : '',
      attrs: [...document.documentElement.attributes].filter((a) => a.name.startsWith('data-ap')).map((a) => a.name + '=' + a.value),
      stylesheets: css,
    };
  }

  async function dump() {
    const text = '# AIS+ diagnostics (structure only, no text content)\n' + JSON.stringify(summary(), null, 2) + '\n\n' + serialize(document.documentElement);
    AP.ui.toast(await AP.copyText(text) ? AP.t('dumped') : AP.t('copyFail'));
  }

  let picking = false;
  function pick() {
    if (picking) return;
    picking = true;
    AP.ui.toast(AP.t('pickHint'));
    let last = null;
    const mark = (target) => {
      if (last) last.removeAttribute('data-ap-picking');
      last = target && !target.closest('.ap-ui') ? target : null;
      if (last) last.setAttribute('data-ap-picking', '');
    };
    const over = (e) => mark(e.target);
    const stop = () => {
      picking = false;
      mark(null);
      document.removeEventListener('mouseover', over, true);
      document.removeEventListener('click', click, true);
      document.removeEventListener('keydown', key, true);
    };
    const click = async (e) => {
      if (e.target.closest('.ap-ui')) return;
      e.preventDefault();
      e.stopPropagation();
      const target = e.target;
      stop();
      const path = [];
      for (let n = target; n && n.nodeType === 1 && n !== document.documentElement; n = n.parentElement) {
        path.unshift(n.tagName.toLowerCase() + (n.id ? '#' + n.id.replace(/\d{4,}/g, '<n>') : '') + [...n.classList].map((c) => '.' + c).join(''));
      }
      const cs = getComputedStyle(target);
      const styles = ['display', 'position', 'color', 'background-color', 'border', 'font-family', 'font-size', 'padding', 'margin'].map((k) => k + ': ' + cs.getPropertyValue(k)).join('\n');
      const text = '# AIS+ element (structure only)\n' + path.join(' > ') + '\n\n' + styles + '\n\n' + serialize(target);
      AP.ui.toast(await AP.copyText(text) ? AP.t('picked') : AP.t('copyFail'));
    };
    const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); stop(); } };
    document.addEventListener('mouseover', over, true);
    document.addEventListener('click', click, true);
    document.addEventListener('keydown', key, true);
  }

  AP.devtools = { dump, pick, serialize };
})();
