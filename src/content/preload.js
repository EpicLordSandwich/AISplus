// AIS+ content script: warms up the document server in the background.
// The document server's page is slow to build, so while AIS+ is on the pages that link to it ask
// the browser to prerender it. That is the browser's own speculation rules mechanism: it loads the
// page quietly with the user's session and swaps it in when they click, so opening the documents
// is instant. It is rules for the browser, not a fetch of ours, so a browser that cannot do it
// (or has "preload pages" switched off), or a page whose policy forbids the inline rules, simply
// ignores them and the link works as it always did.
(function () {
  'use strict';
  const AP = self.AP;
  const ID = 'ap-preload';
  const RULES = {
    prerender: [
      // Explicitly warm the document-server landing page requested by the user.
      { urls: ['/auth/dok_server/index.pl?lang=sk'], eagerness: 'immediate' },
      // Also prerender other document-server links encountered in AIS.
      { where: { href_matches: { pathname: '/auth/dok_server/*', search: '*' } }, eagerness: 'immediate' },
    ],
  };

  const supported = () => typeof HTMLScriptElement !== 'undefined' && typeof HTMLScriptElement.supports === 'function' && HTMLScriptElement.supports('speculationrules');
  // Not on the documents themselves (nothing to warm up) and not while this page is itself only
  // being prerendered.
  const wanted = (page) => !page.login && !document.prerendering && !/\/dok_server\//.test(page.path) && supported();

  function add() {
    if (document.getElementById(ID)) return;
    const s = document.createElement('script');
    s.type = 'speculationrules';
    s.id = ID;
    s.textContent = JSON.stringify(RULES);
    (document.head || document.documentElement).appendChild(s);
  }
  function remove() {
    const s = document.getElementById(ID);
    if (s) s.remove();
  }

  AP.features.register({
    id: 'preload',
    top: true,
    enabled: wanted,
    start() { add(); },
    update() { add(); },
    stop() { remove(); },
  });
})();
