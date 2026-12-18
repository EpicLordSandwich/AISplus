// AIS+ settings page.
(function () {
  'use strict';
  const AP = self.AP;
  const $ = (id) => document.getElementById(id);
  const el = AP.el;

  let S = AP.normalize(null);
  let P = AP.normalizeProfile(null);
  let lastSaved = '';
  const openComponents = new Set();
  const undoStack = [];
  const redoStack = [];
  const ownSettingsWrites = new Set();
  const ownProfileWrites = new Set();
  const HISTORY_LIMIT = 30;
  const THEME_PREVIEW_KEY = 'ap:theme-preview';
  const modeIcon = (name) => '<svg class="mode-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + AP.MODE_ICONS[name] + '</svg>';
  let themeDraft = null;
  let themeDraftSourceId = '';
  let themeDraftMode = 'light';
  let themeDraftDirty = false;

  /* ---------- helpers ---------- */
  let toastTimer = 0;
  function setSaveIndicator(state, label) {
    const indicator = $('saveIndicator');
    const text = $('saveLabel');
    if (!indicator || !text) return;
    indicator.dataset.state = state;
    indicator.title = label;
    text.textContent = label;
  }
  function toast(msg, ms) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms || 1800);
  }
  function debounce(fn, ms) {
    let timer = 0;
    return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
  }
  function button(label, cls, onClick) {
    const b = el('button', cls || '', label);
    b.type = 'button';
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }
  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = el('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function readFile(file, as) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(fr.error);
      if (as === 'text') fr.readAsText(file); else fr.readAsDataURL(file);
    });
  }
  async function copy(text, okMsg) {
    toast(await AP.copyText(text) ? okMsg || 'Skopírované' : 'Kopírovanie zlyhalo');
  }

  /* ---------- saving and reversible changes ---------- */
  const clone = (value) => JSON.parse(JSON.stringify(value));
  function updateHistoryButtons() {
    const undo = $('undoSettings'), redo = $('redoSettings');
    if (undo) undo.disabled = undoStack.length === 0;
    if (redo) redo.disabled = redoStack.length === 0;
  }
  function rememberChange(kind, snapshot) {
    undoStack.push({ kind, snapshot: clone(snapshot) });
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
    redoStack.length = 0;
    updateHistoryButtons();
  }
  async function replayHistory(from, to, message) {
    const entry = from.pop();
    if (!entry) return;
    const current = entry.kind === 'settings' ? clone(S) : clone(P);
    to.push({ kind: entry.kind, snapshot: current });
    let ok = false;
    if (entry.kind === 'settings') {
      ok = await replaceAll(entry.snapshot, { render: renderAll, history: false, quiet: true });
    } else {
      setSaveIndicator('saving', 'Ukladám…');
      let expected = '';
      try {
        expected = JSON.stringify(AP.normalizeProfile(entry.snapshot));
        if (expected !== JSON.stringify(P)) ownProfileWrites.add(expected);
        P = await AP.saveProfile(entry.snapshot);
        renderProfile(); renderBackground(); renderDemo(); renderIcons();
        setSaveIndicator('saved', 'Uložené');
        ok = true;
      } catch (error) {
        ownProfileWrites.delete(expected);
        AP.warn('profile history', error);
        setSaveIndicator('error', 'Uloženie zlyhalo');
      }
    }
    if (!ok) { from.push(entry); to.pop(); updateHistoryButtons(); toast('Zmenu sa nepodarilo obnoviť'); return; }
    updateHistoryButtons();
    toast(message);
  }
  function undoChange() { return replayHistory(undoStack, redoStack, 'Posledná zmena vrátená'); }
  function redoChange() { return replayHistory(redoStack, undoStack, 'Zmena zopakovaná'); }

  async function commit(patch, opts) {
    return replaceAll(Object.assign({}, S, patch), opts);
  }
  async function replaceAll(next, opts) {
    const o = opts || {};
    const previous = clone(S);
    const expected = JSON.stringify(AP.normalize(next));
    if (expected !== JSON.stringify(S)) ownSettingsWrites.add(expected);
    setSaveIndicator('saving', 'Ukladám…');
    let r;
    try {
      r = await AP.save(next);
    } catch (error) {
      ownSettingsWrites.delete(expected);
      AP.warn('settings save', error);
      setSaveIndicator('error', 'Uloženie zlyhalo');
      const banner = $('syncBanner');
      banner.textContent = 'Uloženie sa nepodarilo. Skontroluj úložisko prehliadača a skús to znova.';
      banner.hidden = false;
      toast('Uloženie zlyhalo');
      return false;
    }
    if (!r.ok) ownSettingsWrites.delete(expected);
    S = r.state;
    if (r.ok && o.history !== false && JSON.stringify(previous) !== JSON.stringify(S)) rememberChange('settings', previous);
    lastSaved = JSON.stringify(S);
    const banner = $('syncBanner');
    if (!r.ok) {
      banner.textContent = 'Uloženie do prehliadača sa nepodarilo. Skús to znova; posledná zmena nemusí byť zachovaná.';
      banner.hidden = false;
      setSaveIndicator('error', 'Uloženie zlyhalo');
    } else {
      banner.hidden = true;
      setSaveIndicator('saved', 'Uložené');
    }
    paintSelf();
    // The contrast verdict depends on the theme, its colours and the mode.
    renderBackground();
    if (o.render) o.render();
    if (!o.quiet) toast(r.ok ? 'Uložené' : 'Uloženie zlyhalo');
    return !!r.ok;
  }
  async function commitProfile(patch) {
    setSaveIndicator('saving', 'Ukladám…');
    const previous = clone(P);
    const nextProfile = AP.normalizeProfile(Object.assign({}, P, patch));
    const expected = JSON.stringify(nextProfile);
    if (expected !== JSON.stringify(P)) ownProfileWrites.add(expected);
    try {
      P = await AP.saveProfile(nextProfile);
      if (JSON.stringify(previous) !== JSON.stringify(P)) rememberChange('profile', previous);
      renderProfile();
      renderBackground();
      renderDemo();
      renderIcons();
      setSaveIndicator('saved', 'Uložené');
      toast('Uložené');
      return true;
    } catch (error) {
      ownProfileWrites.delete(expected);
      AP.warn('profile save', error);
      setSaveIndicator('error', 'Uloženie zlyhalo');
      toast('Profil sa nepodarilo uložiť. Skontroluj úložisko prehliadača.');
      return false;
    }
  }

  /** The settings page uses the selected palette, so changes are visible immediately. */
  function paintSelf() {
    const c = AP.compute(S);
    const root = document.documentElement;
    for (const [k, v] of Object.entries(c.vars)) root.style.setProperty(k, v);
    root.style.setProperty('--font', c.font || 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif');
    root.dataset.mode = c.mode;
    root.style.colorScheme = c.mode;
    // The AIS+ logo is black artwork; on a dark header it is inverted, as on the AIS pages.
    root.toggleAttribute('data-logo-invert', AP.luminance(c.vars['--bg']) < 0.3);
  }

  /* ---------- keyboard commands ---------- */
  async function toggleAdminMode() {
    const theme = AP.getTheme(S.theme, S.customThemes) || AP.THEMES.classic;
    if (theme.mode || theme.skinless) {
      toast('Táto téma má pevný režim');
      return;
    }
    const current = AP.resolveMode(S.mode, S.modeSchedule);
    await commit({ mode: current === 'dark' ? 'light' : 'dark' }, { render: renderAppearance });
  }

  // The options page is outside the AIS content-script matches. Handle the configured shortcut
  // here as well, so the mode can be changed while the user is in the admin panel.
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.repeat || event.isComposing) return;
    const combo = AP.comboFromEvent(event);
    if (!combo || !S.keybinds.some((binding) => binding.combo === combo && binding.action === 'toggleMode')) return;
    const target = event.target;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    event.preventDefault();
    toggleAdminMode();
  }, true);

  // Ctrl/Cmd+Z undoes the last settings change, Ctrl/Cmd+Y or Ctrl/Cmd+Shift+Z redoes it, like the
  // Späť / Znova buttons. A text field keeps its own typing undo.
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.isComposing || event.altKey || !(event.ctrlKey || event.metaKey)) return;
    const key = event.key.toLowerCase();
    const redo = key === 'y' || (key === 'z' && event.shiftKey);
    if (key !== 'z' && !redo) return;
    const target = event.target;
    const typing = target && (target.isContentEditable || target.tagName === 'TEXTAREA'
      || (target.tagName === 'INPUT' && !/^(checkbox|radio|range|color|button|submit|file)$/i.test(target.type)));
    if (typing) return;
    event.preventDefault();
    if (redo) { if (redoStack.length) redoChange(); }
    else if (undoStack.length) undoChange();
  });

  // chrome.commands are relayed by the background worker to the active tab.
  // The AIS content script is not injected into this extension-owned settings page,
  // so handle the mode command here as well.
  chrome.runtime.onMessage.addListener((msg, sender) => {
    if (!msg || sender.id !== chrome.runtime.id || msg.type !== 'command') return;
    if (msg.name !== 'toggle-mode') return;
    toggleAdminMode();
  });

  /* ---------- appearance: mode and themes ---------- */
  function renderMode() {
    $('enabled').checked = S.enabled;
    const theme = AP.getTheme(S.theme, S.customThemes) || AP.THEMES.classic;
    const fixed = theme.mode || (theme.skinless ? 'light' : '');
    for (const b of $('mode').querySelectorAll('button')) {
      b.setAttribute('aria-pressed', String(b.dataset.value === (fixed || S.mode)));
      b.disabled = !!fixed;
    }
    $('modeNote').textContent = fixed ? 'Táto téma má pevný režim.' : 'Auto sa riadi operačným systémom alebo časovým plánom.';
    const quickToggle = $('modeQuickToggle');
    const quickIcon = $('modeQuickIcon');
    const quickLabel = $('modeQuickLabel');
    if (quickToggle && quickIcon && quickLabel) {
      const current = fixed || AP.resolveMode(S.mode, S.modeSchedule);
      const target = current === 'dark' ? 'light' : 'dark';
      // Inline SVG (no font glyphs as icons): the sun offers light mode, the moon dark mode.
      const icon = current === 'dark' ? 'sun' : 'moon';
      if (quickIcon.dataset.icon !== icon) { quickIcon.dataset.icon = icon; quickIcon.innerHTML = modeIcon(icon); }
      quickLabel.textContent = target === 'dark' ? 'Tmavý režim' : 'Svetlý režim';
      quickToggle.disabled = !!fixed;
      quickToggle.setAttribute('aria-label', 'Prepnúť na ' + (target === 'dark' ? 'tmavý' : 'svetlý') + ' režim');
      quickToggle.title = 'Prepnúť režim (' + (S.keybinds.find((binding) => binding.action === 'toggleMode')?.combo || 'Shift+M') + ')';
    }
    $('modeScheduleEnabled').checked = S.modeSchedule.enabled;
    $('modeLightAt').value = S.modeSchedule.lightAt;
    $('modeDarkAt').value = S.modeSchedule.darkAt;
    $('modeScheduleEnabled').disabled = !!fixed;
    $('modeLightAt').disabled = !!fixed || !S.modeSchedule.enabled;
    $('modeDarkAt').disabled = !!fixed || !S.modeSchedule.enabled;
    $('modeScheduleNote').textContent = fixed ? 'Táto téma používa pevný režim a časový plán sa neuplatní.' : (S.mode === 'auto' ? (S.modeSchedule.enabled ? 'Aktívny plán podľa miestneho času.' : 'Plán je vypnutý; Auto sa riadi systémom.') : 'Plán sa použije po prepnutí na Auto.');
  }

  function swatches(theme, mode) {
    // Themes with a real light/dark pair show both palettes, regardless of category.
    if (!theme.mode && theme.light && theme.dark) {
      const box = el('span', 'swatches split');
      box.title = 'Svetlý a tmavý režim';
      for (const m of ['light', 'dark']) {
        for (const k of ['bg0', 'bg2', 'accent']) {
          const sw = el('span');
          sw.style.background = theme[m][k];
          box.appendChild(sw);
        }
      }
      return box;
    }
    const p = (S.theme === 'pastel' && theme === AP.THEMES.pastel)
      ? AP.pastelPalette(S.pastel, mode === 'dark')
      : theme[mode] || theme.light || theme.dark;
    const box = el('span', 'swatches');
    for (const k of ['bg0', 'bg', 'bg2', 'accent', 'text']) {
      const s = el('span');
      s.style.background = p[k];
      box.appendChild(s);
    }
    return box;
  }

  function themeCard(id, theme) {
    const mode = theme.mode || (S.mode === 'dark' && theme.dark ? 'dark' : 'light');
    const card = button('', 'theme' + (id === S.theme ? ' active' : ''), () => {
      if (id !== S.theme) commit({ theme: id }, { render: renderAppearance });
    });
    card.setAttribute('aria-pressed', String(id === S.theme));
    card.append(swatches(theme, mode), el('strong', '', theme.name), el('small', '', theme.tagline || ''));
    return card;
  }

  function renderStore() {
    const store = $('store');
    store.replaceChildren();
    const groups = [
      ['general', 'Všeobecné'],
      ['fun', 'Zábavné'],
      ['custom', 'Vlastné'],
    ];
    for (const [group, label] of groups) {
      const entries = group === 'custom'
        ? Object.entries(S.customThemes)
        : Object.entries(AP.THEMES).filter(([, t]) => (t.group || 'general') === group);
      if (!entries.length) continue;
      const section = el('section', 'theme-group');
      section.appendChild(el('h3', '', label));
      const grid = el('div', 'themes');
      for (const [id, theme] of entries) {
        const card = themeCard(id, theme);
        if (group === 'custom') {
          const wrap = el('div', 'theme-wrap');
          // Your own theme is there to be changed, not only thrown away, so say so on the card.
          // The editor builds on the theme that is on, so picking it is a part of editing it.
          wrap.append(card, button('Upraviť', 'link small', async () => {
            if (S.theme !== id) {
              const ok = await commit({ theme: id }, { render: renderAppearance });
              if (!ok) return;
            }
            const editor = $('customThemeEditor');
            if (editor) {
              editor.open = true;
              editor.dataset.openedFor = id;
              renderThemeBuilder();
              editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
              const nameField = $('customThemeName');
              if (nameField) nameField.focus({ preventScroll: true });
            }
          }));
          wrap.append(button('Odstrániť', 'link small', async () => {
            if (!confirm('Odstrániť tému „' + theme.name + '“?')) return;
            const customThemes = Object.assign({}, S.customThemes);
            delete customThemes[id];
            await commit({ customThemes, theme: S.theme === id ? 'classic' : S.theme }, { render: renderAppearance });
          }));
          grid.appendChild(wrap);
        } else grid.appendChild(card);
      }
      section.appendChild(grid);
      if (group === 'general' && S.theme === 'pastel') section.appendChild(colorRow('Farba pastelovej témy', 'Zvyšok palety sa dopočíta.', 'pastel'));
      if (group === 'fun' && S.theme === 'bios') section.appendChild(colorRow('Farba BIOS', 'Farba akcentu témy BIOS.', 'biosColor'));
      store.appendChild(section);
    }
  }
  const THEME_PALETTE_LABELS = {
    bg0: 'Pozadie hlavičky AIS', bg: 'Pozadie stránky', bg2: 'Pozadie kariet a plôch', bg3: 'Vyššie plochy a ovládanie',
    border: 'Základný okraj', text: 'Hlavný text', muted: 'Sekundárny text', link: 'Odkazy', accent: 'Akcent',
    info: 'Informačný stav', warn: 'Upozornenie', crit: 'Kritická chyba',
  };
  function defaultThemeTokens(palette) {
    const blend = AP.blend;
    const on = AP.onColor;
    const headerFg = on(palette.bg0);
    return {
      surface: palette.bg2, 'surface-raised': palette.bg3,
      'surface-hover': blend(palette.text, palette.bg, .94), 'border-strong': blend(palette.border, palette.text, .45),
      heading: palette.text, 'chip-bg': palette.bg3, 'accent-soft': blend(palette.accent, palette.bg, .84), 'focus-ring-color': palette.accent, 'overlay-bg': '#000000',
      'header-bg': palette.bg0, 'header-fg': headerFg, 'header-border': palette.border,
      'ctl-bg': blend(headerFg, palette.bg0, .90), 'ctl-fg': headerFg, 'ctl-border': blend(headerFg, palette.bg0, .75),
      'nav-bg': palette.bg2, 'nav-fg': palette.text, 'nav-border': palette.border,
      'card-bg': palette.bg2, 'card-border': palette.border, 'card-head-bg': palette.bg3, 'card-head-fg': palette.text,
      'button-bg': palette.bg3, 'button-fg': palette.text, 'button-border': palette.border, 'button-hover-border': palette.accent,
      'field-bg': palette.bg2, 'field-fg': palette.text, 'field-border': palette.border,
      'control-bg': palette.bg3, 'control-fg': palette.text, 'control-border': palette.border,
      'pressed-bg': palette.accent, 'pressed-fg': on(palette.accent), 'pressed-border': palette.accent,
      'seg-bg': palette.bg3, 'seg-border': palette.border, 'seg-item-fg': palette.muted,
      'table-head-bg': palette.bg3, 'table-head-fg': palette.text, 'table-border': palette.border,
      'table-stripe': blend(palette.text, palette.bg, .96), 'table-hover': blend(palette.accent, palette.bg, .92),
      'tab-fg': palette.muted, 'tab-active': palette.text, 'tab-active-bg': blend(palette.accent, palette.bg, .88),
      'popup-bg': palette.bg2, 'popup-border': palette.border,
      'badge-bg': palette.accent, 'badge-fg': on(palette.accent),
      'link-chip-bg': blend(palette.accent, palette.bg, .88), 'link-chip-fg': palette.link, 'link-chip-border': blend(palette.accent, palette.border, .55),
      ok: '#2e8b57', lecture: palette.info, seminar: palette.accent,
    };
  }
  function sourceThemeForBuilder() {
    return AP.getTheme(S.theme, S.customThemes) || AP.THEMES.classic;
  }
  /** The draft the editor starts from: the palette of the theme that is on, everything else at
      its default. This is also what "Obnoviť predvolené hodnoty" goes back to, so it must drop
      the colours set for single parts, the radius, the font and the theme's own CSS. */
  function resetThemeDraft() {
    clearThemePreview();
    themeDraftDirty = false;
    const source = sourceThemeForBuilder();
    const colors = {};
    const tokens = {};
    for (const mode of ['light', 'dark']) {
      const palette = clone(source[mode] || source.light || source.dark || AP.THEMES.classic[mode]);
      colors[mode] = palette;
      tokens[mode] = defaultThemeTokens(palette);
    }
    themeDraft = {
      name: (S.theme.startsWith('c-') && source.name ? source.name : 'Moja AIS+ téma').slice(0, 40),
      tagline: source.tagline || 'Vlastná farebná téma AIS+', radius: 12,
      font: '', colors, tokens, css: '',
    };
    themeDraftSourceId = S.theme;
    themeDraftMode = (S.mode === 'dark' ? 'dark' : 'light');
  }
  /** Opening a theme of the user's own: as they saved it. Only the palette used to come back, so
      the radius, the font, the colours of single parts and the theme's own CSS were replaced by
      defaults and the next save wrote those defaults over the saved theme. */
  function loadThemeDraft() {
    resetThemeDraft();
    const own = S.theme.startsWith('c-') ? S.customThemes[S.theme] : null;
    if (!own) return;
    for (const mode of ['light', 'dark']) {
      const saved = own.tokens && own.tokens[mode];
      if (saved) Object.assign(themeDraft.tokens[mode], clone(saved));
    }
    if (Number.isFinite(Number(own.radius))) themeDraft.radius = Number(own.radius);
    themeDraft.font = own.font || '';
    themeDraft.css = own.css || '';
  }
  function ensureThemeDraft() {
    if (!themeDraft || themeDraftSourceId !== S.theme) loadThemeDraft();
  }
  const publishThemePreview = debounce(() => {
    if (!themeDraft || !themeDraftDirty) return;
    const draft = AP.validateTheme({
      name: String(themeDraft.name || 'Náhľad témy').slice(0, 40),
      tagline: themeDraft.tagline || 'Dočasný náhľad',
      radius: themeDraft.radius, font: themeDraft.font || '',
      colors: clone(themeDraft.colors), tokens: clone(themeDraft.tokens), css: themeDraft.css || '',
    });
    if (!draft) return;
    chrome.storage.local.set({ [THEME_PREVIEW_KEY]: draft }).catch((error) => AP.debug('theme preview publish', error));
  }, 80);
  function clearThemePreview() {
    chrome.storage.local.remove(THEME_PREVIEW_KEY).catch(() => {});
  }
  function updateThemePreview() {
    const preview = $('customThemePreview');
    if (!preview || !themeDraft) return;
    const p = themeDraft.colors[themeDraftMode];
    const t = Object.assign(defaultThemeTokens(p), themeDraft.tokens[themeDraftMode]);
    const vars = {
      '--bg': p.bg, '--bg-2': p.bg2, '--bg-3': p.bg3, '--text': p.text, '--muted': p.muted, '--info': p.info, '--warn': p.warn, '--crit': p.crit,
      '--border': p.border, '--link': p.link, '--accent': p.accent, '--badge-bg': t['badge-bg'], '--badge-fg': t['badge-fg'],
      '--header-bg': t['header-bg'], '--header-fg': t['header-fg'], '--header-border': t['header-border'],
      '--nav-bg': t['nav-bg'], '--nav-fg': t['nav-fg'], '--nav-border': t['nav-border'],
      '--card-bg': t['card-bg'], '--card-border': t['card-border'], '--card-head-bg': t['card-head-bg'], '--card-head-fg': t['card-head-fg'],
      '--button-bg': t['button-bg'], '--button-fg': t['button-fg'], '--button-border': t['button-border'],
      '--field-bg': t['field-bg'], '--field-fg': t['field-fg'], '--field-border': t['field-border'],
      '--table-head-bg': t['table-head-bg'], '--table-head-fg': t['table-head-fg'], '--table-border': t['table-border'],
      '--surface': t.surface, '--surface-raised': t['surface-raised'], '--surface-hover': t['surface-hover'],
      '--border-strong': t['border-strong'], '--heading': t.heading, '--chip-bg': t['chip-bg'], '--accent-soft': t['accent-soft'], '--focus-ring-color': t['focus-ring-color'], '--overlay-bg': t['overlay-bg'],
      '--button-hover-border': t['button-hover-border'], '--ctl-bg': t['ctl-bg'], '--ctl-fg': t['ctl-fg'], '--ctl-border': t['ctl-border'],
      '--seg-bg': t['seg-bg'], '--seg-border': t['seg-border'], '--seg-item-fg': t['seg-item-fg'],
      '--pressed-bg': t['pressed-bg'], '--pressed-fg': t['pressed-fg'],
      '--tab-fg': t['tab-fg'], '--tab-active': t['tab-active'], '--tab-active-bg': t['tab-active-bg'],
      '--popup-bg': t['popup-bg'], '--popup-border': t['popup-border'],
      '--badge-bg': t['badge-bg'], '--badge-fg': t['badge-fg'],
      '--link-chip-bg': t['link-chip-bg'], '--link-chip-fg': t['link-chip-fg'], '--link-chip-border': t['link-chip-border'],
      '--table-stripe': t['table-stripe'], '--table-hover': t['table-hover'],
      '--ok': t.ok, '--lecture': t.lecture, '--seminar': t.seminar,
      '--radius': themeDraft.radius + 'px',
      '--radius-sm': Math.max(2, Math.round(themeDraft.radius / 2)) + 'px',
      '--card-radius': themeDraft.radius + 'px',
      '--button-radius': Math.max(2, Math.round(themeDraft.radius / 2)) + 'px',
      '--field-radius': Math.max(2, Math.round(themeDraft.radius / 2)) + 'px',
      '--control-radius': Math.max(2, Math.round((S.custom.radius === '' ? themeDraft.radius : Number(S.custom.radius)) / 2)) + 'px',
      '--seg-radius': '999px', '--seg-item-radius': '999px', '--ctl-radius': '50%',
    };
    Object.entries(vars).forEach(([key, value]) => { if (value != null) preview.style.setProperty(key, value); });
    preview.style.fontFamily = themeDraft.font || 'inherit';
    const contrastNote = $('customThemeContrast');
    if (contrastNote && AP.contrastRatio) {
      const pairs = [
        ['Text stránky', p.text, p.bg], ['Hlavička', t['header-fg'], t['header-bg']], ['Breadcrumb', t['nav-fg'], t['nav-bg']],
        ['Hlavička karty', t['card-head-fg'], t['card-head-bg']], ['Tlačidlo', t['button-fg'], t['button-bg']],
        ['Pole', t['field-fg'], t['field-bg']], ['Počítadlo', t['badge-fg'], t['badge-bg']], ['Tabuľka', t['table-head-fg'], t['table-head-bg']],
      ];
      const measured = pairs.map(([label, fg, bg]) => ({ label, ratio: AP.contrastRatio(fg, bg) })).filter((item) => Number.isFinite(item.ratio));
      const weakest = measured.reduce((a, b) => !a || b.ratio < a.ratio ? b : a, null);
      if (weakest && weakest.ratio < 4.5) {
        contrastNote.dataset.state = 'warning';
        contrastNote.textContent = 'Pozor: najnižší kontrast má „' + weakest.label + '“ (' + weakest.ratio.toFixed(2) + ':1). Pre bežný text sa odporúča aspoň 4,5:1.';
      } else {
        contrastNote.dataset.state = 'ok';
        contrastNote.textContent = 'Kontrola kontrastu: ' + (weakest ? weakest.ratio.toFixed(2) + ':1' : 'údaje nedostupné') + ' – najnižšia nameraná hodnota spĺňa odporúčanie 4,5:1.';
      }
    }
    // Mirror the draft to open AIS tabs; this is temporary and never overwrites saved settings.
    publishThemePreview();
  }
  function colorControl(group, key, label, value, target) {
    const field = el('label', 'custom-color-field');
    const name = el('span', 'custom-color-name', label);
    const input = el('input');
    input.type = 'color'; input.value = value;
    input.setAttribute('aria-label', label);
    const hex = el('code', 'custom-color-hex', value.toUpperCase());
    input.addEventListener('input', () => {
      themeDraftDirty = true;
      target[key] = input.value.toLowerCase();
      hex.textContent = input.value.toUpperCase();
      updateThemePreview();
    });
    field.append(name, input, hex);
    return field;
  }
  function renderThemeBuilder() {
    const host = $('customThemeEditorFields');
    if (!host) return;
    ensureThemeDraft();
    // Picking one of your own themes unfolds the editor once, since editing it is the likely next step.
    const editor = $('customThemeEditor');
    if (editor && S.theme.startsWith('c-') && editor.dataset.openedFor !== S.theme) { editor.open = true; editor.dataset.openedFor = S.theme; }
    $('customThemeName').value = themeDraft.name;
    $('customThemeMode').value = themeDraftMode;
    const fontSelect = $('customThemeFont');
    if (fontSelect) {
      fontSelect.replaceChildren();
      for (const font of AP.FONTS) {
        const option = el('option', '', font.label); option.value = font.value; fontSelect.appendChild(option);
      }
      if (themeDraft.font && !AP.FONTS.some((font) => font.value === themeDraft.font)) {
        const option = el('option', '', 'Vlastné importované písmo'); option.value = themeDraft.font; fontSelect.appendChild(option);
      }
      fontSelect.value = themeDraft.font;
    }
    const radiusInput = $('customThemeRadius');
    const radiusValue = $('customThemeRadiusValue');
    if (radiusInput) radiusInput.value = String(themeDraft.radius);
    if (radiusValue) radiusValue.textContent = themeDraft.radius + ' px';
    host.replaceChildren();
    const palette = themeDraft.colors[themeDraftMode];
    const paletteDetails = el('details', 'custom-color-group');
    paletteDetails.open = true;
    const paletteSummary = el('summary', '', 'Základná paleta');
    paletteDetails.appendChild(paletteSummary);
    const paletteGrid = el('div', 'custom-color-grid');
    for (const key of AP.PALETTE_KEYS) paletteGrid.appendChild(colorControl('palette', key, THEME_PALETTE_LABELS[key] || key, palette[key], palette));
    paletteDetails.appendChild(paletteGrid);
    host.appendChild(paletteDetails);
    const tokenValues = themeDraft.tokens[themeDraftMode];
    for (const group of AP.THEME_TOKEN_GROUPS || []) {
      const detail = el('details', 'custom-color-group');
      const summary = el('summary', '', group.label);
      detail.appendChild(summary);
      const grid = el('div', 'custom-color-grid');
      for (const [key, label] of group.fields) {
        if (!AP.HEX.test(String(tokenValues[key] || ''))) tokenValues[key] = defaultThemeTokens(palette)[key];
        grid.appendChild(colorControl(group.id, key, label, tokenValues[key], tokenValues));
      }
      detail.appendChild(grid);
      host.appendChild(detail);
    }
    updateThemePreview();
  }
  async function saveThemeDraft() {
    if (!themeDraft) return;
    const name = String(themeDraft.name || '').trim().replace(/[<>]/g, '').slice(0, 40);
    if (!name) { toast('Zadaj názov vlastnej témy'); $('customThemeName').focus(); return; }
    const customThemes = Object.assign({}, S.customThemes);
    let id = S.theme.startsWith('c-') && customThemes[S.theme] ? S.theme : '';
    if (!id) {
      const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 16) || 'tema';
      id = 'c-' + slug;
      let suffix = 2;
      while (customThemes[id] && suffix < 100) { id = 'c-' + slug.slice(0, 16 - String(suffix).length - 1) + '-' + suffix; suffix++; }
    }
    if (!customThemes[id] && Object.keys(customThemes).length >= 20) { toast('Máš uložených 20 vlastných tém. Najprv jednu odstráň.'); return; }
    const raw = {
      name, tagline: themeDraft.tagline || 'Vlastná farebná téma AIS+', radius: themeDraft.radius,
      font: themeDraft.font, colors: clone(themeDraft.colors), tokens: clone(themeDraft.tokens), css: themeDraft.css || '',
    };
    const valid = AP.validateTheme(raw);
    if (!valid) { toast('Tému sa nepodarilo overiť. Skontroluj farebné hodnoty.'); return; }
    customThemes[id] = valid;
    const ok = await commit({ customThemes, theme: id }, { render: renderAppearance });
    if (ok) {
      themeDraftSourceId = id;
      themeDraft.name = name;
      toast('Vlastná téma uložená');
    }
  }

  const NOTIFICATION_BLOCK_OPTIONS = [
    { id: 'alerts', name: 'Upozornenia', description: 'Oznamy AIS, nové správy, blížiace sa hodiny a termíny.' },
    { id: 'schedule', name: 'Rozvrh', description: 'Dnešné hodiny vrátane času a miestnosti.' },
    { id: 'tasks', name: 'Úlohy', description: 'Otvorené lokálne úlohy a najbližšie termíny.' },
    { id: 'mail', name: 'Pošta', description: 'Posledné správy a počet neprečítaných.' },
  ];
  function saveNotificationBlocks(next) {
    const clean = next.filter((id, i, all) => AP.NOTIFICATION_BLOCKS.includes(id) && all.indexOf(id) === i);
    return commit({ ui: Object.assign({}, S.ui, { notificationBlocks: clean }) }, { render: renderProductivity });
  }
  function renderNotificationBlocks() {
    const host = $('notificationBlockList');
    if (!host) return;
    host.replaceChildren();
    const order = S.ui.notificationBlocks.slice();
    for (const item of NOTIFICATION_BLOCK_OPTIONS) {
      const row = el('div', 'notification-block-row');
      const info = el('div', 'info');
      info.append(el('strong', '', item.name), el('small', '', item.description));
      const enabled = el('input'); enabled.type = 'checkbox'; enabled.checked = order.includes(item.id);
      enabled.setAttribute('aria-label', 'Zobraziť blok ' + item.name);
      enabled.addEventListener('change', () => {
        const next = order.filter((id) => id !== item.id);
        if (enabled.checked) next.push(item.id);
        saveNotificationBlocks(next);
      });
      const toggle = el('label', 'switch'); toggle.append(enabled, el('span', '', 'Zobraziť'));
      const activeIndex = order.indexOf(item.id);
      const actions = el('div', 'notification-block-actions');
      const up = button('↑', 'icon', () => { const next = order.slice(); if (activeIndex > 0) { [next[activeIndex - 1], next[activeIndex]] = [next[activeIndex], next[activeIndex - 1]]; saveNotificationBlocks(next); } });
      up.disabled = activeIndex <= 0; up.setAttribute('aria-label', 'Posunúť blok ' + item.name + ' vyššie');
      const down = button('↓', 'icon', () => { const next = order.slice(); if (activeIndex >= 0 && activeIndex < next.length - 1) { [next[activeIndex + 1], next[activeIndex]] = [next[activeIndex], next[activeIndex + 1]]; saveNotificationBlocks(next); } });
      down.disabled = activeIndex < 0 || activeIndex >= order.length - 1; down.setAttribute('aria-label', 'Posunúť blok ' + item.name + ' nižšie');
      actions.append(up, down);
      row.append(info, toggle, actions);
      host.appendChild(row);
    }
  }

  function colorRow(title, hint, key) {
    const row = el('div', 'row');
    const info = el('div', 'info');
    info.append(el('strong', '', title), el('small', '', hint));
    const input = el('input');
    input.type = 'color';
    input.value = S[key];
    input.setAttribute('aria-label', title);
    input.addEventListener('input', debounce(() => commit({ [key]: input.value }, { quiet: true, render: renderStore }), 250));
    row.append(info, input);
    return row;
  }

  /* ---------- consolidated optional features ---------- */
  function renderOptionalFeatures() {
    document.querySelectorAll('[data-optional-setting]').forEach((input) => {
      const key = input.dataset.optionalSetting;
      // data-invert: the setting hides something, the box reads "Zobraziť", so ticked means shown.
      input.checked = HOME_PANEL_IDS.includes(key) ? S.ui.order.includes(key) : (input.hasAttribute('data-invert') ? !S.ui[key] : !!S.ui[key]);
    });
    const detail = $('notificationSettingsInline');
    if (detail) detail.hidden = !S.ui.notifications;
    if (S.ui.notifications) renderNotificationBlocks();
    renderNotificationShortcut();
    renderNoticePriorityOptions();
  }

  function renderNoticePriorityOptions() {
    const host = $('noticePriorityList');
    if (!host) return;
    host.replaceChildren();
    const hidden = new Set(S.ui.hiddenNoticeTypes || []);
    for (const [id, label, description] of [
      ['critical', 'Kritické oznamy', 'Dôležité a naliehavé správy.'],
      ['warning', 'Upozornenia', 'Bežné upozornenia a varovania.'],
      ['info', 'Informačné správy', 'Informácie bez varovného charakteru.'],
    ]) {
      const row = el('div', 'row notice-priority-row');
      const info = el('div', 'info'); info.append(el('strong', '', label), el('small', '', description));
      const input = el('input'); input.type = 'checkbox'; input.checked = !hidden.has(id);
      input.setAttribute('aria-label', 'Zobraziť: ' + label.toLowerCase());
      input.addEventListener('change', () => {
        const next = new Set(S.ui.hiddenNoticeTypes || []);
        if (input.checked) next.delete(id); else next.add(id);
        commit({ ui: Object.assign({}, S.ui, { hiddenNoticeTypes: [...next], noticesVisibility: 'show' }) }, { quiet: true, render: renderNoticePriorityOptions });
      });
      const toggle = el('label', 'switch'); toggle.append(input, el('span', '', 'Zobraziť'));
      row.append(info, toggle); host.appendChild(row);
    }
  }

  const CARD_CATALOG_PREFIX = 'ais:home-cards:';
  const HOST_LABELS = Object.fromEntries(AP.text.AIS_SCHOOLS.map((school) => [school.host, school.label]));
  async function renderNativeAisCards() {
    const host = $('nativeAisCardList');
    if (!host) return;
    const keys = AP.text.AIS_HOSTS.map((h) => CARD_CATALOG_PREFIX + h);
    const stored = await chrome.storage.local.get(keys).catch(() => ({}));
    const catalogs = AP.text.AIS_HOSTS
      .map((aisHost) => ({ aisHost, cards: Array.isArray(stored[CARD_CATALOG_PREFIX + aisHost]) ? stored[CARD_CATALOG_PREFIX + aisHost] : [] }))
      .filter((catalog) => catalog.cards.length);
    host.replaceChildren();
    if (!catalogs.length) {
      host.appendChild(el('p', 'note', 'Zoznam sa naplní, keď v tomto prehliadači otvoríš domovskú stránku AIS.'));
      return;
    }
    const hidden = new Set(S.ui.hiddenAisCards || []);
    for (const { aisHost, cards } of catalogs) {
      host.appendChild(el('h4', 'native-ais-card-host', HOST_LABELS[aisHost] || aisHost));
      for (const card of cards) {
        const key = aisHost + ':' + card.id;
        const row = el('div', 'row native-ais-card-row');
        const info = el('div', 'info');
        info.append(el('strong', '', card.name || card.id));
        const input = el('input'); input.type = 'checkbox';
        input.checked = !hidden.has(key) && !hidden.has(card.id);
        input.setAttribute('aria-label', 'Zobraziť kartu ' + (card.name || card.id));
        input.addEventListener('change', () => {
          const next = new Set(S.ui.hiddenAisCards || []);
          // Replace an old shared entry with one for this university only.
          next.delete(card.id);
          if (input.checked) next.delete(key); else next.add(key);
          commit({ ui: Object.assign({}, S.ui, { hiddenAisCards: [...next] }) }, { quiet: true, render: renderNativeAisCards });
        });
        const toggle = el('label', 'switch'); toggle.append(input, el('span', '', 'Zobraziť'));
        row.append(info, toggle); host.appendChild(row);
      }
    }
  }

  /* ---------- accessibility ---------- */
  const COLORBLIND_INFO = {
    off: 'Farby zvolenej témy bez zmeny.',
    protanopia: 'Červená a zelená sa ťažko rozlišujú, červená pôsobí tmavšie.',
    deuteranopia: 'Červená a zelená sa ťažko rozlišujú.',
    tritanopia: 'Modrá a žltá sa ťažko rozlišujú.',
    achromatopsia: 'Žiadne farby, iba odtiene sivej.',
  };
  /** One radio row per option, with the four status colours it produces in the current theme. */
  function renderColorblind() {
    const host = $('colorblindOptions');
    if (!host) return;
    host.replaceChildren();
    for (const option of $('colorblind').options) {
      const value = option.value;
      const c = AP.compute(AP.normalize(Object.assign({}, S, { ui: Object.assign({}, S.ui, { colorblind: value }) })));
      const row = el('label', 'cb-option');
      const input = el('input');
      input.type = 'radio'; input.name = 'colorblindChoice'; input.value = value;
      input.checked = S.ui.colorblind === value;
      input.addEventListener('change', () => { if (input.checked) setUi('colorblind', value); });
      const text = el('span', 'cb-text');
      text.append(el('strong', '', option.textContent), el('small', '', COLORBLIND_INFO[value] || ''));
      const swatches = el('span', 'cb-swatches');
      swatches.setAttribute('aria-hidden', 'true');
      for (const key of ['--accent', '--info', '--warn', '--crit']) {
        const dot = el('span', 'cb-swatch');
        dot.style.background = c.vars[key];
        swatches.appendChild(dot);
      }
      row.append(input, text, swatches);
      host.appendChild(row);
    }
  }

  /* ---------- appearance: tweaks ---------- */
  function renderTweaks() {
    const c = AP.compute(S);
    $('accent').value = S.custom.accent || c.vars['--accent'];
    $('link').value = S.custom.link || c.vars['--link'];
    const theme = AP.getTheme(S.theme, S.customThemes) || AP.THEMES.classic;
    const radius = S.custom.radius === '' ? theme.radius : S.custom.radius;
    $('radius').value = radius;
    $('radiusValue').textContent = radius + ' px' + (S.custom.radius === '' ? ' (podľa témy)' : '');
    const font = $('font');
    font.replaceChildren();
    for (const f of AP.FONTS) font.appendChild(new Option(f.label, f.value));
    font.appendChild(new Option('Vlastné…', '__custom'));
    const known = AP.FONTS.some((f) => f.value === S.custom.font);
    font.value = known ? S.custom.font : '__custom';
    $('fontCustom').hidden = known;
    $('fontCustom').value = known ? '' : S.custom.font;
    for (const id of ['accent', 'link', 'radius', 'font', 'fontCustom']) $(id).disabled = c.skinless;

    $('badgeColor').value = S.ui.badgeColor;
    $('badgeCustomColor').value = S.ui.badgeCustomColor;
    $('badgeCustomColor').hidden = S.ui.badgeColor !== 'custom';
    $('logoPreview').hidden = !S.logo;
    if (S.logo) $('logoPreview').src = S.logo;
  }
  const setCustom = (k, v) => commit({ custom: Object.assign({}, S.custom, { [k]: v }) }, { quiet: true, render: renderTweaks });
  const setUi = (k, v, render) => commit({ ui: Object.assign({}, S.ui, { [k]: v }) }, { render: () => { renderOptionalFeatures(); if (render) render(); } });

  /* ---------- appearance: components ---------- */
  function componentChanged(id) {
    return !!S.components[id];
  }
  function componentBadges(comp) {
    const cfg = AP.componentConfig(S, comp.id, S.theme);
    const out = el('span', 'badges');
    if (cfg.variant !== 'default') {
      const v = comp.variants.find((x) => x.id === cfg.variant);
      out.appendChild(el('span', 'badge', v ? v.label : cfg.variant));
    }
    if (cfg.mode !== 'default') out.appendChild(el('span', 'badge mode', AP.COMPONENT_MODE_LABELS[cfg.mode]));
    if (cfg.css) out.appendChild(el('span', 'badge css', 'CSS'));
    return out;
  }
  function updateComponent(id, patch) {
    const cur = Object.assign({}, S.components[id] || {});
    // A deliberate choice in the shared Components settings overrides the value saved only
    // for the active custom theme. Other themes keep their own visual choices.
    if ('variant' in patch && cur.themeVariants) {
      const themeVariants = Object.assign({}, cur.themeVariants);
      delete themeVariants[S.theme];
      if (Object.keys(themeVariants).length) cur.themeVariants = themeVariants;
      else delete cur.themeVariants;
    }
    if ('css' in patch) {
      if (cur.perTheme) cur.themeCss = Object.assign({}, cur.themeCss, { [S.theme]: patch.css });
      else cur.css = patch.css;
      delete patch.css;
    }
    Object.assign(cur, patch);
    const components = Object.assign({}, S.components, { [id]: cur });
    return commit({ components }, { quiet: true });
  }
  async function defaultCss(comp) {
    const res = await fetch(chrome.runtime.getURL('src/styles/components/' + comp.id + '.css'));
    if (!res.ok) throw new Error(res.status);
    const css = await res.text();
    return '/* Predvolené CSS AIS+ pre súčasť „' + comp.name + '“.\n   :root = celá stránka. Uprav, čo potrebuješ, a zvyšok zmaž. */\n'
      + css.replace(/\$/g, ':root');
  }

  function componentItem(comp) {
    const id = comp.id;
    const cfg = AP.componentConfig(S, id, S.theme);
    const raw = S.components[id] || {};
    const det = el('details', 'comp');
    det.dataset.id = id;
    det.open = openComponents.has(id);
    det.addEventListener('toggle', () => { if (det.open) openComponents.add(id); else openComponents.delete(id); });
    const sum = el('summary');
    sum.append(el('span', 'comp-name', comp.name), componentBadges(comp));
    det.appendChild(sum);

    const body = el('div', 'comp-body');
    body.appendChild(el('p', 'note', comp.description));
    const sel = el('p', 'note');
    sel.append('& = ', el('code', '', comp.selector));
    body.appendChild(sel);
    const refresh = () => { sum.replaceChildren(el('span', 'comp-name', comp.name), componentBadges(comp)); };

    const controls = el('div', 'grid2');
    if (comp.variants.length > 1) {
      const label = el('label', 'field', 'Variant');
      const select = el('select');
      for (const v of comp.variants) select.appendChild(new Option(v.label, v.id));
      select.value = cfg.variant;
      select.addEventListener('change', async () => { await updateComponent(id, { variant: select.value }); refresh(); });
      label.appendChild(select);
      controls.appendChild(label);
    }
    if (id !== 'global') {
      const label = el('div', 'field');
      label.appendChild(el('span', '', 'Režim'));
      const seg = el('div', 'seg');
      seg.setAttribute('role', 'group');
      seg.setAttribute('aria-label', 'Režim komponentu ' + comp.name);
      for (const mode of AP.COMPONENT_MODES) {
        const b = button(AP.COMPONENT_MODE_LABELS[mode], '', async () => {
          await updateComponent(id, { mode });
          for (const x of seg.children) x.setAttribute('aria-pressed', String(x === b));
          refresh();
        });
        b.setAttribute('aria-pressed', String(mode === cfg.mode));
        seg.appendChild(b);
      }
      label.appendChild(seg);
      controls.appendChild(label);
    }
    body.appendChild(controls);

    const editorLabel = el('label', 'field');
    editorLabel.appendChild(el('span', '', 'Vlastné CSS'));
    const area = el('textarea', 'code');
    area.rows = 8;
    area.spellcheck = false;
    area.placeholder = id === 'global' ? 'a { text-decoration: underline; }' : '& { --card-radius: 18px; }\na { color: var(--accent); }';
    area.value = cfg.css;
    const status = el('span', 'note');
    const saveCss = debounce(async () => {
      await updateComponent(id, { css: area.value });
      status.textContent = 'Uložené.';
      refresh();
    }, 600);
    area.addEventListener('input', () => { status.textContent = 'Ukladám…'; saveCss(); });
    area.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || e.shiftKey) return;
      e.preventDefault();
      area.setRangeText('  ', area.selectionStart, area.selectionEnd, 'end');
      area.dispatchEvent(new Event('input'));
    });
    editorLabel.appendChild(area);
    body.appendChild(editorLabel);

    const row = el('div', 'inline');
    const theme = AP.getTheme(S.theme, S.customThemes);
    const per = el('label', 'switch small');
    const perBox = el('input');
    perBox.type = 'checkbox';
    perBox.checked = !!raw.perTheme;
    per.append(perBox, el('span', '', 'len pre aktuálnu tému (' + (theme ? theme.name : S.theme) + ')'));
    perBox.addEventListener('change', async () => {
      const cur = Object.assign({}, S.components[id] || {});
      if (perBox.checked) {
        cur.themeCss = Object.assign({}, cur.themeCss, { [S.theme]: area.value });
        cur.css = '';
      } else {
        cur.css = area.value;
      }
      cur.perTheme = perBox.checked;
      await commit({ components: Object.assign({}, S.components, { [id]: cur }) }, { quiet: true });
      refresh();
    });
    row.appendChild(per);
    row.appendChild(el('span', 'spacer'));
    if (id !== 'global') {
      row.appendChild(button('Kopírovať predvolené', 'ghost', async () => {
        try { await copy(await defaultCss(comp), 'Predvolené CSS skopírované'); } catch (e) { toast('CSS sa nepodarilo načítať'); }
      }));
    }
    row.appendChild(button('Obnoviť', 'ghost', async () => {
      if (componentChanged(id) && !confirm('Obnoviť súčasť „' + comp.name + '“? Variant, režim aj vlastné CSS (pre všetky témy) sa vymažú.')) return;
      const components = Object.assign({}, S.components);
      delete components[id];
      await commit({ components }, { render: renderBothTiers });
    }));
    body.appendChild(row);
    body.appendChild(status);

    if (comp.tokens.length) {
      const tokens = el('div', 'tokens');
      tokens.appendChild(el('span', 'note', 'Tokeny (kliknutím skopíruješ):'));
      for (const tk of comp.tokens) {
        const b = button(tk, 'token', () => copy('var(' + tk + ')', 'var(' + tk + ') skopírované'));
        tokens.appendChild(b);
      }
      body.appendChild(tokens);
    }
    det.appendChild(body);
    return det;
  }

  /* The plain tier: only the parts that actually offer a choice, as chips you pick by eye.
     Everything else (mode, CSS, tokens) lives in the developer block below, because a list of
     33 names where 22 ask nothing reads as a wall and tells the reader nothing. */
  const CHOICE_HINTS = {
    scrollbar: 'Posuvník vpravo na stránke',
    header: 'Pruh hore s logom a tvojím menom',
    breadcrumb: 'Riadok s cestou pod hlavičkou',
    tabs: 'Záložky v portáli študenta',
    cards: 'Dlaždice na domovskej stránke',
    notices: 'Žlté a červené oznamy',
    tables: 'Tabuľky s údajmi, napríklad známky',
    buttons: 'Tlačidlá v celom AIS',
    fields: 'Políčka na písanie a rozbaľovacie zoznamy',
    messages: 'Zelené a červené hlásenia po akcii',
    dialogs: 'Vyskakovacie okná',
    apPanels: 'Panely pošty, rozvrhu a úloh od AIS+',
  };

  function choiceRow(comp) {
    const cfg = AP.componentConfig(S, comp.id, S.theme);
    const row = el('div', 'choice');
    const head = el('div', 'choice-head');
    head.append(el('strong', '', comp.name), el('small', '', CHOICE_HINTS[comp.id] || comp.description));
    row.appendChild(head);

    const chips = el('div', 'chips');
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', comp.name);
    const paint = () => {
      const now = AP.componentConfig(S, comp.id, S.theme);
      for (const b of chips.children) b.setAttribute('aria-pressed', String(b.dataset.v === now.variant));
    };
    for (const v of comp.variants) {
      const b = button(v.label, 'chip chip-' + v.id, async () => {
        await updateComponent(comp.id, { variant: v.id });
        paint();
      });
      b.dataset.v = v.id;
      chips.appendChild(b);
    }
    paint();
    row.appendChild(chips);

    const off = el('label', 'switch small');
    const box = el('input');
    box.type = 'checkbox';
    box.checked = cfg.mode !== 'original';
    off.append(box, el('span', '', 'Štýl AIS+'));
    box.addEventListener('change', async () => {
      await updateComponent(comp.id, { mode: box.checked ? 'default' : 'original' });
      chips.hidden = !box.checked;
    });
    chips.hidden = !box.checked;
    row.appendChild(off);
    return row;
  }

  function renderComponentChoices() {
    const c = AP.compute(S);
    const box = $('compChoices');
    box.replaceChildren();
    const fieldset = el('fieldset', 'choices');
    fieldset.disabled = c.locked;
    for (const g of AP.COMPONENT_GROUPS) {
      const items = AP.COMPONENTS.filter((x) => x.group === g.id && x.variants.length > 1);
      if (!items.length) continue;
      const section = el('section', 'choice-group');
      section.appendChild(el('h3', '', g.name));
      for (const comp of items) section.appendChild(choiceRow(comp));
      fieldset.appendChild(section);
    }
    box.appendChild(fieldset);
  }

  function renderBothTiers() { renderComponentChoices(); renderComponents(); }

  function renderComponents() {
    const c = AP.compute(S);
    $('lock').hidden = !c.locked;
    $('unlocked').hidden = !(c.fun && S.funUnlocked);
    const box = $('components');
    box.replaceChildren();
    const q = AP.text ? AP.text.fold($('compFilter').value) : $('compFilter').value.toLowerCase();
    const fold = (s) => (AP.text ? AP.text.fold(s) : s.toLowerCase());
    const onlyChanged = $('compChanged').checked;
    const match = (comp) => (!q || fold(comp.name + ' ' + comp.description + ' ' + comp.selector).includes(q))
      && (!onlyChanged || componentChanged(comp.id));
    const fieldset = el('fieldset', 'comps');
    fieldset.disabled = c.locked;
    const groups = [{ id: '_global', name: 'Celá stránka', items: [AP.COMPONENT_GLOBAL] }]
      .concat(AP.COMPONENT_GROUPS.map((g) => ({ id: g.id, name: g.name, items: AP.COMPONENTS.filter((x) => x.group === g.id) })));
    let shown = 0;
    for (const g of groups) {
      const items = g.items.filter(match);
      if (!items.length) continue;
      const section = el('section', 'comp-group');
      section.appendChild(el('h3', '', g.name));
      for (const comp of items) { section.appendChild(componentItem(comp)); shown++; }
      fieldset.appendChild(section);
    }
    if (!shown) fieldset.appendChild(el('p', 'note', 'Žiadny komponent nezodpovedá filtru.'));
    box.appendChild(fieldset);
  }

  function renderAppearance() {
    renderMode();
    renderStore();
    renderThemeBuilder();
    renderBackground();
    renderTweaks();
    renderComponentChoices();
    renderComponents();
  }

  /* ---------- home ---------- */
  const PANEL_NAMES = { today: 'Dnes', mail: 'Pošta', schedule: 'Rozvrh', todo: 'Úlohy', pomodoro: 'Pomodoro' };
  const PANEL_DESCRIPTIONS = {
    today: 'Dnešné hodiny, lokálne termíny a prehľad pošty.',
    mail: 'Posledné AIS správy a počet neprečítaných.',
    schedule: 'Hodiny na dnes, zajtra alebo celý týždeň.',
    todo: 'Lokálne úlohy, zápočty a skúšky.',
    pomodoro: 'Časovač sústredenia a prestávok.',
  };
  const HOME_PANEL_IDS = Object.keys(PANEL_NAMES);
  function saveHomeOrder(order) {
    const next = order.filter((id) => HOME_PANEL_IDS.includes(id)).slice(0, HOME_PANEL_IDS.length);
    const ui = Object.assign({}, S.ui, { order: next, notificationTile: false });
    for (const id of HOME_PANEL_IDS) ui[id] = next.includes(id);
    commit({ ui }, { render: () => { renderHome(); renderOptionalFeatures(); } });
  }
  function renderLayoutEditor() {
    const grid = $('layoutEditor');
    const add = $('homeAddPanel');
    if (!grid || !add) return;
    grid.dataset.layout = S.ui.layout;
    const order = S.ui.order.filter((id) => HOME_PANEL_IDS.includes(id));
    grid.dataset.count = String(order.length);
    grid.style.setProperty('--home-side-rows', String(Math.max(1, order.length - 1)));
    grid.replaceChildren();
    add.replaceChildren();

    if (!order.length) grid.appendChild(el('p', 'home-layout-empty', 'Domovská stránka je zatiaľ prázdna. Pridaj si aspoň jeden panel.'));

    order.forEach((id, i) => {
      const primary = (S.ui.layout === 'wide' || S.ui.layout === 'side') && i === 2;
      const tile = el('article', 'home-layout-tile slot-' + i + (primary ? ' is-primary' : ''));
      const head = el('div', 'home-layout-tile-head');
      const select = el('select', 'home-layout-tile-select');
      select.setAttribute('aria-label', 'Obsah dlaždice ' + (i + 1));
      for (const [value, name] of Object.entries(PANEL_NAMES)) {
        const option = el('option', '', name);
        option.value = value;
        option.selected = value === id;
        select.appendChild(option);
      }
      select.value = id;
      select.addEventListener('change', () => {
        const next = order.slice();
        const other = next.indexOf(select.value);
        if (other >= 0) {
          next[other] = next[i];
          next[i] = select.value;
        } else {
          next[i] = select.value;
        }
        saveHomeOrder(next);
      });
      const remove = button('Odobrať', 'home-layout-remove', () => {
        const next = order.slice();
        next.splice(i, 1);
        saveHomeOrder(next);
      });
      remove.setAttribute('aria-label', 'Odobrať panel ' + PANEL_NAMES[id] + ' z domovskej stránky');
      head.append(select, remove);
      tile.append(head, el('p', 'home-layout-tile-description', PANEL_DESCRIPTIONS[id]));
      if (primary) tile.setAttribute('aria-label', PANEL_NAMES[id] + ', širšia dlaždica');
      grid.appendChild(tile);
    });

    const missing = HOME_PANEL_IDS.filter((id) => !order.includes(id));
    const count = $('homePanelCount');
    if (count) count.textContent = order.length + ' z ' + HOME_PANEL_IDS.length + ' panelov';
    if (missing.length) {
      const label = el('label', 'home-add-label', 'Pridať panel');
      const select = el('select', 'home-add-select');
      select.id = 'addHomePanel';
      const prompt = el('option', '', 'Vyber panel…');
      prompt.value = '';
      prompt.selected = true;
      select.appendChild(prompt);
      for (const id of missing) {
        const option = el('option', '', PANEL_NAMES[id]);
        option.value = id;
        select.appendChild(option);
      }
      select.addEventListener('change', () => {
        if (!select.value) return;
        saveHomeOrder(order.concat(select.value));
      });
      label.appendChild(select);
      add.appendChild(label);
      add.appendChild(el('small', 'note', 'Odobratý panel môžeš kedykoľvek znovu pridať.'));
    } else {
      add.appendChild(el('small', 'note', 'Všetky dostupné panely sú pridané. Ak niektorý nepotrebuješ, odstráň ho priamo z dlaždice.'));
    }
  }
  function renderHome() {
    $('pomodoroWork').value = S.pomodoro.work;
    $('pomodoroBreak').value = S.pomodoro.brk;
    for (const r of document.querySelectorAll('input[name="layout"]')) r.checked = r.value === S.ui.layout;
    renderLayoutEditor();
    $('scheduleDay').value = S.ui.scheduleDay;
    $('scheduleFormat').value = S.ui.scheduleFormat;
    $('scheduleGroups').value = S.ui.scheduleGroups;
    renderCompose();
    renderLinks();
    renderNativeAisCards();
  }

  async function renderProductivity() {
    renderNotificationBlocks();
    renderNotificationShortcut();
    const status = $('focusModeStatus');
    if (!status) return;
    const stored = await chrome.storage.local.get('ui:focusMode').catch(() => ({}));
    const state = stored['ui:focusMode'] && typeof stored['ui:focusMode'] === 'object' ? stored['ui:focusMode'] : {};
    status.textContent = state.enabled === true
      ? 'Focus Mode je aktuálne zapnutý. Režim môžeš ukončiť priamo v paneli Dnes na stránke AIS.'
      : 'Focus Mode je vypnutý. Zapneš ho v paneli Dnes po výbere otvorenej úlohy.';
    status.dataset.state = state.enabled === true ? 'active' : 'idle';
  }
  function renderCompose() {
    // An input being typed in keeps its own value; re-rendering it would move the caret.
    if (document.activeElement !== $('composeGreeting')) $('composeGreeting').value = S.compose.greeting;
    if (document.activeElement !== $('composeSignature')) $('composeSignature').value = S.compose.signature;
    $('composeOnNew').checked = S.compose.onNew;
    $('composeOnReply').checked = S.compose.onReply;
  }
  // The whole card is saved as one state, so quick edits in two fields cannot overwrite each other.
  const saveCompose = debounce(() => commit({ compose: {
    greeting: $('composeGreeting').value, signature: $('composeSignature').value,
    onNew: $('composeOnNew').checked, onReply: $('composeOnReply').checked,
  } }, { quiet: true }), 300);

  function setLinks(links, render) {
    return commit({ links }, { render: render === false ? null : renderLinks });
  }
  function renderLinks() {
    const box = $('links');
    box.replaceChildren();
    if (!S.links.length) box.appendChild(el('p', 'note', 'Žiadne odkazy.'));
    S.links.forEach((link, i) => {
      const row = el('div', 'link-row');
      const icon = el('select');
      icon.setAttribute('aria-label', 'Ikona');
      for (const [k, label] of Object.entries(AP.ICON_LABELS)) icon.appendChild(new Option(label, k));
      icon.value = link.icon;
      const name = el('input');
      name.value = link.name;
      name.maxLength = 40;
      name.placeholder = 'Názov';
      name.setAttribute('aria-label', 'Názov odkazu');
      const url = el('input');
      url.value = link.url;
      url.placeholder = '/auth/… alebo https://…';
      url.setAttribute('aria-label', 'Adresa odkazu');
      const hide = el('label', 'switch small');
      const hideBox = el('input');
      hideBox.type = 'checkbox';
      hideBox.checked = link.hideOriginal;
      hide.append(hideBox, el('span', '', 'Skryť pôvodný'));
      hide.title = 'Skryje rovnaký odkaz v kartách na domovskej stránke';
      const save = () => {
        const next = { id: link.id, name: name.value, url: url.value, icon: icon.value, hideOriginal: hideBox.checked };
        if (!AP.cleanLink(next)) { toast(AP.cleanUrl(url.value) ? 'Chýba názov' : 'Neplatná adresa'); return; }
        const links = S.links.slice();
        links[i] = next;
        setLinks(links, false);
      };
      for (const x of [icon, name, url, hideBox]) x.addEventListener('change', save);
      const move = (d) => {
        const links = S.links.slice();
        const j = i + d;
        if (j < 0 || j >= links.length) return;
        [links[i], links[j]] = [links[j], links[i]];
        setLinks(links);
      };
      const up = button('↑', 'icon', () => move(-1));
      up.setAttribute('aria-label', 'Posunúť vyššie');
      up.disabled = i === 0;
      const down = button('↓', 'icon', () => move(1));
      down.setAttribute('aria-label', 'Posunúť nižšie');
      down.disabled = i === S.links.length - 1;
      const del = button('×', 'icon', () => setLinks(S.links.filter((_, j) => j !== i)));
      del.setAttribute('aria-label', 'Odstrániť odkaz ' + link.name);
      row.append(icon, name, url, hide, up, down, del);
      box.appendChild(row);
    });
    const presets = $('presets');
    presets.replaceChildren();
    for (const p of AP.PRESETS) {
      if (S.links.some((l) => l.url === p.url)) continue;
      presets.appendChild(button('+ ' + p.name, 'ghost', () => setLinks(S.links.concat(Object.assign({}, p, { id: AP.uid() })))));
    }
  }

  /* ---------- profile ---------- */
  async function originalShot() {
    const r = await chrome.storage.local.get('avatarShot').catch(() => ({}));
    return r.avatarShot && r.avatarShot.data ? r.avatarShot.data : '';
  }
  function placeholderAvatar() {
    const ch = ((P.nick || 'A').match(/[\p{L}\p{N}]/u) || ['A'])[0].toUpperCase();
    const c = AP.compute(S);
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="' + c.vars['--accent']
      + '"/><text x="40" y="42" text-anchor="middle" dominant-baseline="central" font-family="system-ui,sans-serif" font-size="38" fill="'
      + c.vars['--on-accent'] + '">' + ch.replace(/[<&]/g, '') + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  async function renderProfile() {
    // Never rewrite the field while typing: the stored value is trimmed, so a space just typed
    // between two words would vanish on the next save.
    if (document.activeElement !== $('nick') && $('nick').value !== P.nick) $('nick').value = P.nick;
    const av = P.avatar;
    const img = $('avatarPreview');
    const isGif = /^data:image\/gif/.test(av.dataUrl);
    img.style.objectPosition = av.mode === 'custom' && isGif && av.crop ? (50 + av.crop.x * 50) + '% ' + (50 + av.crop.y * 50) + '%' : '';
    $('avEdit').hidden = av.mode !== 'custom';
    img.onerror = () => {
      img.onerror = null;
      img.src = placeholderAvatar();
      $('avStatus').textContent = 'Profilový obrázok sa nepodarilo načítať. Skontroluj súbor alebo URL adresu.';
    };
    img.referrerPolicy = 'no-referrer';
    if (av.mode === 'custom') { img.src = av.dataUrl; $('avStatus').textContent = 'Vlastný obrázok.'; }
    else if (av.mode === 'url') { img.src = av.url; $('avStatus').textContent = 'Obrázok z adresy ' + av.url; }
    else {
      const shot = await originalShot();
      img.src = shot || placeholderAvatar();
      $('avStatus').textContent = shot ? 'Pôvodná fotka (snímka z poslednej návštevy AIS).' : 'Pôvodná fotka sa zobrazí po návšteve AIS.';
    }
  }

  /* ---------- card icons ---------- */
  // The page records the cards and their icons (src/content/icons.js); the pictures themselves are
  // in the profile. Every upload is drawn onto a square canvas, so whatever came in (a photo, an
  // SVG with scripts in it) leaves as a small plain PNG.
  const ICON_MAX = 1024 * 1024;
  const ICON_SIZE = 128;
  const ICON_TYPES = /^image\/(png|jpeg|svg\+xml)$/;
  let iconTarget = '';

  async function iconCatalog() {
    const r = await chrome.storage.local.get('cardIcons').catch(() => ({}));
    return r.cardIcons && Array.isArray(r.cardIcons.cards) ? r.cardIcons.cards : [];
  }
  async function renderIcons() {
    const cards = await iconCatalog();
    const known = new Set(cards.map((c) => c.id));
    // A replaced icon whose card is not on the list (yet) can still be put back.
    const list = cards.concat(Object.keys(P.icons).filter((id) => !known.has(id)).map((id) => ({ id, title: id, icon: '' })));
    const grid = $('iconGrid');
    grid.replaceChildren();
    $('iconsEmpty').hidden = list.length > 0;
    for (const card of list) {
      const own = P.icons[card.id] || '';
      const tile = el('div', 'icon-tile' + (own ? ' custom' : ''));
      const img = el('img');
      img.alt = '';
      if (own || card.icon) img.src = own || card.icon;
      const info = el('div', 'icon-info');
      info.append(el('strong', '', card.title || card.id), el('small', '', own ? 'Vlastná ikona' : 'Pôvodná ikona'));
      const actions = el('div', 'inline');
      const replace = button('Nahradiť', 'primary small', () => { iconTarget = card.id; $('iconFile').click(); });
      replace.setAttribute('aria-label', 'Nahradiť ikonu karty ' + (card.title || card.id));
      actions.appendChild(replace);
      if (own) {
        const reset = button('Pôvodná', 'ghost small', () => setIcon(card.id, ''));
        reset.setAttribute('aria-label', 'Vrátiť pôvodnú ikonu karty ' + (card.title || card.id));
        actions.appendChild(reset);
      }
      tile.append(img, info, actions);
      grid.appendChild(tile);
    }
  }
  function setIcon(id, dataUrl) {
    const icons = Object.assign({}, P.icons);
    if (dataUrl) icons[id] = dataUrl; else delete icons[id];
    return commitProfile({ icons });
  }
  let opaqueIcon = false;   // set by encodeIcon: all four corners of the last icon were opaque
  async function encodeIcon(file, mime) {
    let src = '';
    let blobUrl = '';
    if (mime === 'image/svg+xml') {
      const doc = new DOMParser().parseFromString(await readFile(file, 'text'), 'image/svg+xml');
      const root = doc.documentElement;
      if (!root || root.localName !== 'svg' || doc.querySelector('parsererror')) throw new Error('svg');
      // An SVG without its own size has none as an image either; it gets the target size, and a
      // viewBox from its width and height if it lacks one, so it scales instead of being cropped.
      const w = parseFloat(root.getAttribute('width'));
      const h = parseFloat(root.getAttribute('height'));
      if (!root.getAttribute('viewBox') && w > 0 && h > 0) root.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      root.setAttribute('width', String(ICON_SIZE));
      root.setAttribute('height', String(ICON_SIZE));
      blobUrl = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)], { type: 'image/svg+xml' }));
      src = blobUrl;
    } else src = (await AP.readImageFile(file)).dataUrl;
    try {
      const img = await loadImage(src);
      const iw = img.naturalWidth || ICON_SIZE;
      const ih = img.naturalHeight || ICON_SIZE;
      const k = Math.min(ICON_SIZE / iw, ICON_SIZE / ih);
      const c = el('canvas');
      c.width = ICON_SIZE;
      c.height = ICON_SIZE;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, (ICON_SIZE - iw * k) / 2, (ICON_SIZE - ih * k) / 2, iw * k, ih * k);
      // Corner pixels tell whether the picture brings its own background.
      const px = [[0, 0], [ICON_SIZE - 1, 0], [0, ICON_SIZE - 1], [ICON_SIZE - 1, ICON_SIZE - 1]].map(([x, y]) => ctx.getImageData(x, y, 1, 1).data[3]);
      opaqueIcon = px.every((a) => a > 250);
      return c.toDataURL('image/png');
    } finally {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    }
  }
  async function onIconFile(e) {
    const file = e.target.files[0];
    e.target.value = '';
    const id = iconTarget;
    iconTarget = '';
    if (!file || !id) return;
    if (file.size > ICON_MAX) { toast('Ikona môže mať najviac 1 MB'); return; }
    // The file's content decides, not File.type: some systems report an empty or odd MIME type.
    const mime = await AP.imageMime(file, { svg: true }).catch(() => '');
    if (!ICON_TYPES.test(mime)) { toast('Ikona musí byť PNG, JPEG alebo SVG'); return; }
    try {
      await setIcon(id, await encodeIcon(file, mime));
      if (opaqueIcon) toast('Ikona nemá priehľadné pozadie, preto okolo nej bude viditeľný štvorec. Lepšie je PNG alebo SVG s priehľadným pozadím.', 6000);
    } catch (_) { toast('Obrázok sa nepodarilo načítať'); }
  }

  /* ---------- custom page background ---------- */
  const BG_MODES = ['light', 'dark'];
  const fmtRatio = (r) => r.toFixed(1).replace('.', ',') + ':1';

  /** How the text will read on this slot's picture, with the one change that would help. */
  function bgVerdict(mode) {
    const c = AP.compute(Object.assign({}, S, { mode }));
    const slot = P.background[mode] || {};
    if (slot.dataUrl && !AP.wallpaperFits(slot.dataUrl)) {
      return { text: 'Tento obrázok je na zobrazenie príliš veľký, preto sa na stránke AIS neukáže. Nahraj ho znova a AIS+ ho zmenší.', fix: null };
    }
    const a = AP.wallpaperAdvice(c, slot);
    if (!a) return { text: 'Kontrast sa vyhodnotí po načítaní obrázka.', fix: null };
    if (a.ok) return { text: 'Text je na tomto pozadí dobre čitateľný (kontrast ' + fmtRatio(a.contrast) + ').', fix: null };
    if (a.needDim != null) {
      return {
        text: 'Text bude dobre čitateľný od sýtosti ' + a.needDim + ' % (teraz kontrast ' + fmtRatio(a.contrast) + ').',
        fix: { label: 'Nastaviť ' + a.needDim + ' %', patch: { dim: a.needDim } },
      };
    }
    return {
      text: 'S touto prekrývajúcou farbou nebude text v tomto režime dobre čitateľný (kontrast ' + fmtRatio(a.contrast) + ').',
      fix: a.tintOk ? null : { label: 'Použiť farbu témy', patch: { tint: '' } },
    };
  }

  function renderBackground() {
    const c = AP.compute(S);
    // Most fun themes paint their own background and skinless ones leave AIS's page alone, so the
    // option exists for the general themes and the glass fun themes built to sit on a picture.
    $('bgCard').hidden = false;
    const supportNote = $('bgSupportNote');
    supportNote.hidden = !!c.allowsWallpaper;
    supportNote.textContent = c.skinless ? 'Aktuálna téma nemení vzhľad stránky, preto sa tapeta zatiaľ nezobrazuje. Vyber inú tému a uložený obrázok zostane zachovaný.' : 'Aktuálna zábavná téma má vlastné pozadie a nepodporuje tapetu. Uložený obrázok zostane zachovaný pre podporované témy.';
    let any = false;
    for (const mode of BG_MODES) {
      const bg = P.background[mode];
      const on = !!bg.dataUrl;
      any = any || on;
      const img = $('bgPreview-' + mode);
      $('bgDim-' + mode).value = bg.dim;
      // The colour input has no empty state, so with no tint picked it shows the theme's own page
      // colour, which is what the wallpaper is actually tinted with.
      $('bgTint-' + mode).value = bg.tint || AP.compute(Object.assign({}, S, { mode })).vars['--bg'] || '#ffffff';
      $('bgTintReset-' + mode).disabled = !bg.tint;
      $('bgRemove-' + mode).disabled = !on;
      $('bgExtras-' + mode).hidden = !on;
      const status = $('bgStatus-' + mode);
      const fix = $('bgFix-' + mode);
      if (on) {
        img.src = bg.dataUrl;
        img.hidden = false;
        const v = bgVerdict(mode);
        status.textContent = v.text;
        fix.hidden = !v.fix;
        if (v.fix) {
          fix.textContent = v.fix.label;
          fix.onclick = () => setBackgroundSlot(mode, v.fix.patch);
        }
      } else {
        img.hidden = true;
        status.textContent = 'Žiadne vlastné pozadie.';
        fix.hidden = true;
      }
    }
    $('bgGlass').checked = P.background.glass;
    $('bgGlassQuality').value = P.background.glassQuality;
    $('bgQualityRow').hidden = !P.background.glass;
    $('bgGlassBox').hidden = !S.enabled || c.skinless;
  }
  function setBackground(patch) {
    return commitProfile({ background: Object.assign({}, P.background, patch) });
  }
  function setBackgroundSlot(mode, patch) {
    return setBackground({ [mode]: Object.assign({}, P.background[mode], patch) });
  }
  // Shared validator detects the actual file signature (not just File.type) and prepares a
  // compact high-quality copy for browser storage. Animated GIFs remain animated.
  async function encodeBackground(file) {
    return AP.prepareWallpaper(file);
  }


  /* Crop editor. Static images are re-encoded to a 256 px square, so AIS shows exactly
     what the preview shows. Animated GIFs keep their bytes; only the focus point is stored. */
  const crop = { img: null, gif: false, dataUrl: '', source: '', zoom: 1, x: 0, y: 0 };
  function cropGeometry(size) {
    const w = crop.img.naturalWidth, h = crop.img.naturalHeight;
    const scale = (size / Math.min(w, h)) * crop.zoom;
    const dw = w * scale, dh = h * scale;
    return { dw, dh, dx: ((size - dw) / 2) * (1 + crop.x), dy: ((size - dh) / 2) * (1 + crop.y) };
  }
  function drawCrop(ctx, size, mask) {
    const g = cropGeometry(size);
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    if (!mask) { ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); ctx.clip(); }
    ctx.drawImage(crop.img, g.dx, g.dy, g.dw, g.dh);
    ctx.restore();
    if (mask) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.beginPath();
      ctx.rect(0, 0, size, size);
      ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
      ctx.fill('evenodd');
      ctx.strokeStyle = 'rgba(255,255,255,.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  function redrawCrop() {
    const c = $('cropCanvas');
    drawCrop(c.getContext('2d'), c.width, true);
    const p = $('cropPreview');
    drawCrop(p.getContext('2d'), p.width, false);
    $('cropZoom').value = crop.zoom;
  }
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  function panBy(px, py) {
    const size = $('cropCanvas').clientWidth || 320;
    const g = cropGeometry(size);
    if (g.dw > size) crop.x = clamp(crop.x - (2 * px) / (g.dw - size), -1, 1);
    if (g.dh > size) crop.y = clamp(crop.y - (2 * py) / (g.dh - size), -1, 1);
    redrawCrop();
  }
  function zoomTo(z) {
    if (crop.gif) return;
    crop.zoom = clamp(z, 1, 4);
    redrawCrop();
  }
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('image'));
      img.src = src;
    });
  }
  function encode(canvas) {
    const webp = canvas.toDataURL('image/webp', 0.9);
    return /^data:image\/webp/.test(webp) ? webp : canvas.toDataURL('image/png');
  }
  async function openCropper(dataUrl, gif, initial) {
    crop.img = await loadImage(dataUrl);
    crop.gif = gif;
    crop.dataUrl = dataUrl;
    crop.zoom = initial ? initial.zoom : 1;
    crop.x = initial ? initial.x : 0;
    crop.y = initial ? initial.y : 0;
    if (gif) crop.zoom = 1;
    $('cropZoom').disabled = gif;
    $('cropNote').textContent = gif
      ? 'Animovaný GIF: ťahaním vyber časť, ktorá sa zobrazí. Priblíženie by animáciu zrušilo, preto nie je dostupné.'
      : 'Ťahaj obrázok myšou alebo šípkami, koliesko alebo posuvník mení priblíženie.';
    if (!gif) {
      // Keep a downscaled source so the crop can be changed later without re-uploading.
      const max = 1024;
      const k = Math.min(1, max / Math.max(crop.img.naturalWidth, crop.img.naturalHeight));
      if (k < 1 || !/^data:image\/(?:png|jpeg|webp)/.test(dataUrl)) {
        const c = el('canvas');
        c.width = Math.round(crop.img.naturalWidth * k);
        c.height = Math.round(crop.img.naturalHeight * k);
        c.getContext('2d').drawImage(crop.img, 0, 0, c.width, c.height);
        crop.source = encode(c);
        crop.img = await loadImage(crop.source);
      } else crop.source = dataUrl;
    } else crop.source = '';
    $('cropper').hidden = false;
    redrawCrop();
    $('cropStage').focus();
  }
  async function saveCrop() {
    const cropData = { zoom: crop.zoom, x: crop.x, y: crop.y };
    if (crop.gif) {
      await commitProfile({ avatar: { mode: 'custom', dataUrl: crop.dataUrl, url: '', source: '', crop: cropData } });
    } else {
      const c = el('canvas');
      c.width = c.height = 256;
      const ctx = c.getContext('2d');
      const g = cropGeometry(256);
      ctx.drawImage(crop.img, g.dx, g.dy, g.dw, g.dh);
      await commitProfile({ avatar: { mode: 'custom', dataUrl: encode(c), url: '', source: crop.source, crop: cropData } });
    }
    $('cropper').hidden = true;
  }
  function bindCropper() {
    const stage = $('cropStage');
    let drag = null;
    stage.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; stage.setPointerCapture(e.pointerId); });
    stage.addEventListener('pointermove', (e) => {
      if (!drag) return;
      panBy(e.clientX - drag.x, e.clientY - drag.y);
      drag = { x: e.clientX, y: e.clientY };
    });
    stage.addEventListener('pointerup', () => { drag = null; });
    stage.addEventListener('pointercancel', () => { drag = null; });
    stage.addEventListener('wheel', (e) => { e.preventDefault(); zoomTo(crop.zoom * Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
    stage.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 40 : 10;
      const map = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
      if (map[e.key]) { e.preventDefault(); panBy(...map[e.key]); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomTo(crop.zoom * 1.1); }
      else if (e.key === '-') { e.preventDefault(); zoomTo(crop.zoom / 1.1); }
      else if (e.key === 'Enter') { e.preventDefault(); saveCrop(); }
      else if (e.key === 'Escape') { e.preventDefault(); $('cropper').hidden = true; }
    });
    $('cropZoom').addEventListener('input', () => zoomTo(Number($('cropZoom').value)));
    $('cropSave').addEventListener('click', saveCrop);
    $('cropCancel').addEventListener('click', () => { $('cropper').hidden = true; });
  }

  /* ---------- keybinds ---------- */
  function actionOptions(select, current) {
    const groups = {};
    for (const a of AP.ACTIONS) (groups[a.group] = groups[a.group] || []).push([a.id, a.name]);
    if (S.links.length) groups['Odkazy'] = S.links.map((l) => ['goLink:' + l.id, 'Otvoriť: ' + l.name]);
    for (const [name, items] of Object.entries(groups)) {
      const og = el('optgroup');
      og.label = name;
      for (const [id, label] of items) og.appendChild(new Option(label, id));
      select.appendChild(og);
    }
    select.value = current;
  }
  const isMac = /Mac/i.test(navigator.platform || navigator.userAgent);
  const prettyCombo = (c) => c.split('+').map((k) => (k === 'Mod' ? (isMac ? '⌘' : 'Ctrl') : k.replace(/^Digit/, ''))).join(' + ');
  function renderNotificationShortcut() {
    const buttonEl = $('notificationShortcut');
    if (!buttonEl) return;
    const current = S.keybinds.find((item) => item.action === 'toggleNotifications');
    buttonEl.textContent = current ? prettyCombo(current.combo) : 'Nastaviť skratku';
    buttonEl.onclick = () => {
      const status = $('notificationShortcutStatus');
      buttonEl.textContent = 'Stlač kombináciu…';
      if (status) status.textContent = 'Stlač novú kombináciu. Esc zruší zmenu.';
      const onKey = (event) => {
        event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
        if (event.key === 'Escape') { finish(); renderNotificationShortcut(); return; }
        const combo = AP.comboFromEvent(event);
        if (!combo) return;
        if (!AP.isValidCombo(combo) || AP.isReservedCombo(combo)) {
          if (status) status.textContent = 'Túto skratku prehliadač nepovoľuje. Vyber inú kombináciu.';
          finish(); renderNotificationShortcut(); return;
        }
        const old = S.keybinds.find((item) => item.action === 'toggleNotifications');
        const next = S.keybinds.filter((item) => item.action !== 'toggleNotifications');
        next.push({ id: old ? old.id : 'kb-notifications', combo, action: 'toggleNotifications' });
        const conflict = AP.findKeybindConflict(next);
        if (conflict) {
          if (status) status.textContent = 'Skratka ' + prettyCombo(conflict) + ' je už priradená inej akcii.';
          finish(); renderNotificationShortcut(); return;
        }
        finish();
        commit({ keybinds: next }, { render: () => { renderKeybinds(); renderNotificationShortcut(); } })
          .then((ok) => { if (status) status.textContent = ok ? 'Skratka uložená.' : 'Skratku sa nepodarilo uložiť.'; })
          .catch(() => { if (status) status.textContent = 'Skratku sa nepodarilo uložiť.'; });
      };
      const finish = () => document.removeEventListener('keydown', onKey, true);
      document.addEventListener('keydown', onKey, true);
    };
  }
  function saveKeybinds(list) {
    const conflict = AP.findKeybindConflict(list);
    if (conflict) { $('keybindStatus').textContent = 'Skratka ' + prettyCombo(conflict) + ' je použitá dvakrát.'; return; }
    $('keybindStatus').textContent = '';
    commit({ keybinds: list }, { render: renderKeybinds });
  }
  function renderKeybinds() {
    const box = $('keybinds');
    box.replaceChildren();
    S.keybinds.forEach((kb, i) => {
      const row = el('div', 'kb-row');
      const select = el('select');
      select.setAttribute('aria-label', 'Akcia');
      actionOptions(select, kb.action);
      select.addEventListener('change', () => saveKeybinds(S.keybinds.map((k, j) => (j === i ? Object.assign({}, k, { action: select.value }) : k))));
      const rec = button(prettyCombo(kb.combo), 'combo');
      rec.setAttribute('aria-label', 'Skratka ' + prettyCombo(kb.combo) + ', kliknutím zmeníš');
      rec.addEventListener('click', () => {
        rec.textContent = 'Stlač kombináciu…';
        rec.classList.add('recording');
        const onKey = (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (e.key === 'Escape') return done();
          if (e.key === 'Backspace') { done(); return saveKeybinds(S.keybinds.filter((_, j) => j !== i)); }
          const combo = AP.comboFromEvent(e);
          if (!combo) return;
          if (AP.isReservedCombo(combo)) { $('keybindStatus').textContent = prettyCombo(combo) + ' patrí prehliadaču, vyber inú.'; return; }
          done();
          saveKeybinds(S.keybinds.map((k, j) => (j === i ? Object.assign({}, k, { combo }) : k)));
        };
        const done = () => {
          document.removeEventListener('keydown', onKey, true);
          rec.classList.remove('recording');
          rec.textContent = prettyCombo(kb.combo);
        };
        document.addEventListener('keydown', onKey, true);
        rec.addEventListener('blur', done, { once: true });
      });
      const del = button('×', 'icon', () => saveKeybinds(S.keybinds.filter((_, j) => j !== i)));
      del.setAttribute('aria-label', 'Odstrániť skratku');
      row.append(select, rec, del);
      box.appendChild(row);
    });
  }
  function addKeybind() {
    // The validator wants the browser's own KeyboardEvent.code for digits ('Digit1'), not the bare
    // digit — that is how comboFromEvent records a live key press. A bare '1' here used to fail
    // isValidCombo silently: normalize() would drop the new row on the very next save, so the
    // button looked like it did nothing.
    const free = ['Alt+Shift+Digit1', 'Alt+Shift+Digit2', 'Alt+Shift+Digit3', 'Alt+Shift+Digit4', 'Alt+Shift+Digit5', 'Alt+Shift+Digit6'].find((c) => !S.keybinds.some((k) => k.combo === c));
    if (!free) { toast('Najprv zmeň niektorú z nových skratiek'); return; }
    saveKeybinds(S.keybinds.concat({ id: AP.uid(), combo: free, action: 'openSettings' }));
  }

  /* ---------- demo, diagnostics, updates ---------- */
  function renderDemo() {
    const d = AP.demo.profile;
    $('demo').checked = P.demo;
    $('demoName').textContent = d.name;
    $('demoStudy').textContent = d.study;
    $('demoAvatar').src = d.avatar;
    $('demoBanner').hidden = !P.demo;
  }
  function renderDev() {
    $('updateCheck').checked = S.updateCheck;
    $('checkNow').disabled = !S.updateCheck;
  }
  async function checkNow() {
    const link = $('updateLink');
    link.hidden = true;
    if (!S.updateCheck) { $('updateStatus').textContent = 'Najprv povoľ kontrolu aktualizácií.'; return; }
    $('updateStatus').textContent = 'Žiadam o jednorazový prístup na GitHub…';
    let granted = false;
    try {
      // Called directly from the user's click handler so Chrome can honour the gesture.
      // The manifest declares only this optional origin; no broad host access is requested.
      granted = await chrome.permissions.request({ origins: ['https://api.github.com/*'] });
    } catch (error) {
      AP.warn('update permission', error);
    }
    if (!granted) {
      $('updateStatus').textContent = 'Prístup na api.github.com nebol povolený. AIS+ bez neho aktualizácie nekontroluje.';
      return;
    }
    $('updateStatus').textContent = 'Kontrolujem…';
    const r = await chrome.runtime.sendMessage({ type: 'update-check', force: true }).catch(() => null);
    if (!r || !r.ok) {
      $('updateStatus').textContent = r && r.status === 'off' ? 'Kontrola je vypnutá.'
        : r && r.status === 'permission' ? 'Chýba oprávnenie na api.github.com.' : 'Kontrola zlyhala.';
      return;
    }
    if (r.available) {
      $('updateStatus').textContent = 'K dispozícii je verzia ' + r.version + ' (máš ' + r.current + ').';
      link.href = r.url;
      link.hidden = false;
    } else $('updateStatus').textContent = 'Máš najnovšiu verziu (' + r.current + ').';
  }
  function diagnostics() {
    const m = chrome.runtime.getManifest();
    const c = AP.compute(S);
    return JSON.stringify({
      app: 'AIS+', version: m.version_name || m.version, browser: navigator.userAgent,
      theme: S.theme, mode: c.mode, locked: c.locked, enabled: S.enabled,
      disabledPages: S.disabledPages.length, links: S.links.length, keybinds: S.keybinds.map((k) => k.action + '=' + k.combo),
      components: Object.fromEntries(Object.entries(S.components).map(([id, cfg]) => [id, {
        variant: cfg.variant || 'default', mode: cfg.mode || 'default', cssBytes: (cfg.css || '').length, perTheme: !!cfg.perTheme,
      }])),
      ui: safeUi(S.ui),
    }, null, 2);
  }

  /* The report says the diagnostics carry no data from AIS, so it has to be true. Most of `ui`
     is switches and is fine as it stands, but three entries are filled from what the user sees
     in AIS: the group filter is typed by hand and names a study group, which on its own can
     point at one person in a year, and the two hidden-item lists spell out which cards and
     notices somebody chose to hide. None of that helps with a bug, so only the shape goes in. */
  function safeUi(ui) {
    const out = { ...ui };
    out.scheduleGroups = ui.scheduleGroups ? `(nastavený, ${ui.scheduleGroups.length} znakov)` : '';
    out.hiddenAisCards = `(${ui.hiddenAisCards.length})`;
    out.hiddenNoticeTypes = `(${ui.hiddenNoticeTypes.length})`;
    return out;
  }

  /* ---------- backup ---------- */
  async function importSettings(file) {
    let data;
    try { data = JSON.parse(await readFile(file, 'text')); } catch (_) { toast('Súbor nie je platný JSON'); return; }
    if (!data || typeof data !== 'object' || data.app !== 'AIS+') { toast('Toto nie je záloha AIS+'); return; }
    if (!confirm('Nahradiť aktuálne nastavenia zálohou?')) return;
    await replaceAll(AP.normalize(data), { render: renderAll });
  }
  /* A theme comes as theme.json, theme.json with theme.css next to it (picked together), or a zip
     holding them. Zips are read here with the browser's own inflate, stored and deflated entries
     only, which is what every zip tool writes. */
  const THEME_FILE_MAX = 2 * 1024 * 1024;
  async function unzip(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const dv = new DataView(buf.buffer);
    let end = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { end = i; break; }
    }
    if (end < 0) throw new Error('zip');
    const count = dv.getUint16(end + 10, true);
    let p = dv.getUint32(end + 16, true);
    const out = [];
    for (let n = 0; n < count && n < 50; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('zip');
      const method = dv.getUint16(p + 10, true);
      const csize = dv.getUint32(p + 20, true);
      const usize = dv.getUint32(p + 24, true);
      const nlen = dv.getUint16(p + 28, true);
      const skip = dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
      const at = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nlen));
      p += 46 + nlen + skip;
      const base = name.split('/').pop();
      if (!base || base.startsWith('.') || name.includes('__MACOSX') || usize > THEME_FILE_MAX) continue;
      const start = at + 30 + dv.getUint16(at + 26, true) + dv.getUint16(at + 28, true);
      const data = buf.subarray(start, start + csize);
      let bytes;
      if (method === 0) bytes = data;
      else if (method === 8) bytes = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      else continue;
      out.push({ name: base, text: new TextDecoder().decode(bytes) });
    }
    return out;
  }
  async function importTheme(files) {
    let entries = [];
    try {
      for (const f of files) {
        if (f.size > THEME_FILE_MAX) { toast('Súbor ' + f.name + ' je príliš veľký'); return; }
        if (/\.zip$/i.test(f.name) || f.type === 'application/zip') entries = entries.concat(await unzip(f));
        else entries.push({ name: f.name, text: await readFile(f, 'text') });
      }
    } catch (_) { toast('Súbor sa nepodarilo prečítať'); return; }
    const json = entries.find((e) => /\.json$/i.test(e.name));
    if (!json) { toast('Chýba súbor theme.json'); return; }
    let data;
    try { data = JSON.parse(json.text); } catch (_) { toast(json.name + ' nie je platný JSON'); return; }
    const css = entries.filter((e) => /\.css$/i.test(e.name)).map((e) => e.text).join('\n');
    if (css && data && typeof data === 'object') {
      const own = Array.isArray(data.css) ? data.css.join('\n') : (data.css || '');
      data.css = [own, css].filter(Boolean).join('\n');
    }
    const theme = AP.validateTheme(data);
    if (!theme) { toast('Téma musí mať 12 farieb pre tmavú aj svetlú paletu'); return; }
    const slug = AP.text ? AP.text.fold(theme.name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 14) : 'tema';
    let id = 'c-' + (slug || 'tema');
    for (let n = 2; S.customThemes[id] && n < 100; n++) id = 'c-' + (slug || 'tema').slice(0, 11) + '-' + n;
    await commit({ customThemes: Object.assign({}, S.customThemes, { [id]: theme }), theme: id }, { render: renderAppearance });
    toast('Téma „' + theme.name + '“ je nahratá a zapnutá');
  }

  /* ---------- wiring ---------- */
  function bind() {
    bindSupport();
    $('undoSettings').addEventListener('click', undoChange);
    $('redoSettings').addEventListener('click', redoChange);
    updateHistoryButtons();
    $('enabled').addEventListener('change', (e) => commit({ enabled: e.target.checked }));
    $('mode').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-value]');
      if (b && !b.disabled) commit({ mode: b.dataset.value }, { render: renderAppearance });
    });
    $('modeQuickToggle').addEventListener('click', toggleAdminMode);
    $('modeScheduleEnabled').addEventListener('change', () => commit({ modeSchedule: Object.assign({}, S.modeSchedule, { enabled: $('modeScheduleEnabled').checked }) }, { render: renderAppearance }));
    $('modeLightAt').addEventListener('change', () => commit({ modeSchedule: Object.assign({}, S.modeSchedule, { lightAt: $('modeLightAt').value }) }, { render: renderAppearance }));
    $('modeDarkAt').addEventListener('change', () => commit({ modeSchedule: Object.assign({}, S.modeSchedule, { darkAt: $('modeDarkAt').value }) }, { render: renderAppearance }));

    const color = (key) => debounce(() => setCustom(key, $(key).value), 250);
    $('accent').addEventListener('input', color('accent'));
    $('link').addEventListener('input', color('link'));
    $('radius').addEventListener('input', () => { $('radiusValue').textContent = $('radius').value + ' px'; });
    $('radius').addEventListener('change', () => setCustom('radius', Number($('radius').value)));
    for (const b of document.querySelectorAll('[data-reset]')) b.addEventListener('click', () => setCustom(b.dataset.reset, ''));
    $('font').addEventListener('change', () => {
      if ($('font').value === '__custom') { $('fontCustom').hidden = false; $('fontCustom').focus(); return; }
      setCustom('font', $('font').value);
    });
    $('fontCustom').addEventListener('change', () => setCustom('font', $('fontCustom').value));

    document.querySelectorAll('[data-optional-setting]').forEach((input) => {
      input.addEventListener('change', () => {
        const key = input.dataset.optionalSetting;
        if (HOME_PANEL_IDS.includes(key)) {
          const order = S.ui.order.slice().filter((id) => HOME_PANEL_IDS.includes(id));
          const next = input.checked ? (order.includes(key) ? order : order.concat(key)) : order.filter((id) => id !== key);
          saveHomeOrder(next);
        } else setUi(key, input.hasAttribute('data-invert') ? !input.checked : input.checked, renderOptionalFeatures);
      });
    });
    $('badgeColor').addEventListener('change', (e) => { setUi('badgeColor', e.target.value, renderTweaks); $('badgeCustomColor').hidden = e.target.value !== 'custom'; });
    $('badgeCustomColor').addEventListener('input', debounce((e) => setUi('badgeCustomColor', e.target.value), 120));
    $('logoPick').addEventListener('click', () => $('logoFile').click());
    $('logoFile').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      const data = await readFile(file);
      if (data.length > 60000) { toast('Logo je príliš veľké (max. 40 kB)'); return; }
      await commit({ logo: data }, { render: renderTweaks });
      if (!S.logo) toast('Nepodporovaný formát loga');
    });
    $('logoClear').addEventListener('click', () => commit({ logo: '' }, { render: renderTweaks }));

    $('unlock').addEventListener('click', () => {
      if (confirm('Zábavné témy počítajú s vlastným vzhľadom súčastí. Zmeny v komponentoch ich môžu rozbiť. Pokračovať?')) commit({ funUnlocked: true }, { render: renderBothTiers });
    });
    $('relock').addEventListener('click', () => commit({ funUnlocked: false }, { render: renderBothTiers }));
    $('compFilter').addEventListener('input', debounce(renderComponents, 150));
    $('compChanged').addEventListener('change', renderComponents);

    const setPomodoro = (field, input, lo, hi) => input.addEventListener('change', () => {
      const n = Math.min(hi, Math.max(lo, Math.round(Number(input.value) || 0)));
      input.value = n;
      commit({ pomodoro: Object.assign({}, S.pomodoro, { [field]: n }) });
    });
    setPomodoro('work', $('pomodoroWork'), 1, 120);
    setPomodoro('brk', $('pomodoroBreak'), 1, 60);
    for (const r of document.querySelectorAll('input[name="layout"]')) r.addEventListener('change', (e) => { if (e.target.checked) setUi('layout', e.target.value, renderHome); });
    $('scheduleDay').addEventListener('change', (e) => setUi('scheduleDay', e.target.value));
    $('scheduleFormat').addEventListener('change', (e) => setUi('scheduleFormat', e.target.value));
    $('scheduleGroups').addEventListener('change', (e) => setUi('scheduleGroups', e.target.value.trim()));
    $('addLink').addEventListener('click', () => {
      setLinks(S.links.concat({ id: AP.uid(), name: 'Nový odkaz', url: '/auth/', icon: 'link', hideOriginal: false }));
    });

    $('nick').addEventListener('input', debounce(() => commitProfile({ nick: $('nick').value }), 500));
    $('avUpload').addEventListener('click', () => $('avFile').click());
    $('avFile').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      const mime = await AP.imageMime(file).catch(() => '');
      if (!mime) { toast('Podporované sú JPG, PNG, WebP, GIF a AVIF'); return; }
      const gif = mime === 'image/gif';
      if (file.size > (gif ? 2 : 15) * 1024 * 1024) { toast(gif ? 'GIF môže mať najviac 2 MB' : 'Obrázok môže mať najviac 15 MB'); return; }
      try { await openCropper((await AP.readImageFile(file)).dataUrl, gif, null); } catch (_) { toast('Obrázok sa nepodarilo načítať'); }
    });
    $('avEdit').addEventListener('click', async () => {
      const av = P.avatar;
      const gif = /^data:image\/gif/.test(av.dataUrl);
      try { await openCropper(gif ? av.dataUrl : av.source || av.dataUrl, gif, av.crop); } catch (_) { toast('Obrázok sa nepodarilo načítať'); }
    });
    $('avUrl').addEventListener('click', async () => {
      const url = prompt('Adresa obrázka (https://…):', P.avatar.url || '');
      if (url == null) return;
      const value = url.trim();
      if (!/^https:\/\/[^\s]+$/i.test(value)) { toast('Adresa musí začínať https://'); return; }
      try {
        await loadImage(value);
        await commitProfile({ avatar: { mode: 'url', url: value } });
      } catch (_) { toast('Z tejto adresy sa obrázok nepodarilo načítať'); }
    });
    $('avOriginal').addEventListener('click', () => commitProfile({ avatar: { mode: 'original' } }));
    bindCropper();

    for (const mode of BG_MODES) {
      $('bgUpload-' + mode).addEventListener('click', () => $('bgFile-' + mode).click());
      $('bgFile-' + mode).addEventListener('change', async (e) => {
        const file = e.target.files[0];
        e.target.value = '';
        if (!file) return;
        try {
          const prepared = await encodeBackground(file);
          const saved = await setBackgroundSlot(mode, { dataUrl: prepared.dataUrl, stats: prepared.stats });
          if (!saved) toast('Pozadie sa nepodarilo uložiť. Skús menší obrázok alebo skontroluj úložisko.');
        } catch (error) {
          AP.warn('wallpaper upload', error);
          toast(AP.wallpaperError(error));
        }
      });
      // Removing the picture keeps the dim and tint, so putting another one in doesn't mean
      // setting it all up again.
      $('bgRemove-' + mode).addEventListener('click', () => setBackgroundSlot(mode, { dataUrl: '', stats: null }));
      $('bgDim-' + mode).addEventListener('input', debounce(() => setBackgroundSlot(mode, { dim: Number($('bgDim-' + mode).value) }), 200));
      $('bgTint-' + mode).addEventListener('input', debounce(() => setBackgroundSlot(mode, { tint: $('bgTint-' + mode).value }), 200));
      $('bgTintReset-' + mode).addEventListener('click', () => setBackgroundSlot(mode, { tint: '' }));
    }
    $('iconFile').addEventListener('change', onIconFile);
    for (const id of ['composeGreeting', 'composeSignature']) $(id).addEventListener('input', saveCompose);
    for (const id of ['composeOnNew', 'composeOnReply']) $(id).addEventListener('change', saveCompose);
    $('bgGlass').addEventListener('change', () => setBackground({ glass: $('bgGlass').checked }));
    $('bgGlassQuality').addEventListener('change', () => setBackground({ glassQuality: $('bgGlassQuality').value }));

    $('colorblind').addEventListener('change', (e) => setUi('colorblind', e.target.value));

    $('addKeybind').addEventListener('click', addKeybind);
    $('resetKeybinds').addEventListener('click', () => saveKeybinds(AP.DEFAULTS.keybinds.map((k) => Object.assign({}, k))));

    $('exportSettings').addEventListener('click', () => {
      download('ais-plus-nastavenia.json', JSON.stringify(AP.exportState(S), null, 2), 'application/json');
    });
    $('importSettings').addEventListener('click', () => $('settingsFile').click());
    $('settingsFile').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importSettings(f); });
    $('importTheme').addEventListener('click', () => $('themeFile').click());
    $('themeFile').addEventListener('change', (e) => { const files = [...e.target.files]; e.target.value = ''; if (files.length) importTheme(files); });
    $('customThemeName').addEventListener('input', () => { if (themeDraft) themeDraft.name = $('customThemeName').value; });
    window.addEventListener('beforeunload', clearThemePreview);
    $('customThemeMode').addEventListener('change', () => { themeDraftMode = $('customThemeMode').value === 'dark' ? 'dark' : 'light'; renderThemeBuilder(); });
    $('customThemeFont').addEventListener('change', () => { if (!themeDraft) return; themeDraftDirty = true; themeDraft.font = $('customThemeFont').value; updateThemePreview(); });
    $('customThemeRadius').addEventListener('input', () => {
      if (!themeDraft) return;
      themeDraftDirty = true;
      themeDraft.radius = Math.max(0, Math.min(28, Number($('customThemeRadius').value) || 0));
      $('customThemeRadiusValue').textContent = themeDraft.radius + ' px';
      updateThemePreview();
    });
    $('saveCustomTheme').addEventListener('click', saveThemeDraft);
    // Opens AIS (the school site used last) with the editor panel; colours are picked on the real page.
    $('editOnAis').addEventListener('click', async () => {
      const r = await chrome.storage.local.get('ap:last-origin').catch(() => ({}));
      const last = String(r['ap:last-origin'] || '');
      const known = AP.text.AIS_HOSTS.some((host) => last === 'https://' + host);
      const origin = known ? last : AP.text.aisOrigin();
      chrome.tabs.create({ url: origin + '/auth/?lang=sk#ap-theme-editor' });
    });
    $('resetCustomThemeDraft').addEventListener('click', () => { resetThemeDraft(); renderThemeBuilder(); toast('Predvolené hodnoty témy obnovené v editore'); });
    $('copyPrompt').addEventListener('click', async () => {
      try { await copy(await (await fetch(chrome.runtime.getURL('docs/theme-prompt.md'))).text(), 'Zadanie pre AI skopírované'); } catch (_) { toast('Zadanie sa nepodarilo načítať'); }
    });
    $('copyThemeStructure').addEventListener('click', async () => {
      try { await copy(await (await fetch(chrome.runtime.getURL('docs/theme-template.md'))).text(), 'Štruktúra témy skopírovaná'); } catch (_) { toast('Štruktúru sa nepodarilo načítať'); }
    });

    $('demo').addEventListener('change', (e) => commitProfile({ demo: e.target.checked }));
    $('copyDiag').addEventListener('click', () => copy(diagnostics(), 'Diagnostika skopírovaná'));
    $('copyDiagReport').addEventListener('click', () => copy(diagnostics(), 'Diagnostika skopírovaná, vlož ju do hlásenia'));
    $('updateCheck').addEventListener('change', (e) => commit({ updateCheck: e.target.checked }, { render: renderDev }));
    $('checkNow').addEventListener('click', checkNow);

    $('resetAll').addEventListener('click', async () => {
      if (!confirm('Naozaj obnoviť všetky nastavenia na predvolené? Táto zmena sa nedá vrátiť.')) return;
      await replaceAll(AP.normalize(null), { render: renderAll });
    });

    // Changes made elsewhere (popup, the AIS page, another device) refresh this page,
    // unless they are the echo of a save from here.
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes[AP.KEY] && changes[AP.KEY].newValue) {
        const next = AP.normalize(changes[AP.KEY].newValue);
        const json = JSON.stringify(next);
        if (ownSettingsWrites.has(json)) ownSettingsWrites.delete(json);
        else if (json !== lastSaved && json !== JSON.stringify(S)) {
          S = next; lastSaved = json; undoStack.length = 0; redoStack.length = 0; updateHistoryButtons();
          paintSelf(); renderAll();
        }
      }
      if (changes[AP.PROFILE_KEY] && changes[AP.PROFILE_KEY].newValue) {
        const next = AP.normalizeProfile(changes[AP.PROFILE_KEY].newValue);
        const json = JSON.stringify(next);
        if (ownProfileWrites.has(json)) ownProfileWrites.delete(json);
        else if (json !== JSON.stringify(P)) {
          P = next; undoStack.length = 0; redoStack.length = 0; updateHistoryButtons();
          renderProfile(); renderBackground(); renderDemo(); renderIcons();
        }
      }
      if (changes.cardIcons) renderIcons();
      if (Object.keys(changes).some((key) => key.startsWith(CARD_CATALOG_PREFIX))) renderNativeAisCards();
      if (changes['ui:focusMode']) renderProductivity();
    });
  }

  function renderAll() {
    renderOptionalFeatures();
    renderAppearance();
    renderHome();
    renderProductivity();
    renderProfile();
    renderBackground();
    renderIcons();
    $('colorblind').value = S.ui.colorblind;
    renderColorblind();
    renderKeybinds();
    renderDemo();
    renderDev();
  }

  /* ---------- settings search and per-section reset ---------- */
  const RESET_LABELS = {
    vzhlad: 'vzhľadu a tém', pozadie: 'pozadia', volitelne: 'voliteľných funkcií', upravy: 'úprav AIS', sucasti: 'komponentov',
    domov: 'domovskej stránky', produktivita: 'produktivity', rozvrh: 'rozvrhu',
    posta: 'nastavení pošty', navigacia: 'navigácie a ikon', profil: 'profilu',
    pristupnost: 'prístupnosti', skratky: 'klávesových skratiek', vyvojar: 'vývojárskych nastavení',
  };
  async function resetPanel(id) {
    const d = AP.DEFAULTS;
    const patch = {};
    if (id === 'vzhlad') Object.assign(patch, { theme: d.theme, mode: d.mode, modeSchedule: d.modeSchedule, pastel: d.pastel, biosColor: d.biosColor, customThemes: {} });
    else if (id === 'pozadie') {
      if (!confirm('Obnoviť predvolené nastavenia pozadia?')) return;
      await commitProfile({ background: AP.PROFILE_DEFAULTS.background });
      return;
    }
    else if (id === 'volitelne') Object.assign(patch, { logo: d.logo, ui: Object.assign({}, S.ui, { aisLogo: d.ui.aisLogo, hideOperinfo: d.ui.hideOperinfo, hideCrumbButtons: d.ui.hideCrumbButtons, noticesVisibility: d.ui.noticesVisibility, hiddenNoticeTypes: d.ui.hiddenNoticeTypes.slice(), notifications: d.ui.notifications, notificationBlocks: d.ui.notificationBlocks.slice() }) });
    else if (id === 'upravy') Object.assign(patch, { custom: Object.assign({}, S.custom, { accent: d.custom.accent, link: d.custom.link, radius: d.custom.radius, font: d.custom.font }), ui: Object.assign({}, S.ui, { badgeColor: d.ui.badgeColor, badgeCustomColor: d.ui.badgeCustomColor }) });
    else if (id === 'sucasti') Object.assign(patch, { components: {}, funUnlocked: d.funUnlocked });
    else if (id === 'domov') Object.assign(patch, {
      ui: Object.assign({}, S.ui, {
        today: d.ui.today, mail: d.ui.mail, schedule: d.ui.schedule, todo: d.ui.todo, pomodoro: d.ui.pomodoro,
        notificationTile: false, layout: d.ui.layout, order: d.ui.order.slice(), hiddenAisCards: d.ui.hiddenAisCards.slice(),
      }),
    });
    else if (id === 'produktivita') Object.assign(patch, { pomodoro: Object.assign({}, d.pomodoro) });
    else if (id === 'rozvrh') Object.assign(patch, { ui: Object.assign({}, S.ui, {
      scheduleDay: d.ui.scheduleDay, scheduleFormat: d.ui.scheduleFormat, scheduleGroups: d.ui.scheduleGroups,
    }) });
    else if (id === 'posta') patch.compose = Object.assign({}, d.compose);
    else if (id === 'navigacia') {
      if (!confirm('Obnoviť vlastné odkazy a ikony kariet?')) return;
      await commit({ links: d.links.map((x) => Object.assign({}, x)) });
      await commitProfile({ icons: {} });
      return;
    }
    else if (id === 'profil') { await awaitProfileDefaults(); return; }
    else if (id === 'pristupnost') Object.assign(patch, { ui: Object.assign({}, S.ui, { colorblind: d.ui.colorblind }) });
    else if (id === 'skratky') patch.keybinds = d.keybinds.map((x) => Object.assign({}, x));
    else if (id === 'vyvojar') {
      if (!confirm('Obnoviť predvolené hodnoty vývojárskych nastavení?')) return;
      patch.updateCheck = d.updateCheck;
      await commit(patch);
      await commitProfile({ demo: AP.PROFILE_DEFAULTS.demo });
      return;
    } else return;
    const own = id === 'vzhlad' ? Object.keys(S.customThemes || {}).length : 0;
    const extra = own ? ' Zmažú sa aj tvoje vlastné témy (' + own + '). Ak ich chceš zachovať, najprv ich exportuj.' : '';
    if (!confirm('Obnoviť predvolené hodnoty ' + RESET_LABELS[id] + '?' + extra)) return;
    commit(patch, { render: renderAll });
  }
  async function awaitProfileDefaults() {
    if (!confirm('Obnoviť predvolený profil a pozadie?')) return;
    await commitProfile(AP.normalizeProfile(null));
    renderAll();
    toast('Profil obnovený');
  }
  function bindSettingsSearch() {
    const input = $('settingsSearch'), results = $('settingsSearchResults');
    if (!input || !results) return;
    const fold = (value) => AP.text && AP.text.fold ? AP.text.fold(value) : String(value || '').toLocaleLowerCase('sk');
    const index = [...document.querySelectorAll('.panel .card')].map((card) => ({
      card, panel: card.closest('.panel'),
      title: (card.querySelector('h2,h3') || {}).textContent || 'Nastavenie',
      section: (card.closest('.panel').querySelector('.panel-heading h2') || {}).textContent || card.closest('.panel').id,
      text: fold(card.textContent + ' ' + (card.dataset.search || '')),
    }));
    const clearMatches = () => document.querySelectorAll('.card.search-match').forEach((x) => x.classList.remove('search-match'));
    input.addEventListener('input', () => {
      const q = fold(input.value).trim();
      results.replaceChildren();
      results.hidden = !q;
      if (!q) return;
      const matches = index.map((x) => Object.assign({ score: x.text.includes(q) ? 100 : (AP.text ? AP.text.fuzzyScore(q, x.text) : 0) }, x))
        .filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 10);
      if (!matches.length) {
        const empty = el('p', 'note', 'Nenašli sa žiadne nastavenia.');
        results.appendChild(empty);
        return;
      }
      for (const match of matches) {
        const b = button(match.title, '', () => {
          location.hash = match.panel.id;
          clearMatches();
          match.card.classList.add('search-match');
          setTimeout(() => { match.card.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 80);
          input.value = '';
          results.hidden = true;
        });
        const small = el('small', '', match.section);
        b.appendChild(small);
        results.appendChild(b);
      }
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { input.value = ''; results.hidden = true; }
    });
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.focus();
        input.select();
      }
    });
  }
  function addBackgroundPanel() {
    if ($('pozadie')) return;
    const card = $('bgCard');
    if (!card) return;
    const panel = el('section', 'panel');
    panel.id = 'pozadie';
    const intro = el('div', 'panel-heading');
    intro.append(el('p', 'eyebrow', 'VZHĽAD'), el('h2', '', 'Pozadie a priehľadnosť'), el('p', '', 'Nastav vlastné pozadie a čitateľnosť kariet v svetlom a tmavom režime.'));
    panel.append(intro, card);
    $('vzhlad').after(panel);
  }
  function addPanelResetButtons() {
    for (const panel of document.querySelectorAll('.panel')) {
      if (!RESET_LABELS[panel.id] || panel.querySelector('.panel-reset')) continue;
      const b = button('Obnoviť túto kategóriu', 'ghost panel-reset', () => resetPanel(panel.id));
      // In the heading, beside the title: no extra row and divider of its own.
      const heading = panel.querySelector('.panel-heading');
      if (heading) { heading.classList.add('has-reset'); heading.appendChild(b); }
      else panel.insertBefore(b, panel.firstElementChild);
    }
  }

  /** One panel at a time; the hash keeps the current panel across reloads. */
  function route() {
    const panels = [...document.querySelectorAll('.panel')];
    const id = location.hash.slice(1);
    const current = panels.find((x) => x.id === id) || panels.find((x) => x.id === 'prehlad') || panels[0];
    for (const panel of panels) panel.classList.toggle('active', panel === current);
    for (const group of document.querySelectorAll('.nav-group')) {
      let active = false;
      for (const a of group.querySelectorAll('a[href^="#"]')) {
        const selected = a.getAttribute('href') === '#' + current.id;
        if (selected) { a.setAttribute('aria-current', 'page'); active = true; }
        else a.removeAttribute('aria-current');
      }
      group.classList.toggle('active', active);
    }
    const title = current.querySelector('.panel-heading h2');
    document.title = 'AIS+: ' + (title ? title.textContent : 'nastavenia');
  }

  /** Desktop: the panel sits beside the menu, so the page starts at the top. Phone: the menu is
      above the panels, so the opened panel is brought into view under the sticky bar. */
  const NARROW = matchMedia('(max-width: 760px)');
  function showPanelTop() {
    const panel = document.querySelector('.panel.active');
    if (NARROW.matches && panel && location.hash) panel.scrollIntoView({ block: 'start' });
    else scrollTo(0, 0);
  }

  async function init() {
    addBackgroundPanel();
    route();
    // Opening a panel by its link makes the browser jump to the anchor, which hides the heading
    // behind the sticky bar; start at the top, as switching panels does.
    showPanelTop();
    // Chrome scrolls to the #panel fragment once more right after the load event; correct it after that.
    addEventListener('load', () => setTimeout(showPanelTop, 0), { once: true });
    addPanelResetButtons();
    bindSettingsSearch();
    addEventListener('hashchange', () => { route(); showPanelTop(); setTimeout(showPanelTop, 0); });
    const m = chrome.runtime.getManifest();
    $('version').textContent = 'v' + (m.version_name || m.version);
    [S, P] = await Promise.all([AP.load(), AP.loadProfile()]);
    lastSaved = JSON.stringify(S);
    paintSelf();
    setSaveIndicator('saved', 'Uložené');
    bind();
    renderAll();
    renderSupport();
  }

  /* ---------- support ---------- */
  // Kept in local storage, not in the settings: dismissing a nag is about this browser, and it has
  // no business taking up room in the synced payload or in an exported backup.
  const SUPPORT_KEY = 'ui:supportHidden';
  async function renderSupport() {
    const r = await chrome.storage.local.get(SUPPORT_KEY).catch(() => ({}));
    $('supportBanner').hidden = r[SUPPORT_KEY] === true;
  }
  function bindSupport() {
    $('supportClose').addEventListener('click', async () => {
      $('supportBanner').hidden = true;
      await chrome.storage.local.set({ [SUPPORT_KEY]: true }).catch((e) => AP.warn('support dismiss', e));
    });
  }
  init().catch((e) => { AP.warn('options', e); toast('Nastavenia sa nepodarilo načítať'); });
})();
