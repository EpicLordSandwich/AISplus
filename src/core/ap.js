// AIS+ shared namespace: logging, small DOM helpers and in-page strings.
// Loaded first everywhere (content script, popup, options, background).
(function (g) {
  'use strict';

  const AP = (g.AP = g.AP || {});

  const debug = (scope, err) => {
    try { if (err !== undefined) console.debug('[AIS+] ' + scope, err); } catch (_) { /* console unavailable */ }
  };
  const warn = (scope, err) => {
    try { console.warn('[AIS+] ' + scope, err); } catch (_) { /* console unavailable */ }
  };

  /** Creates an element with optional class name and text content. */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  const STRINGS = {
    sk: {
      linkName: 'Názov odkazu v lište',
      linkUrl: 'Adresa (z tejto stránky, dá sa zmeniť)',
      pomodoro: 'Pomodoro', pomodoroWork: 'Sústredenie', pomodoroBreak: 'Prestávka',
      pomodoroStart: 'Spustiť', pomodoroPause: 'Pozastaviť', pomodoroReset: 'Od začiatku',
      pomodoroToBreak: 'Prejsť na prestávku', pomodoroToWork: 'Prejsť na sústredenie',
      pomodoroWorkOver: 'Sústredenie je za tebou, daj si prestávku.',
      pomodoroBreakOver: 'Prestávka skončila, poďme na to.',
      ok: 'OK', cancel: 'Zrušiť', save: 'Uložiť', close: 'Zavrieť',
      added: 'Pridané do lišty: ',
      alreadyThere: 'Táto stránka už v lište je',
      dumped: 'Diagnostika skopírovaná',
      copyFail: 'Kopírovanie zlyhalo',
      pickHint: 'Klikni na prvok, ktorý chceš skopírovať (Esc zruší)',
      picked: 'Prvok skopírovaný',
      demoRequired: 'Zapni Demo režim v nastaveniach (Vývojár)',
      searchPh: 'Hľadať v AIS…', noResults: 'Nič sa nenašlo',
      myLinks: 'Moje odkazy', actions: 'Akcie', action: 'Akcia', recent: 'Nedávne', other: 'Iné',
      palHint: '↵ otvoriť · ↑↓ výber · Esc zavrieť',
      paletteTitle: 'Hľadať v AIS',
      addTitle: 'Pridať túto stránku do lišty', setTitle: 'Nastavenia AIS+',
      modeLight: 'Prepnúť na svetlý režim', modeDark: 'Prepnúť na tmavý režim',
      mail: 'Pošta', schedule: 'Rozvrh', todo: 'Úlohy',
      refresh: 'Obnoviť', collapse: 'Zbaliť', expand: 'Rozbaliť',
      loading: 'Načítavam…', updating: 'obnovujem…', fromCache: 'z vyrovnávacej pamäte',
      updatedAt: 'obnovené ', noMail: 'Žiadne správy.', mailError: 'Poštu sa nepodarilo načítať.',
      today: 'Dnes', tomorrow: 'Zajtra', week: 'Týždeň', overview: 'Prehľad', weekGrid: 'Mriežka',
      noClassToday: 'Dnes nemáš výučbu', noClassTomorrow: 'Zajtra nemáš výučbu', freeDay: 'Voľný deň',
      lecture: 'Prednáška', seminar: 'Cvičenie', moreVariants: 'ďalšie možnosti: ',
      fullSchedule: 'Celý rozvrh', retry: 'Skúsiť znova', exported: 'Rozvrh exportovaný',
      exportFail: 'Export zlyhal', schedError: 'Rozvrh sa nepodarilo načítať.',
      noStudentId: 'ID študenta sa nepodarilo zistiť.', checkLogin: 'Skontroluj prihlásenie do AIS.',
      addTask: 'Pridať úlohu', editTask: 'Upraviť úlohu', deleteTask: 'Zmazať úlohu', noTasks: 'Žiadne úlohy.',
      taskTitle: 'Názov', taskType: 'Typ', taskDue: 'Termín', taskNotes: 'Poznámky', optional: 'nepovinné',
      taskTitleRequired: 'Vyplň názov úlohy.', taskPlaceholder: 'napr. Odovzdať laboratórnu správu',
      typeTask: 'úloha', typeCredit: 'zápočet', typeExam: 'skúška',
    },
    en: {
      linkName: 'Link name',
      linkUrl: 'Address (this page, editable)',
      pomodoro: 'Pomodoro', pomodoroWork: 'Focus', pomodoroBreak: 'Break',
      pomodoroStart: 'Start', pomodoroPause: 'Pause', pomodoroReset: 'Restart',
      pomodoroToBreak: 'Switch to break', pomodoroToWork: 'Switch to focus',
      pomodoroWorkOver: 'Focus done, take a break.',
      pomodoroBreakOver: 'Break over, back to it.',
      ok: 'OK', cancel: 'Cancel', save: 'Save', close: 'Close',
      added: 'Added to the bar: ',
      alreadyThere: 'This page is already in the bar',
      dumped: 'Diagnostics copied',
      copyFail: 'Copying failed',
      pickHint: 'Click the element you want to copy (Esc cancels)',
      picked: 'Element copied',
      demoRequired: 'Turn on Demo mode in settings (Developer)',
      searchPh: 'Search AIS…', noResults: 'No results',
      myLinks: 'My links', actions: 'Actions', action: 'Action', recent: 'Recent', other: 'Other',
      palHint: '↵ open · ↑↓ select · Esc close',
      paletteTitle: 'Search AIS',
      addTitle: 'Add this page to the bar', setTitle: 'AIS+ settings',
      modeLight: 'Switch to light mode', modeDark: 'Switch to dark mode',
      mail: 'Mail', schedule: 'Timetable', todo: 'Tasks',
      refresh: 'Refresh', collapse: 'Collapse', expand: 'Expand',
      loading: 'Loading…', updating: 'updating…', fromCache: 'from cache',
      updatedAt: 'updated ', noMail: 'No messages.', mailError: 'Could not load mail.',
      today: 'Today', tomorrow: 'Tomorrow', week: 'Week', overview: 'Overview', weekGrid: 'Grid',
      noClassToday: 'No classes today', noClassTomorrow: 'No classes tomorrow', freeDay: 'No classes',
      lecture: 'Lecture', seminar: 'Seminar', moreVariants: 'other options: ',
      fullSchedule: 'Full timetable', retry: 'Try again', exported: 'Timetable exported',
      exportFail: 'Export failed', schedError: 'Could not load the timetable.',
      noStudentId: 'Could not determine the student ID.', checkLogin: 'Check that you are signed in to AIS.',
      addTask: 'Add task', editTask: 'Edit task', deleteTask: 'Delete task', noTasks: 'No tasks.',
      taskTitle: 'Title', taskType: 'Type', taskDue: 'Due', taskNotes: 'Notes', optional: 'optional',
      taskTitleRequired: 'Enter a task title.', taskPlaceholder: 'e.g. Submit the lab report',
      typeTask: 'task', typeCredit: 'credit', typeExam: 'exam',
    },
  };

  /** Language of the current AIS page (lang parameter), falling back to the browser. */
  function lang() {
    const href = String(g.location ? g.location.href : '');
    const m = /[?&;]lang=(sk|en|cz)\b/i.exec(href);
    if (m) return m[1].toLowerCase() === 'en' ? 'en' : 'sk';
    // AIS marks its pages with the interface language; the browser language is the fallback.
    const doc = String((g.document && g.document.documentElement && g.document.documentElement.lang) || '');
    if (doc) return /^en/i.test(doc) ? 'en' : 'sk';
    const nav = String((g.navigator && g.navigator.language) || '');
    return /^en/i.test(nav) ? 'en' : 'sk';
  }
  function t(key) {
    const table = STRINGS[lang()] || STRINGS.sk;
    return table[key] || STRINGS.sk[key] || key;
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { debug('clipboard', e); }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return !!ok;
    } catch (e) { debug('execCommand copy', e); return false; }
  }

  const uid = () => Math.random().toString(36).slice(2, 10);

  /* Is `remote` a newer release than `local`? Both look like "v2.1.0" or "2.0.0-beta.2".
     x.y.z decides first. On a tie a release without a pre-release suffix beats one with it, and
     two pre-releases are compared part by part, numbers as numbers, the rest as text, the way
     semver orders them. Comparing the parts is what the background's own version used to skip,
     so a beta never saw the next beta of the same x.y.z. */
  function isNewerVersion(remote, local) {
    const split = (v) => {
      const s = String(v == null ? '' : v).trim().replace(/^v/, '');
      const cut = s.indexOf('-');
      return {
        main: (cut < 0 ? s : s.slice(0, cut)).split('.').map(Number),
        pre: cut < 0 ? [] : s.slice(cut + 1).split('.'),
      };
    };
    const a = split(remote), b = split(local);
    for (let i = 0; i < 3; i++) {
      const x = a.main[i] || 0, y = b.main[i] || 0;
      if (x !== y) return x > y;
    }
    if (!a.pre.length || !b.pre.length) return !a.pre.length && b.pre.length > 0;
    for (let i = 0; i < Math.max(a.pre.length, b.pre.length); i++) {
      const x = a.pre[i], y = b.pre[i];
      if (x === undefined) return false;  // fewer parts, so the older of the two
      if (y === undefined) return true;
      const nx = Number(x), ny = Number(y);
      if (x !== '' && y !== '' && Number.isFinite(nx) && Number.isFinite(ny)) {
        if (nx !== ny) return nx > ny;
      } else if (x !== y) return x > y;
    }
    return false;
  }

  // Shared by the AIS pages and the settings page, so the mode button looks the same in both.
  const MODE_ICONS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  };
  Object.assign(AP, { debug, warn, el, t, lang, copyText, uid, isNewerVersion, STRINGS, MODE_ICONS });
})(self);
