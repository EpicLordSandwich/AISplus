// AIS+ component registry.
// Every visual part of AIS that AIS+ restyles is one component with its own CSS file
// (src/styles/components/<id>.css). Settings can pick a variant, switch our CSS off
// for a component, or add user CSS scoped to it. The same registry drives the build
// script, the content script and the settings page.
(function (g) {
  'use strict';
  const AP = g.AP;

  const GROUPS = [
    { id: 'layout', name: 'Kostra stránky' },
    { id: 'navigation', name: 'Navigácia' },
    { id: 'home', name: 'Domovská stránka' },
    { id: 'content', name: 'Obsah' },
    { id: 'controls', name: 'Ovládacie prvky' },
    { id: 'messages', name: 'Hlásenia' },
    { id: 'overlays', name: 'Okná a kalendár' },
    { id: 'special', name: 'Špeciálne stránky' },
    { id: 'aisplus', name: 'Prvky AIS+' },
  ];

  const v = (id, label) => ({ id, label });
  const BASIC = [v('default', 'Predvolený')];

  // selector: what `&` means in user CSS for this component.
  const COMPONENTS = [
    { id: 'page', group: 'layout', name: 'Stránka a písmo', selector: 'body',
      description: 'Pozadie, farba textu, odkazy, nadpisy a oddeľovače.',
      variants: BASIC, tokens: ['--page-bg', '--text', '--muted', '--link', '--font', '--radius'] },
    { id: 'scrollbar', group: 'layout', name: 'Posuvník', selector: ':root',
      description: 'Posuvník stránky aj tie vnútri panelov, tabuliek a textových polí.',
      variants: [v('default', 'Podľa témy'), v('slim', 'Tenký'), v('track', 'S dráhou'), v('accent', 'Farebný'), v('ghost', 'Nenápadný'), v('retro', 'Hranatý'), v('system', 'Systémový')],
      tokens: ['--sb-size', '--sb-thumb', '--sb-thumb-hover', '--sb-track', '--sb-radius'] },
    { id: 'header', group: 'layout', name: 'Hlavička', selector: '#header',
      description: 'Horný pruh s logom, dátumom, menom a fotkou.',
      variants: [v('default', 'Plná'), v('accent', 'Farba akcentu'), v('line', 'Priehľadná s linkou'), v('glass', 'Sklenená'), v('raised', 'Vystúpená'), v('inset', 'Zasunutá')],
      tokens: ['--header-bg', '--header-fg', '--header-border'] },
    { id: 'usermenu', group: 'layout', name: 'Menu pri fotke', selector: '#menu-popup',
      description: 'Rozbaľovacie menu po kliknutí na fotku (pošta, nastavenia, odhlásenie).',
      variants: BASIC, tokens: ['--popup-bg', '--popup-border', '--popup-shadow'] },
    { id: 'breadcrumb', group: 'layout', name: 'Drobčeková navigácia', selector: 'nav[aria-label="breadcrumb"]',
      description: 'Cesta k aktuálnej stránke pod hlavičkou.',
      variants: [v('default', 'Lišta'), v('plain', 'Bez pozadia'), v('glass', 'Sklenená')], tokens: ['--nav-bg', '--nav-fg', '--nav-border'] },
    { id: 'title', group: 'layout', name: 'Nadpis stránky', selector: '#titulek',
      description: 'Veľký nadpis a podnadpis (napríklad Portál študenta).', variants: BASIC, tokens: ['--heading'] },
    { id: 'footer', group: 'layout', name: 'Pätička a šípky', selector: '#rpInfo, #automatic-go-to-container, .operinfo',
      description: 'Pätička chybových stránok, plávajúce šípky hore a dole, štatistika operácií.',
      variants: BASIC, tokens: ['--muted'] },

    { id: 'tabs', group: 'navigation', name: 'Záložky', selector: 'table.portal_menu',
      description: 'Riadky záložiek nad obsahom (aj dvojúrovňové).',
      variants: [v('default', 'Podčiarknuté'), v('pills', 'Kapsule'), v('boxed', 'Rámčeky'), v('glass', 'Sklenené'), v('raised', 'Vystúpené'), v('inset', 'Zasunuté')],
      tokens: ['--tab-fg', '--tab-active', '--tab-active-bg'] },
    { id: 'paginator', group: 'navigation', name: 'Stránkovanie', selector: '.paginator',
      description: 'Čísla strán pod dlhými zoznamami.', variants: BASIC, tokens: ['--control-bg', '--accent'] },
    { id: 'tree', group: 'navigation', name: 'Stromy a priečinky', selector: '.tree, .kc-folders, tr.collapsible',
      description: 'Priečinky v pošte a dokumentovom serveri, rozbaľovacie riadky, priečinky kontaktného centra.',
      variants: BASIC, tokens: ['--surface-hover', '--accent-soft'] },

    { id: 'cards', group: 'home', name: 'Karty aplikácií', selector: '#vsechny-polozky .polozky-obal',
      description: 'Sekcie aplikácií na domovskej stránke. Zbaľovanie a presúvanie riadi AIS.',
      variants: [v('default', 'Ploché'), v('outline', 'Rám'), v('glass', 'Sklenené'), v('raised', 'Vystúpené'), v('inset', 'Zasunuté'), v('compact', 'Kompaktné')],
      tokens: ['--card-bg', '--card-border', '--card-shadow', '--card-head-bg', '--card-head-fg'] },
    { id: 'closedSections', group: 'home', name: 'Zatvorené sekcie', selector: '#closed-sections, .menitko-all',
      description: 'Lišta zatvorených sekcií a odkazy Otvoriť všetko a Zatvoriť všetko. Vzhľad preberá z kariet aplikácií.',
      variants: BASIC, tokens: ['--card-bg', '--card-border', '--card-shadow'] },
    { id: 'appIcons', group: 'home', name: 'Ikony aplikácií', selector: '.rada-ikon',
      description: 'Riadky veľkých ikon (napríklad v Portáli študenta).', variants: BASIC, tokens: ['--card-bg', '--card-border'] },
    { id: 'faculty', group: 'home', name: 'Výber fakulty', selector: '.vyber-fakult, .uis-masonry',
      description: 'Dlaždice fakúlt a boxy v e-prihláške.', variants: BASIC, tokens: ['--card-bg'] },
    { id: 'notices', group: 'home', name: 'Dôležité oznamy', selector: '.zasadky-container',
      description: 'Kritické a varovné oznamy nad kartami.',
      variants: [v('default', 'Pruh'), v('soft', 'Podfarbené')], tokens: ['--crit', '--warn'] },

    { id: 'tables', group: 'content', name: 'Dátové tabuľky', selector: 'table:has(tr.zahlavi)',
      description: 'Tabuľky so záhlavím (zoznamy, výsledky, termíny).',
      variants: [v('default', 'Linky'), v('zebra', 'Pruhy'), v('grid', 'Mriežka'), v('glass', 'Sklenené'), v('compact', 'Kompaktné')],
      tokens: ['--table-head-bg', '--table-head-fg', '--table-border', '--table-stripe', '--table-hover'] },
    { id: 'tableTools', group: 'content', name: 'Nástroje tabuliek', selector: '.jstm-toolbox, .clm_main',
      description: 'Radenie, filter a export tabuliek AIS a prepínač stĺpcov.', variants: BASIC, tokens: ['--control-bg'] },
    { id: 'forms', group: 'content', name: 'Formuláre', selector: 'table.form-edit, form > table:not(:has(tr.zahlavi))',
      description: 'Tabuľky s popisom a poľom (nastavenia, filtre, vyhľadávanie).', variants: BASIC, tokens: ['--muted'] },
    { id: 'legend', group: 'content', name: 'Legenda', selector: '.uisLegend',
      description: 'Rozbaľovacia legenda pod tabuľkami.', variants: BASIC, tokens: ['--surface'] },
    { id: 'details', group: 'content', name: 'Skrývače a skrátený text', selector: '.hider, .uisShortenText, .hiding_place',
      description: 'Rozbaľovacie bloky a skrátené texty s „viac“.', variants: BASIC, tokens: ['--surface'] },

    { id: 'buttons', group: 'controls', name: 'Tlačidlá', selector: 'input[type="submit"], input[type="button"], input[type="reset"], button',
      description: 'Tlačidlá formulárov AIS.',
      variants: [v('default', 'Jemné'), v('solid', 'Plné'), v('outline', 'Rám'), v('pill', 'Kapsula'), v('raised', 'Vystúpené'), v('inset', 'Zasunuté')],
      tokens: ['--button-bg', '--button-fg', '--button-border', '--button-radius'] },
    { id: 'fields', group: 'controls', name: 'Textové polia a výbery', selector: 'input:is([type="text"], [type="password"], [type="search"], [type="number"], [type="email"], [type="tel"], [type="url"], [type="date"], [type="datetime-local"], [type="time"], :not([type])), select, textarea',
      description: 'Vstupné polia, rozbaľovacie zoznamy a viacriadkové polia.',
      variants: [v('default', 'Rám'), v('underline', 'Podčiarknuté'), v('filled', 'Vyplnené'), v('raised', 'Vystúpené'), v('inset', 'Zasunuté')],
      tokens: ['--field-bg', '--field-fg', '--field-border', '--field-radius'] },
    { id: 'checks', group: 'controls', name: 'Zaškrtávacie polia a prepínače', selector: 'input[type="checkbox"], input[type="radio"]',
      description: 'Mení iba farbu. Vzhľad určuje prehliadač, aby fungovali aj prepínače v cookie lište.',
      variants: BASIC, tokens: ['--accent'] },
    { id: 'suggest', group: 'controls', name: 'Našeptávač', selector: '.UISSuggestPanel, .ui-autocomplete',
      description: 'Zoznam návrhov pri písaní do vyhľadávacích polí.', variants: BASIC, tokens: ['--popup-bg'] },

    { id: 'messages', group: 'messages', name: 'Hlásenia', selector: '.uis_msg',
      description: 'Informácie, tipy, potvrdenia a chyby v obsahu stránky.',
      variants: [v('default', 'Podfarbené'), v('outline', 'Rám'), v('bar', 'Pruh vľavo')],
      tokens: ['--info', '--warn', '--crit', '--ok'] },
    { id: 'cookies', group: 'messages', name: 'Cookie lišta', selector: '#cookieconsent',
      description: 'Lišta so súhlasom s cookies.', variants: BASIC, tokens: ['--popup-bg'] },

    { id: 'dialogs', group: 'overlays', name: 'Dialógy', selector: '#uisFixedBox .obsah, #uisFloatingBox, .ui-dialog',
      description: 'Okná, ktoré AIS otvára nad stránkou (napríklad po kliknutí na logo).',
      variants: [v('default', 'Plné'), v('glass', 'Sklo'), v('raised', 'Vystúpené'), v('inset', 'Zasunuté')], tokens: ['--popup-bg', '--popup-border', '--overlay'] },
    { id: 'datepicker', group: 'overlays', name: 'Kalendár a výber času', selector: '#ui-datepicker-div',
      description: 'Kalendár pri poliach s dátumom a posuvníky času.', variants: BASIC, tokens: ['--popup-bg', '--accent'] },

    { id: 'timetable', group: 'special', name: 'Rozvrh v AIS', selector: 'table:has(td.rozvrh-pred, td.rozvrh-cvic)',
      description: 'Týždenný rozvrh na stránke Rozvrhy.', variants: BASIC, tokens: ['--lecture', '--seminar'] },
    { id: 'consents', group: 'special', name: 'Súhlasy', selector: '.souhlasy_table',
      description: 'Tabuľka súhlasov používateľa.', variants: BASIC, tokens: ['--ok'] },
    { id: 'login', group: 'special', name: 'Prihlásenie', selector: '#loginform, .loginform_infobox',
      description: 'Prihlasovací formulár. AIS+ na tejto stránke mení iba vzhľad.', variants: BASIC, tokens: ['--surface'] },
    { id: 'help', group: 'special', name: 'Pomocník', selector: '.help .documentation',
      description: 'Stránka pomocníka, ktorá sa otvorí z otáznika v drobčekovej navigácii.',
      variants: BASIC, tokens: ['--info', '--warn', '--surface-raised'] },

    { id: 'apPanels', group: 'aisplus', name: 'Panely pošty, rozvrhu a úloh', selector: '#ap-home, #ap-schedule',
      description: 'Panely AIS+ na domovskej stránke.',
      variants: [v('default', 'Karty'), v('flat', 'Ploché'), v('glass', 'Sklenené'), v('raised', 'Vystúpené'), v('inset', 'Zasunuté')], tokens: ['--card-bg', '--card-border', '--lecture', '--seminar'] },
    { id: 'apHeader', group: 'aisplus', name: 'Ovládanie AIS+ v hlavičke', selector: '#ap-ctl, .ap-links',
      description: 'Tlačidlá režimu, hľadania a nastavení a vlastné odkazy v lište.', variants: BASIC, tokens: ['--chip-bg'] },
    { id: 'apOverlays', group: 'aisplus', name: 'Hľadanie a hlásenia AIS+', selector: '#ap-palette, #ap-dialog, #ap-toast',
      description: 'Hľadanie Ctrl+K, dialógy a krátke hlásenia AIS+.', variants: BASIC, tokens: ['--popup-bg'] },
  ];

  const GLOBAL = { id: 'global', group: 'layout', name: 'Celá stránka', selector: ':root',
    description: 'Vlastné CSS bez obmedzenia na súčasť. Nahrádza CSS snippety.', variants: BASIC, tokens: [] };

  const BY_ID = Object.fromEntries(COMPONENTS.concat(GLOBAL).map((c) => [c.id, c]));
  const MODES = ['default', 'extend', 'replace', 'original'];
  const MODE_LABELS = { default: 'Predvolené', extend: 'Doplniť', replace: 'Nahradiť', original: 'Pôvodné AIS' };

  /* ---------- user CSS ---------- */

  // Remote url(), @import and script-like constructs are removed; the result is
  // still plain CSS text. This is a guard rail, not a full CSS parser.
  function sanitizeCss(css, max) {
    return String(css || '')
      .replace(/@import[^;]*;?/gi, '')
      .replace(/\burl\(\s*["']?\s*(?:https?:)?\/\/[^)]*\)/gi, '')
      .replace(/expression\s*\(/gi, '')
      .replace(/(?:java|vb)script\s*:/gi, '')
      .replace(/-moz-binding\s*:[^;}]*/gi, '')
      .replace(/behavior\s*:[^;}]*/gi, '')
      .replace(/<\/?style/gi, '')
      .slice(0, max || 20000);
  }

  // Splits a declaration block on top-level semicolons (quotes and parentheses aware).
  function splitDeclarations(block) {
    const out = [];
    let depth = 0, quote = '', start = 0;
    for (let i = 0; i < block.length; i++) {
      const ch = block[i];
      if (quote) { if (ch === quote && block[i - 1] !== '\\') quote = ''; continue; }
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (ch === ';' && depth === 0) { out.push(block.slice(start, i)); start = i + 1; }
    }
    out.push(block.slice(start));
    return out;
  }
  function importantize(block) {
    return splitDeclarations(block).map((d) => {
      if (!d.trim() || !/:/.test(d) || /!important\s*$/i.test(d.trim())) return d;
      if (/^\s*--/.test(d)) return d;   // custom properties stay as written
      return d.replace(/\s*$/, ' !important');
    }).join(';');
  }

  /**
   * Turns user CSS written for one component into page CSS:
   * `&` becomes the component scope, a leading `:root` the page scope, and every
   * declaration gets !important,
   * so user rules always win over AIS+ and the theme.
   */
  function scopeUserCss(componentId, css) {
    const comp = BY_ID[componentId];
    if (!comp) return '';
    const root = ':root:root:root';
    const scope = comp.id === 'global' ? root : root + ' :is(' + comp.selector + ')';
    const src = sanitizeCss(css).replace(/\/\*[\s\S]*?\*\//g, '');
    let out = '';
    let i = 0;
    // Walk the text; a run that ends with `{` is a prelude, a run without braces
    // that ends with `}` is a declaration block.
    while (i < src.length) {
      const open = src.indexOf('{', i);
      const close = src.indexOf('}', i);
      if (open === -1 && close === -1) break;
      if (open !== -1 && (close === -1 || open < close)) {
        const prelude = src.slice(i, open).trim();
        if (prelude.startsWith('@')) out += prelude + '{';
        else {
          const sel = prelude.split(',').map((s) => s.trim()).filter(Boolean)
            .map((s) => {
              if (s.includes('&')) return s.replace(/&/g, scope);
              // `:root …` addresses the whole page (this is how the copied default CSS is written).
              if (/^:root(?![\w-])/.test(s)) return root + s.slice(5);
              return scope + ' ' + s;
            }).join(', ');
          out += (sel || scope) + '{';
        }
        i = open + 1;
      } else {
        out += importantize(src.slice(i, close)) + '}';
        i = close + 1;
      }
    }
    return out;
  }

  function compVariantExists(id, variant) {
    const comp = BY_ID[id];
    return !!(comp && comp.variants.some((item) => item.id === variant));
  }

  /** Effective config of one component for the given theme (defaults filled in). */
  function componentConfig(settings, id, themeId) {
    const raw = (settings.components && settings.components[id]) || {};
    const css = raw.perTheme ? ((raw.themeCss || {})[themeId] || '') : (raw.css || '');
    const themeVariant = raw.themeVariants && raw.themeVariants[themeId];
    const variant = compVariantExists(id, themeVariant) ? themeVariant : (raw.variant || 'default');
    return { variant, mode: raw.mode || 'default', css, perTheme: !!raw.perTheme };
  }

  /**
   * Page-level state derived from component settings:
   * skip = components whose AIS+ CSS is off, variants = html attributes, css = user CSS.
   */
  function pageState(settings, computed) {
    const skip = [];
    const variants = {};
    const css = [];
    const allowCustom = !computed.locked;
    for (const comp of COMPONENTS.concat(GLOBAL)) {
      const cfg = componentConfig(settings, comp.id, computed.theme);
      if (!allowCustom) continue;
      if (cfg.mode === 'replace' || cfg.mode === 'original') skip.push(comp.id);
      // Under a fun theme the whole block is already off through allowCustom; once the user
      // unlocks it (and takes the warning), a picked variant has to land like the mode and the
      // custom CSS beside it. Testing computed.fun here instead kept variants dead after the
      // unlock, so the choice in the settings did nothing.
      if (cfg.variant !== 'default' && cfg.mode !== 'replace' && cfg.mode !== 'original') variants[comp.id] = cfg.variant;
      if (cfg.css && cfg.mode !== 'original') css.push('/* ' + comp.id + ' */\n' + scopeUserCss(comp.id, cfg.css));
    }
    return { skip, variants, css: css.join('\n') };
  }

  Object.assign(AP, {
    COMPONENT_GROUPS: GROUPS, COMPONENTS, COMPONENT_GLOBAL: GLOBAL, COMPONENT_BY_ID: BY_ID,
    COMPONENT_MODES: MODES, COMPONENT_MODE_LABELS: MODE_LABELS,
    sanitizeCss, scopeUserCss, componentConfig, pageState,
  });
})(self);
