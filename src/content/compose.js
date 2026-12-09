// AIS+ content script: the user's own header and footer (greeting, signature) in an AIS mail.
// AIS writes mail in a plain textarea (form "formular", field "Data"). A new message starts
// empty. A reply or a forward (nova_zprava.pl?fid=…) starts with two empty lines, then the line
// naming the original's date and sender, then the original quoted with "> ". The greeting and
// signature (the header and footer the user wrote in the settings) go into the empty part above that; anything else (a draft, a form AIS put back after
// an error) already holds the user's own text and is left alone.
(function () {
  'use strict';
  const AP = self.AP;

  const body = () => document.querySelector('form[name="formular"] textarea[name="Data"]');
  const isCompose = () => /\/posta\//.test(location.pathname) && !!body() && !!document.querySelector('form[name="formular"] input[name="Subject"]');
  const wanted = (c) => !!(c.greeting.trim() || c.signature.trim());

  /** What the body holds: 'new' (empty), 'reply' (only AIS's quote under empty lines) or null. */
  function kind(value) {
    if (!value.trim()) return 'new';
    const rest = value.replace(/^\s*\n/, '');
    // The attribution line, then the first quoted line.
    // The attribution line (it holds the sender's <address>, so any characters), then a quoted line.
    return /^[^\n]+\n>/.test(rest) ? 'reply' : null;
  }

  function fill(page) {
    const ta = body();
    if (!ta || ta.dataset.apComposed) return;
    ta.dataset.apComposed = '1';   // once per page: never again after the user starts typing
    const c = page.S.compose;
    const k = kind(ta.value);
    if (!k || (k === 'new' ? !c.onNew : !c.onReply)) return;
    const greeting = c.greeting.trim();
    const signature = c.signature.replace(/\s+$/, '');
    const before = greeting ? greeting + '\n\n' : '';
    const after = signature ? '\n\n' + signature : '';
    const quote = k === 'reply' ? '\n\n' + ta.value.replace(/^\s*\n/, '') : '';
    ta.value = before + after + quote;
    // The caret waits between the two, without taking the focus from wherever AIS put it.
    ta.setSelectionRange(before.length, before.length);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }

  AP.features.register({
    id: 'compose',
    enabled: (page) => isCompose() && wanted(page.S.compose),
    start(page) { fill(page); },
    update(page) { fill(page); },
  });
  AP.compose = { kind };
})();
