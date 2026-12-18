// AIS+ content script, part 3: header controls, logo, custom links, nickname, demo identity and photo.
(function () {
  'use strict';
  const AP = self.AP;
  const el = AP.el;
  const ui = AP.ui;

  /* ---------- identity helpers ---------- */
  const ORIG = 'data-ap-orig';
  const ORIG_HREF = 'data-ap-orig-href';
  function setText(node, text) {
    if (!node) return;
    if (!node.hasAttribute(ORIG)) node.setAttribute(ORIG, node.textContent);
    if (node.textContent !== text) node.textContent = text;
  }
  function restoreText(node) {
    if (!node || !node.hasAttribute(ORIG)) return;
    node.textContent = node.getAttribute(ORIG);
    node.removeAttribute(ORIG);
  }
  function infoParts() {
    const info = document.querySelector('#header .info');
    if (!info) return {};
    const divs = [...info.children].filter((d) => d.tagName === 'DIV' && !d.classList.contains('dvdr'));
    const signedIn = info.getAttribute('data-a') === '1';
    return { nameDay: signedIn && divs.length >= 3 ? divs[0] : null, name: signedIn ? divs[divs.length - 1] : null };
  }
  function profileLink() { return document.querySelector('#menu-popup .user-info a[href*="clovek.pl"]'); }

  /** Own AIS person ID from the user menu link (also when demo mode replaced the link). */
  function ownId() {
    const a = profileLink();
    if (!a) return '';
    return AP.text.idParam(a.getAttribute(ORIG_HREF) || a.getAttribute('href'));
  }
  AP.ownId = ownId;

  function applyIdentity(page) {
    const { nameDay, name } = infoParts();
    const link = profileLink();
    const ident = document.querySelector('#menu-popup .user-info .ident');
    // Demo hides the real identity; the user's own nickname and photo still win over the stand-ins.
    const shown = page.profile.nick || (page.demo ? AP.demo.profile.name : '');
    for (const node of [name, link]) { if (shown) setText(node, shown); else restoreText(node); }
    // The name day is the same for everyone and says nothing about the user, so demo mode leaves
    // AIS's own text alone. It used to print "Demo" there, which only stamped the word across the
    // header. restoreText also clears that stamp for anyone who still has it from an older version.
    restoreText(nameDay);
    if (page.demo) {
      setText(ident, AP.demo.profile.study);
      if (ident) ident.title = AP.demo.profile.study;
      if (link && !link.hasAttribute(ORIG_HREF)) { link.setAttribute(ORIG_HREF, link.getAttribute('href')); link.setAttribute('href', '#'); }
    } else {
      restoreText(ident);
      if (ident && ident.hasAttribute('title')) ident.title = ident.textContent;
      if (link && link.hasAttribute(ORIG_HREF)) { link.setAttribute('href', link.getAttribute(ORIG_HREF)); link.removeAttribute(ORIG_HREF); }
    }
  }
  function clearIdentity() {
    for (const node of document.querySelectorAll('[' + ORIG + ']')) restoreText(node);
    const link = document.querySelector('[' + ORIG_HREF + ']');
    if (link) { link.setAttribute('href', link.getAttribute(ORIG_HREF)); link.removeAttribute(ORIG_HREF); }
  }

  /* ---------- profile photo ---------- */
  const SHOT_KEY = 'avatarShot';
  let shotChecked = false;
  // The settings page cannot load foto.pl with the AIS session, so the content script
  // keeps a local copy of the original photo for the preview there (at most weekly).
  async function rememberOriginalPhoto(id) {
    if (shotChecked || !id) return;
    shotChecked = true;
    try {
      const r = await chrome.storage.local.get(SHOT_KEY);
      const prev = r && r[SHOT_KEY];
      if (prev && prev.id === id && Date.now() - (prev.at || 0) < 7 * 864e5) return;
      const res = await fetch('/auth/lide/foto.pl?id=' + encodeURIComponent(id), { credentials: 'include' });
      const type = res.headers.get('content-type') || '';
      if (!res.ok || !type.startsWith('image/')) return;
      const blob = await res.blob();
      if (blob.size > 512 * 1024) return;
      const data = await new Promise((resolve, reject) => { const fr = new FileReader(); fr.onload = () => resolve(fr.result); fr.onerror = reject; fr.readAsDataURL(blob); });
      await chrome.storage.local.set({ [SHOT_KEY]: { id, data, at: Date.now() } });
    } catch (e) { AP.debug('photo copy', e); }
  }

  function photoImages(id) {
    const list = [...document.querySelectorAll('#pfp img')];
    if (id) for (const img of document.querySelectorAll('img[src*="foto.pl"]')) {
      if (!list.includes(img) && AP.text.idParam(img.getAttribute('data-ap-orig-src') || img.getAttribute('src')) === id) list.push(img);
    }
    return list;
  }
  function applyAvatar(page) {
    const av = page.profile.avatar;
    // The photo the user uploaded is their own setting, so it holds under every theme, the same
    // way the nickname above does. Fun themes frame it in their own style (img.ap-avatar in
    // themes.css); they do not take it away. Demo mode still swaps it: that is about hiding
    // real data, not about the look.
    const ownPhoto = av.mode === 'custom' ? av.dataUrl : av.mode === 'url' ? av.url : '';
    const src = ownPhoto || (page.demo ? AP.demo.profile.avatar : '');
    const crop = ownPhoto && av.mode === 'custom' && av.crop && /^data:image\/gif/.test(av.dataUrl) ? av.crop : { zoom: 1, x: 0, y: 0 };
    const id = ownId();
    if (!page.demo) rememberOriginalPhoto(id);
    for (const img of photoImages(id)) {
      // The class marks the profile photo slot, not a file of ours: the picture AIS serves is
      // the profile photo just as much as an uploaded one. It used to be added only where the
      // photo was being swapped, so a theme that frames or tints the photo — the green of the
      // CRT screen, the dithering of 8-Bit Green — did nothing at all unless you had uploaded
      // one of your own.
      img.classList.toggle('ap-avatar', !!page.restyle);
      if (!src) { restoreAvatar(img); continue; }
      if (!img.hasAttribute('data-ap-orig-src')) img.setAttribute('data-ap-orig-src', img.getAttribute('src') || '');
      img.referrerPolicy = 'no-referrer';
      // Static photos arrive already cropped by the settings editor; for animated GIFs only
      // the focus point is stored, because re-encoding would drop the animation.
      img.style.setProperty('--ap-av-pos', (50 + crop.x * 50) + '% ' + (50 + crop.y * 50) + '%');
      if (img.getAttribute('src') !== src) {
        img.onerror = () => { img.onerror = null; restoreAvatar(img); };
        img.setAttribute('src', src);
      }
    }
  }
  /** Puts AIS's own file back in the slot. The class stays: whose file is in the slot does not
      change the fact that it is the profile photo, and the theme frames it either way. Taking it
      off belongs to the two places that end the styling — the toggle above and stop(). */
  function restoreAvatar(img) {
    img.style.removeProperty('--ap-av-pos');
    if (!img.hasAttribute('data-ap-orig-src')) return;
    img.setAttribute('src', img.getAttribute('data-ap-orig-src'));
    img.removeAttribute('data-ap-orig-src');
  }

  /* ---------- logo ---------- */
  function applyLogo(page) {
    const left = document.querySelector('#header .left');
    const want = page.restyle && page.S.ui.aisLogo;
    let img = left && left.querySelector('img.ap-logo');
    if (!left || !want) { if (img) img.remove(); return; }
    const src = page.S.logo || chrome.runtime.getURL('icons/ais-logo.png');
    if (!img) {
      img = el('img', 'ap-logo ap-ui');
      img.alt = 'AIS';
      img.title = (document.getElementById('uis-logo') || {}).title || '';
      img.addEventListener('click', () => { const orig = document.getElementById('uis-logo'); if (orig) orig.click(); });
      left.insertBefore(img, left.firstChild);
    }
    if (img.getAttribute('src') !== src) img.src = src;
  }

  /* ---------- header buttons ---------- */
  function toggleMode(page) {
    if (page.computed.fixedMode) return;
    page.saveSettings({ mode: AP.resolveMode(page.S.mode, page.S.modeSchedule) === 'dark' ? 'light' : 'dark' });
  }
  AP.toggleMode = toggleMode;

  async function addCurrentPage(page) {
    const crumbs = [...document.querySelectorAll('nav[aria-label="breadcrumb"] li.breadcrumb-item:not(.ap-links)')].map((x) => x.textContent.trim()).filter(Boolean);
    const suggested = (crumbs[crumbs.length - 1] || document.title || '').replace(/\s+/g, ' ').slice(0, 30);
    // The address starts as the page you are on, which is the common case, but it stays editable:
    // otherwise the only link you could ever add is the one you happen to be looking at.
    const answer = await ui.prompt([
      { key: 'name', label: AP.t('linkName'), value: suggested },
      { key: 'url', label: AP.t('linkUrl'), value: location.pathname + location.search },
    ]);
    if (!answer || !answer.name) return;
    const name = answer.name;
    const url = answer.url || (location.pathname + location.search);
    const fresh = await AP.load();
    if (fresh.links.some((l) => l.url === url)) { ui.toast(AP.t('alreadyThere')); return; }
    const link = AP.cleanLink({ name, url, icon: 'link' });
    if (!link) return;
    await page.saveSettings({ links: fresh.links.concat(link) });
    ui.toast(AP.t('added') + name);
  }
  AP.addCurrentPage = addCurrentPage;

  function renderControls(page) {
    const right = document.querySelector('#header .right');
    let box = document.getElementById('ap-ctl');
    if (!right) { if (box) box.remove(); return; }
    if (!box) {
      box = el('div', 'ap-ui');
      box.id = 'ap-ctl';
      const add = (action, iconName, label) => {
        const b = ui.iconButton(iconName, label, 'ap-ctl-btn');
        b.dataset.action = action;
        box.appendChild(b);
        return b;
      };
      add('mode', 'moon', AP.t('modeDark'));
      add('palette', 'search', AP.t('paletteTitle') + ' (Ctrl+K)');
      add('add', 'plus', AP.t('addTitle'));
      add('settings', 'sliders', AP.t('setTitle'));
      box.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-action]');
        if (!b) return;
        const action = b.dataset.action;
        if (action === 'mode') toggleMode(AP.page);
        else if (action === 'palette') AP.palette.toggle();
        else if (action === 'add') addCurrentPage(AP.page);
        else ui.openSettings();
      });
      right.insertBefore(box, right.querySelector('.info') || right.firstChild);
    }
    for (const b of box.querySelectorAll('[data-action="palette"], [data-action="add"]')) b.hidden = !page.signedIn;
    const mode = box.querySelector('[data-action="mode"]');
    mode.hidden = !page.restyle || page.computed.fixedMode;
    const dark = page.computed.mode === 'dark';
    const label = dark ? AP.t('modeLight') : AP.t('modeDark');
    if (mode.title !== label) {
      mode.title = label;
      mode.setAttribute('aria-label', label);
      mode.replaceChildren(ui.icon(dark ? 'sun' : 'moon'));
    }
  }

  /* ---------- custom links in the breadcrumb bar ---------- */
  function menuBadge(sysid) {
    const b = document.querySelector('#menu-popup a.item .uf-icon[data-sysid="' + sysid + '"] ~ .badge');
    const n = b ? b.textContent.trim() : '';
    return /^\d+$/.test(n) ? n : '';
  }
  function renderLinks(page) {
    const ol = document.querySelector('nav[aria-label="breadcrumb"] ol.breadcrumb');
    let li = ol && ol.querySelector('li.ap-links');
    if (!ol || !page.S.links.length || (!page.demo && AP.text.isPublicAisPage(location.hostname, location.pathname))) { if (li) li.remove(); return; }
    const mailCount = page.demo ? String(AP.demo.mails(Date.now()).filter((m) => m.unread).length) : menuBadge('usermenu-email');
    const docsCount = page.demo ? '' : menuBadge('usermenu-ds');
    const signature = JSON.stringify([page.S.links, mailCount, docsCount, location.pathname]);
    if (li && li.dataset.signature === signature) return;
    if (!li) { li = el('li', 'breadcrumb-item ap-links ap-ui'); ol.appendChild(li); }
    li.dataset.signature = signature;
    li.replaceChildren();
    for (const link of page.S.links) {
      const a = el('a', 'ap-link');
      a.href = link.url;
      a.title = link.name;
      let current = false;
      try { const u = new URL(link.url, location.origin); current = u.origin === location.origin && u.pathname === location.pathname; } catch (_) { /* invalid URL */ }
      if (current) a.setAttribute('aria-current', 'page');
      if (!ui.sameOrigin(link.url)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      const ic = el('span', 'ap-link-icon');
      ic.appendChild(ui.icon(link.icon));
      a.append(ic, el('span', '', link.name));
      const count = /\/posta\//.test(link.url) ? mailCount : /\/dok_server\//.test(link.url) ? docsCount : '';
      if (count && count !== '0') a.appendChild(el('span', 'ap-count', Number(count) > 99 ? '99+' : count));
      li.appendChild(a);
    }
  }
  function hideOriginals(page) {
    const rules = page.S.links.filter((l) => l.hideOriginal).map((l) => { try { return new URL(l.url, location.origin); } catch (_) { return null; } }).filter(Boolean);
    for (const a of document.querySelectorAll('#vsechny-polozky li a[href]')) {
      let u;
      try { u = new URL(a.getAttribute('href'), location.origin); } catch (_) { continue; }
      const hit = rules.some((r) => r.pathname === u.pathname && (!r.search || r.search.replace(/[?;&]lang=\w+/, '') === u.search.replace(/[?;&]_m=\d+|[?;&]lang=\w+/g, '')));
      a.closest('li').classList.toggle('ap-hidden-original', hit);
    }
  }

  AP.features.register({
    id: 'header',
    top: true,
    chrome: true,
    design: true,
    start(page) { this.update(page); },
    update(page) {
      renderControls(page);
      applyLogo(page);
      if (!page.signedIn) {
        // Signed out: the logo and the mode and settings buttons only. No links, no photo, and no
        // bell left over from a signed-in page in the same tab.
        for (const node of document.querySelectorAll('li.ap-links, .ap-notice-trigger, .ap-notice-overlay')) node.remove();
        for (const node of document.querySelectorAll('.ap-hidden-original')) node.classList.remove('ap-hidden-original');
        return;
      }
      renderLinks(page);
      hideOriginals(page);
      applyIdentity(page);
      applyAvatar(page);
    },
    stop() {
      for (const node of document.querySelectorAll('#ap-ctl, li.ap-links, img.ap-logo')) node.remove();
      for (const node of document.querySelectorAll('.ap-hidden-original')) node.classList.remove('ap-hidden-original');
      for (const img of document.querySelectorAll('img[data-ap-orig-src], img.ap-avatar')) {
        restoreAvatar(img);
        img.classList.remove('ap-avatar');
      }
      clearIdentity();
    },
  });
})();
