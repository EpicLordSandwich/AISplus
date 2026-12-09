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

  /* ---------- helpers ---------- */
  let toastTimer = 0;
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

  /* ---------- saving ---------- */
  async function commit(patch, opts) {
    return replaceAll(Object.assign({}, S, patch), opts);
  }
  async function replaceAll(next, opts) {
    const o = opts || {};
    const r = await AP.save(next);
    S = r.state;
    lastSaved = JSON.stringify(S);
    const banner = $('syncBanner');
    if (!r.syncOk) { banner.textContent = 'Synchronizácia sa nepodarila, nastavenia sú uložené len v tomto prehliadači.'; banner.hidden = false; }
    else if (r.skipped.length) { banner.textContent = 'Niektoré položky sú príliš veľké na synchronizáciu a ostanú len v tomto prehliadači: ' + r.skipped.join(', ') + '.'; banner.hidden = false; }
    else banner.hidden = true;
    paintSelf();
    // The contrast verdict depends on the theme, its colours and the mode.
    renderBackground();
    if (o.render) o.render();
    if (!o.quiet) toast(r.ok ? 'Uložené' : 'Uloženie zlyhalo');
  }
  async function commitProfile(patch) {
    P = await AP.saveProfile(Object.assign({}, P, patch));
    renderProfile();
    renderBackground();
    renderDemo();
    renderIcons();
    toast('Uložené');
  }

  /** The settings page uses the selected palette, so changes are visible immediately. */
  function paintSelf() {
    const c = AP.compute(S);
    const root = document.documentElement;
    for (const [k, v] of Object.entries(c.vars)) root.style.setProperty(k, v);
    root.style.setProperty('--font', c.font || 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif');
    root.dataset.mode = c.mode;
    root.style.colorScheme = c.mode;
  }

  /* ---------- appearance: mode and themes ---------- */
  function renderMode() {
    $('enabled').checked = S.enabled;
    const theme = AP.getTheme(S.theme, S.customThemes) || AP.THEMES.classic;
    const fixed = theme.mode || (theme.skinless ? 'light' : '');
    for (const b of $('mode').querySelectorAll('button')) {
      b.setAttribute('aria-pressed', String(b.dataset.value === (fixed || S.mode)));
      b.disabled = !!fixed;
    }
    $('modeNote').textContent = fixed ? 'Táto téma má pevný režim.' : 'Auto sa riadi nastavením systému.';
  }

  function swatches(theme, mode) {
    // A fun theme with both modes shows both halves: its look is the pair (Cloud City is the sky by
    // day and Dark Aero at night), and one half alone misrepresents it.
    if (theme.group === 'fun' && !theme.mode && theme.light && theme.dark) {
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
      ['custom', 'Importované'],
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
          wrap.append(card, button('Odstrániť', 'link small', async () => {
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

    $('aisLogo').checked = S.ui.aisLogo;
    $('hideOperinfo').checked = S.ui.hideOperinfo;
    $('hideCrumbButtons').checked = S.ui.hideCrumbButtons;
    $('badgeColor').value = S.ui.badgeColor;
    $('logoPreview').hidden = !S.logo;
    if (S.logo) $('logoPreview').src = S.logo;
  }
  const setCustom = (k, v) => commit({ custom: Object.assign({}, S.custom, { [k]: v }) }, { quiet: true, render: renderTweaks });
  const setUi = (k, v, render) => commit({ ui: Object.assign({}, S.ui, { [k]: v }) }, { render });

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
      seg.setAttribute('aria-label', 'Režim súčasti ' + comp.name);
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
      const size = new TextEncoder().encode(area.value).length;
      status.textContent = size > AP.SYNC_ITEM_MAX - 200 ? 'Uložené. Príliš dlhé na synchronizáciu, ostane len v tomto prehliadači.' : 'Uložené.';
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
    if (!shown) fieldset.appendChild(el('p', 'note', 'Žiadna súčasť nezodpovedá filtru.'));
    box.appendChild(fieldset);
  }

  function renderAppearance() {
    renderMode();
    renderStore();
    renderBackground();
    renderTweaks();
    renderComponentChoices();
    renderComponents();
  }

  /* ---------- home ---------- */
  const PANEL_NAMES = { mail: 'Pošta', todo: 'Úlohy', pomodoro: 'Pomodoro', schedule: 'Rozvrh' };
  const MOVE_UP = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 10l5-5 5 5"/></svg>';
  const MOVE_DOWN = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5"/></svg>';
  function renderPanelOrder() {
    const list = $('panelOrder');
    list.textContent = '';
    S.ui.order.forEach((id, i) => {
      const li = el('li');
      const name = el('span', '', PANEL_NAMES[id]);
      if (!S.ui[id]) name.appendChild(el('span', 'off', 'vypnuté'));
      li.appendChild(name);
      for (const [dir, icon, label] of [[-1, MOVE_UP, 'Posunúť vyššie: '], [1, MOVE_DOWN, 'Posunúť nižšie: ']]) {
        const b = el('button');
        b.type = 'button';
        b.innerHTML = icon;
        b.setAttribute('aria-label', label + PANEL_NAMES[id]);
        b.disabled = i + dir < 0 || i + dir >= S.ui.order.length;
        b.addEventListener('click', () => {
          const next = S.ui.order.slice();
          [next[i], next[i + dir]] = [next[i + dir], next[i]];
          setUi('order', next, renderHome);
        });
        li.appendChild(b);
      }
      list.appendChild(li);
    });
  }
  function renderHome() {
    for (const k of ['mail', 'schedule', 'todo', 'pomodoro']) $(k).checked = S.ui[k];
    $('pomodoroWork').value = S.pomodoro.work;
    $('pomodoroBreak').value = S.pomodoro.brk;
    $('pomodoroTimes').hidden = !S.ui.pomodoro;
    for (const r of document.querySelectorAll('input[name="layout"]')) r.checked = r.value === S.ui.layout;
    renderPanelOrder();
    $('featured').value = S.ui.featured;
    $('featuredField').hidden = S.ui.layout === 'two' || S.ui.layout === 'stack';
    $('scheduleDay').value = S.ui.scheduleDay;
    $('scheduleFormat').value = S.ui.scheduleFormat;
    $('scheduleGroups').value = S.ui.scheduleGroups;
    renderCompose();
    renderLinks();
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
    $('nick').value = P.nick;
    const av = P.avatar;
    const img = $('avatarPreview');
    const isGif = /^data:image\/gif/.test(av.dataUrl);
    img.style.objectPosition = av.mode === 'custom' && isGif && av.crop ? (50 + av.crop.x * 50) + '% ' + (50 + av.crop.y * 50) + '%' : '';
    $('avEdit').hidden = av.mode !== 'custom';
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
  async function encodeIcon(file) {
    let src = '';
    let blobUrl = '';
    if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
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
    } else src = await readFile(file);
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
    const svgByName = /\.svg$/i.test(file.name);
    if (!ICON_TYPES.test(file.type) && !svgByName) { toast('Ikona musí byť PNG, JPEG alebo SVG'); return; }
    if (file.size > ICON_MAX) { toast('Ikona môže mať najviac 1 MB'); return; }
    try {
      await setIcon(id, await encodeIcon(file));
      if (opaqueIcon) toast('Ikona nemá priehľadné pozadie, preto okolo nej bude viditeľný štvorec. Lepšie je PNG alebo SVG s priehľadným pozadím.', 6000);
    } catch (_) { toast('Obrázok sa nepodarilo načítať'); }
  }

  /* ---------- custom page background ---------- */
  const BG_MODES = ['light', 'dark'];
  const fmtRatio = (r) => r.toFixed(1).replace('.', ',') + ':1';

  /** How the text will read on this slot's picture, with the one change that would help. */
  function bgVerdict(mode) {
    const c = AP.compute(Object.assign({}, S, { mode }));
    const a = AP.wallpaperAdvice(c, P.background[mode]);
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
    $('bgCard').hidden = !c.allowsWallpaper;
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
    $('bgGlassBox').hidden = !any;
  }
  function setBackground(patch) {
    return commitProfile({ background: Object.assign({}, P.background, patch) });
  }
  function setBackgroundSlot(mode, patch) {
    return setBackground({ [mode]: Object.assign({}, P.background[mode], patch) });
  }
  /* A wallpaper is shown full screen, so it is kept at the sharpness of this screen: a picture that
     already fits (and is not huge as a file) is stored exactly as it came, with no second
     compression; a bigger one is scaled to the screen's real pixels, at least 1920 and at most
     3840 on the long side, and encoded at high quality. */
  const BG_KEEP_BYTES = 2.5 * 1024 * 1024;
  async function encodeBackground(file) {
    const raw = await readFile(file);
    const img = await loadImage(raw);
    const dpr = window.devicePixelRatio || 1;
    const screenLong = Math.max(screen.width, screen.height) * dpr;
    const target = Math.min(3840, Math.max(1920, Math.ceil(screenLong)));
    const long = Math.max(img.naturalWidth, img.naturalHeight);
    if (long <= target && file.size <= BG_KEEP_BYTES && /^data:image\/(jpeg|png|webp)/.test(raw)) return raw;
    const k = Math.min(1, target / long);
    const c = el('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const webp = c.toDataURL('image/webp', 0.92);
    return /^data:image\/webp/.test(webp) ? webp : c.toDataURL('image/jpeg', 0.92);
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
    $('updateStatus').textContent = 'Kontrolujem…';
    const r = await chrome.runtime.sendMessage({ type: 'update-check', force: true }).catch(() => null);
    const link = $('updateLink');
    link.hidden = true;
    if (!r || !r.ok) { $('updateStatus').textContent = r && r.status === 'off' ? 'Kontrola je vypnutá.' : 'Kontrola zlyhala.'; return; }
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
      ui: S.ui,
    }, null, 2);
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
    $('enabled').addEventListener('change', (e) => commit({ enabled: e.target.checked }));
    $('mode').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-value]');
      if (b && !b.disabled) commit({ mode: b.dataset.value }, { render: renderAppearance });
    });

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

    $('aisLogo').addEventListener('change', (e) => setUi('aisLogo', e.target.checked));
    $('hideOperinfo').addEventListener('change', (e) => setUi('hideOperinfo', e.target.checked));
    $('hideCrumbButtons').addEventListener('change', (e) => setUi('hideCrumbButtons', e.target.checked));
    $('badgeColor').addEventListener('change', (e) => setUi('badgeColor', e.target.value));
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
      if (confirm('Zábavné témy počítajú s vlastným vzhľadom súčastí. Zmeny v súčastiach ich môžu rozbiť. Pokračovať?')) commit({ funUnlocked: true }, { render: renderBothTiers });
    });
    $('relock').addEventListener('click', () => commit({ funUnlocked: false }, { render: renderBothTiers }));
    $('compFilter').addEventListener('input', debounce(renderComponents, 150));
    $('compChanged').addEventListener('change', renderComponents);

    for (const k of ['mail', 'schedule', 'todo', 'pomodoro']) $(k).addEventListener('change', (e) => setUi(k, e.target.checked, renderPanelOrder));
    const setPomodoro = (field, input, lo, hi) => input.addEventListener('change', () => {
      const n = Math.min(hi, Math.max(lo, Math.round(Number(input.value) || 0)));
      input.value = n;
      commit({ pomodoro: Object.assign({}, S.pomodoro, { [field]: n }) });
    });
    setPomodoro('work', $('pomodoroWork'), 1, 120);
    setPomodoro('brk', $('pomodoroBreak'), 1, 60);
    for (const r of document.querySelectorAll('input[name="layout"]')) r.addEventListener('change', (e) => { if (e.target.checked) setUi('layout', e.target.value, renderHome); });
    $('featured').addEventListener('change', (e) => setUi('featured', e.target.value));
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
      if (!/^image\//.test(file.type)) { toast('Vyber obrázok'); return; }
      const gif = file.type === 'image/gif';
      if (file.size > (gif ? 2 : 15) * 1024 * 1024) { toast(gif ? 'GIF môže mať najviac 2 MB' : 'Obrázok je príliš veľký'); return; }
      try { await openCropper(await readFile(file), gif, null); } catch (_) { toast('Obrázok sa nepodarilo načítať'); }
    });
    $('avEdit').addEventListener('click', async () => {
      const av = P.avatar;
      const gif = /^data:image\/gif/.test(av.dataUrl);
      try { await openCropper(gif ? av.dataUrl : av.source || av.dataUrl, gif, av.crop); } catch (_) { toast('Obrázok sa nepodarilo načítať'); }
    });
    $('avUrl').addEventListener('click', () => {
      const url = prompt('Adresa obrázka (https://…):', P.avatar.url || '');
      if (url == null) return;
      if (!/^https:\/\/\S+$/i.test(url.trim())) { toast('Adresa musí začínať https://'); return; }
      commitProfile({ avatar: { mode: 'url', url: url.trim() } });
    });
    $('avOriginal').addEventListener('click', () => commitProfile({ avatar: { mode: 'original' } }));
    bindCropper();

    for (const mode of BG_MODES) {
      $('bgUpload-' + mode).addEventListener('click', () => $('bgFile-' + mode).click());
      $('bgFile-' + mode).addEventListener('change', async (e) => {
        const file = e.target.files[0];
        e.target.value = '';
        if (!file) return;
        if (!/^image\//.test(file.type)) { toast('Vyber obrázok'); return; }
        if (file.size > 20 * 1024 * 1024) { toast('Obrázok je príliš veľký'); return; }
        try {
          const dataUrl = await encodeBackground(file);
          const stats = await AP.imageStats(dataUrl);
          await setBackgroundSlot(mode, { dataUrl, stats });
        } catch (_) { toast('Obrázok sa nepodarilo načítať'); }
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
    $('copyPrompt').addEventListener('click', async () => {
      try { await copy(await (await fetch(chrome.runtime.getURL('docs/theme-prompt.md'))).text(), 'Prompt skopírovaný'); } catch (_) { toast('Prompt sa nepodarilo načítať'); }
    });

    $('demo').addEventListener('change', (e) => commitProfile({ demo: e.target.checked }));
    $('copyDiag').addEventListener('click', () => copy(diagnostics(), 'Diagnostika skopírovaná'));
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
        if (json !== lastSaved && json !== JSON.stringify(S)) { S = next; lastSaved = json; paintSelf(); renderAll(); }
      }
      if (changes[AP.PROFILE_KEY] && changes[AP.PROFILE_KEY].newValue) {
        const next = AP.normalizeProfile(changes[AP.PROFILE_KEY].newValue);
        if (JSON.stringify(next) !== JSON.stringify(P)) { P = next; renderProfile(); renderBackground(); renderDemo(); renderIcons(); }
      }
      if (changes.cardIcons) renderIcons();
    });
  }

  function renderAll() {
    renderAppearance();
    renderHome();
    renderProfile();
    renderBackground();
    renderIcons();
    $('colorblind').value = S.ui.colorblind;
    renderKeybinds();
    renderDemo();
    renderDev();
  }

  /** One panel at a time; the hash keeps the current panel across reloads. */
  function route() {
    const panels = [...document.querySelectorAll('.panel')];
    const id = location.hash.slice(1);
    const current = panels.find((x) => x.id === id) || panels[0];
    for (const panel of panels) panel.classList.toggle('active', panel === current);
    for (const a of document.querySelectorAll('.nav a')) {
      if (a.getAttribute('href') === '#' + current.id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
  }

  async function init() {
    route();
    addEventListener('hashchange', () => { route(); scrollTo(0, 0); });
    const m = chrome.runtime.getManifest();
    $('version').textContent = 'v' + (m.version_name || m.version);
    [S, P] = await Promise.all([AP.load(), AP.loadProfile()]);
    lastSaved = JSON.stringify(S);
    paintSelf();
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
