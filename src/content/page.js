// AIS+ content script, part 1: page state, settings application and the feature registry.
// Runs at document_start in every frame. Attributes on <html> drive all CSS:
//   data-ap          restyle AIS (absent = AIS keeps its own look)
//   data-ap-ui       AIS+ features and their own UI are active
//   data-ap-theme, data-ap-mode, data-ap-skin, data-ap-skip, data-ap-v-<component>, …
//   data-ap-bg        a custom background image is active (general themes and glass fun themes;
//                     one picture per mode, the palette follows the picture's contrast)
//   data-ap-bg-glass  with that background, cards and panels let it show through
//   data-ap-glass     blur budget for glass themes (low/medium/high), picked from the machine
(function () {
  'use strict';
  const AP = self.AP;
  const root = document.documentElement;
  const isTop = window.top === window;
  const BOOT_KEY = 'ap:boot';
  const THEME_PREVIEW_KEY = 'ap:theme-preview';
  let focusActive = false;

  function pagePath() {
    try { if (!isTop && window.top.location.origin === location.origin) return window.top.location.pathname; } catch (_) { /* cross-origin parent */ }
    return location.pathname;
  }

  const page = {
    isTop,
    path: pagePath(),
    S: AP.normalize(null),
    profile: AP.normalizeProfile(null),
    themePreview: null,
    previewMode: null,
    componentPreview: null,
    profilePreview: null,
    computed: null,
    ready: false,
    get demo() { return !!this.profile.demo; },
    /** AIS+ is switched off for this page (main switch or per-page). */
    get disabled() { return !this.S.enabled || this.S.disabledPages.includes(this.path); },
    get login() { return AP.text.isLoginPage(this.path) || (AP.text.isAuthPage(this.path) && !this.signedIn); },
    get restyle() { return !this.disabled && !(this.computed && this.computed.skinless); },
    get features() { return !this.disabled && !this.login; },
    /** AIS marks the header of a signed-in session with data-a="1" (and "0" when signed out).
        When the flag is there it decides; while the header is not parsed yet (document_start) or
        a page renders it without the flag, the /auth/ path is the fallback, so a signed-in page
        does not first paint as a login page and then flip. */
    get signedIn() {
      if (!AP.text.isAisHost(location.hostname)) return true;
      const info = document.querySelector('#header .info[data-a]');
      if (info) return info.getAttribute('data-a') === '1';
      return AP.text.isAuthPage(this.path);
    },
    /** Retro themes replace the AIS header and want no AIS+ UI of our own on the page. */
    get bare() { return !!(this.computed && this.computed.retro); },
    setFocusMode(enabled) {
      if (!isTop) return false;
      focusActive = !!enabled && !!document.getElementById('menitko');
      setAttr('data-ap-focus', focusActive ? '' : null);
      return focusActive;
    },
  };
  AP.page = page;

  /* ---------- applying settings to <html> ---------- */
  let userStyle = null;
  const VAR_NAMES = new Set();

  function setAttr(name, value) {
    if (value === null || value === undefined || value === false) { if (root.hasAttribute(name)) root.removeAttribute(name); }
    else if (root.getAttribute(name) !== String(value)) root.setAttribute(name, String(value));
  }

  function setUserCss(css) {
    if (!css) { if (userStyle) userStyle.textContent = ''; return; }
    if (!userStyle || !userStyle.isConnected) {
      userStyle = document.createElement('style');
      userStyle.id = 'ap-user-css';
      (document.head || root).appendChild(userStyle);
    }
    if (userStyle.textContent !== css) userStyle.textContent = css;
  }

  /** Pure description of the <html> state for the given settings, cached for the next page load. */
  function describe(S, profile, computed, path) {
    const disabled = !S.enabled || S.disabledPages.includes(path);
    if (disabled) return { attrs: {}, vars: {}, css: '' };
    const restyle = !computed.skinless;
    const state = AP.pageState(S, computed);
    const v = computed.vars;
    const headerBg = state.variants.header === 'accent' ? v['--accent'] : state.variants.header === 'line' ? v['--bg'] : v['--bg-0'];
    const attrs = {
      'data-ap': restyle ? '' : null,
      'data-ap-ui': page.login ? null : '',
      'data-ap-theme': computed.theme,
      'data-ap-mode': computed.mode,
      'data-ap-skin': computed.skinless ? 'none' : null,
      'data-ap-retro': computed.retro ? '' : null,
      'data-ap-skip': state.skip.length ? state.skip.join(' ') : null,
      // Len zábavné témy majú vlastný kurzor a len keď si ho používateľ zapol: pri bežnej téme
      // by nemal čo kresliť a nikomu ho nenútime.
      'data-ap-cursor': restyle && computed.fun && S.ui.funCursor ? '' : null,
      'data-ap-logo': restyle && S.ui.aisLogo ? '' : null,
      'data-ap-logo-invert': restyle && S.ui.aisLogo && !S.logo && AP.luminance(headerBg) < 0.3 ? '' : null,
      'data-ap-hide-operinfo': S.ui.hideOperinfo ? '' : null,
      'data-ap-hide-crumb-buttons': S.ui.hideCrumbButtons ? '' : null,
      'data-ap-notices': S.ui.noticesVisibility !== 'show' ? S.ui.noticesVisibility : null,
      'data-ap-notices-hidden': S.ui.hiddenNoticeTypes && S.ui.hiddenNoticeTypes.length ? S.ui.hiddenNoticeTypes.join(' ') : null,
      'data-ap-layout': S.ui.layout,
      'data-ap-focus': focusActive ? '' : null,
      'data-ap-badge-override': S.ui.badgeColor !== 'off' ? '' : null,
      'data-ap-cb': computed.colorblind !== 'off' ? computed.colorblind : null,
      'data-ap-avatar': profile.demo ? 'custom' : profile.avatar.mode,
      // How much blur this machine can afford, picked automatically; glass themes scale to it.
      'data-ap-glass': restyle && computed.theme === 'cloudcity' ? glassLevel('auto') : null,
    };
    for (const comp of AP.COMPONENTS) attrs['data-ap-v-' + comp.id.toLowerCase()] = state.variants[comp.id] || null;
    const vars = Object.assign({}, computed.vars);
    if (computed.font) vars['--font'] = computed.font;
    // A custom wallpaper only makes sense where AIS+ owns the page background: most fun themes
    // paint their own (OS Y's stripes, …) and skinless/retro themes leave AIS's own page alone on
    // purpose. Cloud City, a glass theme, is built to sit on a picture and takes one.
    // computed.wallpaper is the slot of the mode the user picked (see AP.computeWithWallpaper).
    const wall = computed.wallpaper;
    // Keep custom imagery and translucent surfaces on the dashboard by default.
    // The full-site option is explicit because many AIS detail pages contain dense forms/tables.
    // Wallpaper and glass are for the dashboard only: detail pages are dense forms and tables.
    const backgroundScope = isHomeDashboard(path);
    if (restyle && backgroundScope && computed.allowsWallpaper && wall && wall.dataUrl && AP.wallpaperFits(wall.dataUrl)) {
      attrs['data-ap-bg'] = '';
      vars['--ap-bg-image'] = `url("${wall.dataUrl}")`;
      vars['--ap-bg-dim'] = wall.dim + '%';
      // An empty tint means the theme's own page colour, so the default still reads as the theme.
      // --bg rather than --page-bg: the glass themes that take a wallpaper make their page
      // transparent, which would leave nothing to tint with.
      vars['--ap-bg-tint'] = wall.tint || 'var(--bg)';
    }
    // Transparency is independent from whether a wallpaper is uploaded. With a wallpaper it
    // reveals the image; without one it still blends cards with the page surface. Apply it after
    // theme and per-card tint tokens so the selected colour is preserved as the glass base.
    const baseCardBg = vars['--card-bg'] || null;
    if (restyle && backgroundScope && profile.background.glass) {
      const level = glassLevel(profile.background.glassQuality);
      attrs['data-ap-bg-glass'] = level;
      const opacity = level === 'low' ? 78 : (level === 'high' ? 54 : 64);
      const cardFill = vars['--card-bg'] || 'var(--bg-2)';
      vars['--card-bg'] = `color-mix(in srgb, ${cardFill} ${opacity}%, transparent)`;
    }
    // An imported theme's own CSS comes after the user's component CSS; it only applies while
    // that theme is the one in use, and only with the AIS+ look.
    const theme = AP.getTheme(S.theme, S.customThemes);
    const themeCss = restyle && theme && theme.group === 'custom' && theme.css ? theme.css : '';
    return { attrs, vars, baseCardBg, css: [state.css, themeCss].filter(Boolean).join('\n') };   // user CSS applies even without the AIS+ look
  }

  function paint(d) {
    for (const [name, value] of Object.entries(d.attrs)) setAttr(name, value);
    for (const name of [...root.attributes].map((a) => a.name)) {
      if (name.startsWith('data-ap') && !(name in d.attrs)) root.removeAttribute(name);
    }
    for (const name of VAR_NAMES) if (!(name in d.vars)) root.style.removeProperty(name);
    for (const [name, value] of Object.entries(d.vars)) { root.style.setProperty(name, value); VAR_NAMES.add(name); }
    root.style.colorScheme = d.attrs['data-ap-mode'] && d.attrs['data-ap'] !== null ? d.attrs['data-ap-mode'] : '';
    setUserCss(d.css);
  }

  /** The AIS dashboard: the signed-in landing page, or any page that carries its card grid. */
  function isHomeDashboard(path) {
    return (AP.text.isAuthLandingPage(path) && page.signedIn) || !!document.getElementById('menitko');
  }

  // First paint from the previous visit, before settings are read (no flash of the AIS look).
  try {
    const cached = JSON.parse(localStorage.getItem(BOOT_KEY) || 'null');
    if (cached && cached.attrs) {
      // localStorage is shared by AIS pages on this origin. Never flash a wallpaper/glass
      // dashboard cache onto a detail page while the real profile is still loading.
      if (!AP.text.isAuthLandingPage(page.path)) {
        cached.attrs = Object.assign({}, cached.attrs);
        cached.vars = Object.assign({}, cached.vars || {});
        delete cached.attrs['data-ap-bg'];
        delete cached.attrs['data-ap-bg-glass'];
        delete cached.vars['--ap-bg-image'];
        delete cached.vars['--ap-bg-dim'];
        delete cached.vars['--ap-bg-tint'];
        // The glass fill is mixed into --card-bg; restore the solid colour it was made from.
        if (cached.baseCardBg) cached.vars['--card-bg'] = cached.baseCardBg;
        else delete cached.vars['--card-bg'];
      }
      for (const v of Object.keys(cached.vars || {})) VAR_NAMES.add(v);
      paint(cached);
    }
  } catch (e) { AP.debug('boot cache', e); }

  /* ---------- features ---------- */
  const features = [];
  const running = new Set();
  AP.features = {
    /** feature: { id, top (main frame only), design (also runs signed out), start(page), update(page), stop(page) } */
    register(feature) { features.push(feature); },
  };
  function runFeatures(kind) {
    if (kind === 'restart') {
      for (const f of features) if (running.has(f.id)) { running.delete(f.id); try { if (f.stop) f.stop(page); } catch (e) { AP.warn('feature ' + f.id, e); } }
    }
    for (const f of features) {
      // f.chrome: the feature injects lasting UI into the page, which a retro theme leaves out.
      const wanted = page.features && (f.design || page.signedIn) && !(f.chrome && page.bare) && (!f.top || isTop) && (!f.enabled || f.enabled(page));
      try {
        if (wanted && !running.has(f.id)) { running.add(f.id); if (f.start) f.start(page); }
        else if (wanted && kind === 'update' && f.update) f.update(page);
        else if (!wanted && running.has(f.id)) { running.delete(f.id); if (f.stop) f.stop(page); }
      } catch (e) { AP.warn('feature ' + f.id, e); }
    }
  }

  /* ---------- semantic colors and protected areas ---------- */
  // Elements with clearly colored inline backgrounds or text (status cells, warnings)
  // keep their AIS colors: the page reset skips .ap-keep.
  function markSemantic() {
    syncSectionPadding();
    if (!page.restyle) return;
    for (const el of document.querySelectorAll('#stranka [bgcolor]:not(.ap-keep), #stranka [style*="color"]:not(.ap-keep), #stranka font[color]:not(.ap-keep)')) {
      const bg = el.style.backgroundColor || el.getAttribute('bgcolor') || '';
      const fg = el.style.color || el.getAttribute('color') || '';
      if (AP.text.isSaturated(bg) || AP.text.isSaturated(fg)) el.classList.add('ap-keep');
    }
    if (AP.text.isGamePage(page.path)) {
      for (const el of document.querySelectorAll('#stranka main table, #stranka main table *')) el.classList.add('ap-keep');
    }
  }

  /* AIS writes a literal "&nbsp;&nbsp;" between a section's heading and its list. A fun theme
     lifts the heading into a title bar, taking it out of the flow, and the whitespace is left
     behind as a line box of its own: a blank strip above every list. So fun themes take it out.
     Every other look needs it back: AIS's own layout uses that line to keep the list clear of
     the heading, and the nodes would otherwise stay gone until a reload when the theme is
     switched live. Removed nodes are kept with their heading and put back in order.
     Only whitespace-only nodes sitting directly after the heading are touched, so any real text
     AIS puts in a section is left alone. */
  const trimmed = [];   // { head, nodes: [Text] }
  function syncSectionPadding() {
    if (page.restyle && page.computed && page.computed.fun) trimSectionPadding();
    else restoreSectionPadding();
  }
  function trimSectionPadding() {
    for (const box of document.querySelectorAll('#vsechny-polozky .polozky')) {
      const head = box.querySelector(':scope > .sekce-nadpis');
      if (!head) continue;
      const nodes = [];
      let node = head.nextSibling;
      while (node && node.nodeType === 3 && !node.nodeValue.trim()) {
        const next = node.nextSibling;
        node.remove();
        nodes.push(node);
        node = next;
      }
      if (nodes.length) trimmed.push({ head, nodes });
    }
  }
  function restoreSectionPadding() {
    for (const { head, nodes } of trimmed.splice(0)) {
      if (!head.isConnected) continue;
      head.after(...nodes);
    }
  }

  /* What the translucency is allowed to cost. The transparency itself is free; the blur behind
     each surface is not, because the browser repaints what shows through on every scroll frame,
     and on an older machine that is where the frames go. 'low' keeps the look and drops the blur.
     Picking automatically is a guess, so it is a careful one: a machine that asks for less
     transparency gets none of the blur, and only a clearly capable one gets the full radius.
     navigator.deviceMemory is Chromium-only and absent in Firefox, hence the separate check. */
  function glassLevel(quality) {
    if (quality !== 'auto') return quality;
    const reduced = matchMedia('(prefers-reduced-transparency: reduce)').matches;
    if (reduced) return 'low';
    const cores = navigator.hardwareConcurrency || 0;
    const memory = navigator.deviceMemory || 0;
    if (cores && cores <= 4) return 'low';
    if (memory && memory <= 4) return 'low';
    if (cores >= 8 && (!memory || memory >= 8)) return 'high';
    return 'medium';
  }

  /* ---------- lifecycle ---------- */
  let lastDemo = null;
  function apply() {
    page.path = pagePath();
    const demoChanged = lastDemo !== null && lastDemo !== page.demo;
    lastDemo = page.demo;
    // A draft from the options page temporarily overrides only the theme. It is not saved
    // into the user's settings and disappears when the editor closes or clears its preview.
    let effective = page.S;
    if (page.themePreview) {
      // The id must pass the custom-theme check in normalize (c-…), or the preview is silently
      // dropped; it goes first because normalize keeps at most 20 themes.
      const customThemes = Object.assign({ 'c-__live-preview': page.themePreview }, page.S.customThemes);
      const over = {
        theme: 'c-__live-preview', customThemes,
        custom: Object.assign({}, page.S.custom, { accent: '', link: '', radius: '', font: '' }),
      };
      // The on-page editor shows the palette being edited, light or dark, whatever the mode setting.
      if (page.previewMode) Object.assign(over, { mode: page.previewMode, modeSchedule: Object.assign({}, page.S.modeSchedule, { enabled: false }) });
      effective = AP.normalize(Object.assign({}, page.S, over));
    }
    if (page.componentPreview) effective = AP.normalize(Object.assign({}, effective, { components: page.componentPreview }));
    const effectiveProfile = page.profilePreview || page.profile;
    page.computed = AP.computeWithWallpaper(effective, (mode) => effectiveProfile.background[mode]);
    const d = describe(effective, effectiveProfile, page.computed, page.path);
    paint(d);
    // The boot cache lives in AIS's own localStorage (a few MB, shared with AIS), so the wallpaper
    // stays out of it: the first paint shows the tint, the picture follows with the settings.
    const boot = Object.assign({}, d, {
      vars: Object.assign({}, d.vars),
    });
    delete boot.vars['--ap-bg-image'];
    try { localStorage.setItem(BOOT_KEY, JSON.stringify(boot)); } catch (e) { AP.debug('boot cache write', e); }
    if (page.ready) { markSemantic(); runFeatures(demoChanged ? 'restart' : 'update'); }
  }
  page.apply = apply;

  /** Saves settings changed on the page (mode toggle, page switch) and re-applies them. */
  page.saveSettings = async (patch) => {
    const fresh = await AP.load();
    const next = AP.normalize(Object.assign({}, fresh, patch));
    const result = await AP.save(next);
    if (!result || !result.ok) throw new Error('settings-save-failed');
    page.S = result.state;
    apply();
    return result;
  };

  let pending = 0;
  // Only a change of sign-in state or of "is this the dashboard" needs the full apply()
  // (palette, attributes, boot cache write). Everything else is a feature refresh.
  let lastContext = '';
  const pageContext = () => (page.signedIn ? '1' : '0') + (isHomeDashboard(page.path) ? 'h' : '');
  function onMutations(records) {
    for (const r of records) {
      const t = r.target;
      // AIS+ notification UI is mounted directly under <body> / #ap-ctl rather than
      // inside .ap-ui. Its own render() replaces drawer children, which would otherwise
      // trigger this observer, call runFeatures('update'), and render the drawer again
      // indefinitely. Ignore mutations originating inside that owned UI as well.
      if (t.nodeType === 1 && t.closest && t.closest('.ap-ui, .ap-notice-overlay, .ap-notice-trigger')) continue;
      clearTimeout(pending);
      pending = setTimeout(() => {
        const context = pageContext();
        if (context !== lastContext) { lastContext = context; apply(); return; }
        markSemantic();
        runFeatures('update');
      }, 200);
      return;
    }
  }

  function start() {
    page.ready = true;
    lastContext = pageContext();
    // The DOM is parsed now: sign-in flag and dashboard are known, so paint once more for them.
    apply();   // also runs markSemantic() and the features, since page.ready is set
    new MutationObserver(onMutations).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-a'] });
  }
  page.start = start;

  Promise.all([AP.load(), AP.loadProfile()]).then(([S, profile]) => {
    page.S = S;
    page.profile = profile;
    apply();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    let changed = false;
    if (changes[AP.KEY] && changes[AP.KEY].newValue) { page.S = AP.normalize(changes[AP.KEY].newValue); changed = true; }
    if (changes[AP.PROFILE_KEY]) { page.profile = AP.normalizeProfile(changes[AP.PROFILE_KEY].newValue); changed = true; }
    if (changed) apply();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[THEME_PREVIEW_KEY]) return;
    const raw = changes[THEME_PREVIEW_KEY].newValue;
    page.themePreview = raw ? AP.validateTheme(raw) : null;
    apply();
  });
  if (typeof matchMedia === 'function') {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (page.S.mode === 'auto' && !page.S.modeSchedule.enabled) apply(); });
  }
  // The time plan must also update a tab that has stayed open across a schedule boundary.
  setInterval(() => {
    if (page.S.mode !== 'auto' || !page.computed) return;
    const theme = AP.getTheme(page.S.theme, page.S.customThemes) || AP.THEMES.classic;
    if (theme.mode || theme.skinless) return;
    if (AP.resolveMode('auto', page.S.modeSchedule) !== page.computed.mode) apply();
  }, 15000);
})();
