// AIS+ timetable parsing (raw HTML of rozvrhy_view.pl) and date helpers.
// Parsing uses DOMParser, like the mail reader; the pure helpers below (grid lanes, exports,
// week maths) stay free of DOM and chrome.* so node can test them.
//
// Timetable grid: the day cell (td.zahlavi) is followed by 5-minute columns that
// start at 8:00. One teaching hour is 10 columns plus a 2-column break, so the
// block 8:00–9:50 is colspan 22 and the next block starts at column 24 (10:00).
(function (g) {
  'use strict';
  const AP = g.AP;
  // Whichever AIS the page runs on; a request to another host would be cross-origin and fail.
  const origin = () => (AP.text && AP.text.aisOrigin) ? AP.text.aisOrigin() : 'https://is.stuba.sk';
  const PATH = '/auth/katalog/rozvrhy_view.pl';
  const DAY_START = 8 * 60;
  const STEP = 5;
  const DAY_INDEX = { Po: 1, Ut: 2, St: 3, 'Št': 4, Pi: 5 };
  const DAY_ALIAS = { Mon: 'Po', Tue: 'Ut', Wed: 'St', Thu: 'Št', Fri: 'Pi', Pondelok: 'Po', Utorok: 'Ut', Streda: 'St', 'Štvrtok': 'Št', Piatok: 'Pi' };

  function safeUrl(href, base) {
    if (!href) return '';
    try {
      const u = new URL(href, base || origin());
      return /^https?:$/.test(u.protocol) && AP.text.isAisHost(u.hostname) ? u.href : '';
    } catch (_) { return ''; }
  }
  const pad = (n) => String(n).padStart(2, '0');
  const hhmm = (min) => pad(Math.floor(min / 60)) + ':' + pad(min % 60);
  const fmtDate = (d) => pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear();
  function weekRange(date) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const to = new Date(d); to.setDate(to.getDate() + 6);
    return { from: fmtDate(d), to: fmtDate(to), monday: d };
  }
  function isoWeek(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  }
  function buildScheduleUrl(id, from, to, type) {
    return origin() + PATH + '?' + [
      'rozvrh_student=' + encodeURIComponent(String(id || '')), 'zobraz=1', 'format=html',
      'typ_vypisu=' + (type || 'souhrn'), 'konani_od=' + encodeURIComponent(from), 'konani_do=' + encodeURIComponent(to),
      'poznamky=1', 'lang=sk',
    ].join(';');
  }

  /* ---------- DOM parsing ----------
     AIS nests tables inside cells, so matching tags with regular expressions could never be
     right. The mail reader already uses DOMParser; the timetable now does the same, and the
     tests that feed it HTML run in the browser suite where a DOM exists. */

  const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  // Every element boundary counts as a space. Plain textContent glues the words together, so a
  // day cell holding a nested table would read as "Povnorena" and stop matching the day name.
  function spaced(node) {
    let out = '';
    for (const n of node.childNodes) out += n.nodeType === 3 ? n.textContent : ' ' + spaced(n) + ' ';
    return out;
  }
  const nodeText = (node) => (node ? clean(spaced(node)) : '');

  function parseDoc(html) {
    if (typeof DOMParser === 'undefined') throw new Error('AIS+ schedule parsing needs a DOM');
    return new DOMParser().parseFromString(String(html || ''), 'text/html');
  }

  function mainTable(doc) {
    for (const t of doc.querySelectorAll('table')) {
      if (t.querySelector('tr.zahlavi') && t.querySelector('td.rozvrh-pred, td.rozvrh-cvic')) return t;
    }
    return null;
  }
  function dayOf(label) {
    const s = clean(label);
    if (DAY_INDEX[s]) return s;
    if (DAY_ALIAS[s]) return DAY_ALIAS[s];
    const m = /^(Po|Ut|St|Št|Pi)\b/.exec(s);
    return m ? m[1] : '';
  }

  // Notes come as "(12)" and the text in the next cell, or as "(12) text" in one cell.
  function parseNotes(doc, main) {
    const notes = {};
    for (const t of doc.querySelectorAll('table')) {
      if (t === main || main.contains(t) || t.contains(main)) continue;
      for (const r of t.rows) {
        const cs = [...r.cells].map(nodeText);
        cs.forEach((c, i) => {
          let m = /^\((\d+)\)$/.exec(c);
          if (m && cs[i + 1]) { notes[m[1]] = cs[i + 1]; return; }
          m = /^\((\d+)\)\s+(.+)$/.exec(c);
          if (m) notes[m[1]] = m[2];
        });
      }
    }
    return notes;
  }

  // Room link text may hold "room / group"; otherwise the group follows the link.
  function roomAndGroup(cell, roomLink) {
    if (!roomLink) return { room: '', group: '' };
    const parts = nodeText(roomLink).split(/\s*\/\s*/);
    let room = parts[0] || '';
    let group = parts.slice(1).join(' / ');
    room = room.replace(/\s*\(.*\)\s*$/, '');
    if (!group) {
      // Whatever follows the link up to the next line break or link, as the old header printed it.
      let out = '';
      for (let n = roomLink.nextSibling; n; n = n.nextSibling) {
        if (n.nodeType === 1 && /^(BR|A)$/.test(n.tagName)) break;
        out += n.textContent || '';
      }
      group = clean(out).replace(/^[/,\s-]+/, '').trim();
    }
    return { room, group };
  }

  function bodyRows(main) {
    const tbody = main.tBodies && main.tBodies[0];
    if (tbody) return [...tbody.rows];
    return [...main.rows].filter((r) => !r.closest('thead'));
  }

  function parseSchedule(html, fetchUrl) {
    const empty = { validFrom: '', validTo: '', notes: {}, events: [] };
    const doc = parseDoc(html);
    const main = mainTable(doc);
    if (!main) return empty;
    const notes = parseNotes(doc, main);
    const events = [];
    let day = '';
    for (const r of bodyRows(main)) {
      if (r.classList.contains('rozvrh-sep')) { day = ''; continue; }
      let col = 0;
      for (const c of r.cells) {
        if (c.classList.contains('zahlavi')) { const d = dayOf(nodeText(c)); if (d) day = d; continue; }
        const span = Math.max(1, parseInt(c.getAttribute('colspan'), 10) || 1);
        const pred = c.classList.contains('rozvrh-pred');
        if (day && (pred || c.classList.contains('rozvrh-cvic'))) {
          const ls = [...c.querySelectorAll('a')].map((a) => ({ el: a, href: a.getAttribute('href') || '' }));
          const roomLink = ls.find((l) => /mistnost/i.test(l.href));
          const subjLink = ls.find((l) => /predmet=/.test(l.href));
          const teachLink = ls.find((l) => /clovek\.pl/i.test(l.href));
          const { room, group } = roomAndGroup(c, roomLink && roomLink.el);
          const start = DAY_START + STEP * col;
          events.push({
            day,
            start: hhmm(start),
            end: hhmm(DAY_START + STEP * (col + span)),
            type: pred ? 'pred' : 'cvic',
            room, group,
            subject: subjLink ? nodeText(subjLink.el) : nodeText(c),
            subjectId: subjLink ? ((/[?;&]predmet=([^&;"']+)/.exec(subjLink.href) || [])[1] || '') : '',
            teacher: teachLink ? nodeText(teachLink.el) : '',
            noteRefs: [...c.querySelectorAll('sup')]
              .map((s) => (/^\((\d+)\)$/.exec(clean(s.textContent)) || [])[1])
              .filter(Boolean).map(Number),
            url: safeUrl(subjLink && subjLink.href, fetchUrl),
            roomUrl: safeUrl(roomLink && roomLink.href, fetchUrl),
            teacherUrl: safeUrl(teachLink && teachLink.href, fetchUrl),
          });
        }
        col += span;
      }
    }
    const from = /konani_od=(\d{2}\.\d{2}\.\d{4})/.exec(fetchUrl || '');
    const to = /konani_do=(\d{2}\.\d{2}\.\d{4})/.exec(fetchUrl || '');
    return { validFrom: from ? from[1] : '', validTo: to ? to[1] : '', notes, events };
  }

  const normGroups = (groups) => (groups || []).map((x) => String(x).trim().toLowerCase()).filter(Boolean);
  const groupList = (s) => String(s || '').toLowerCase().split(/[,;/\s]+/).filter(Boolean);

  /** Whether the event takes place on the date (weekday, parity, free days, own groups). */
  function isEventActive(event, notes, date, groups) {
    if (!event || !date) return false;
    if (DAY_INDEX[event.day] !== ((date.getDay() + 6) % 7) + 1) return false;
    const wanted = normGroups(groups);
    for (const ref of event.noteRefs || []) {
      const note = (notes && notes[ref]) || '';
      const parity = /\b(ne)?párny\s+týždeň/i.exec(note);
      if (parity && (isoWeek(date) % 2 === 0) === !!parity[1]) return false;
      for (const m of note.matchAll(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/g)) {
        if (/voľn|nekoná|zrušen/i.test(note) && Number(m[1]) === date.getDate() && Number(m[2]) === date.getMonth() + 1 && Number(m[3]) === date.getFullYear()) return false;
      }
      const only = /Určené\s+pre:\s*(.+)$/i.exec(note);
      if (only && wanted.length && !groupList(only[1]).some((x) => wanted.includes(x))) return false;
    }
    return true;
  }
  function isGroupSelected(ev, notes, selected) {
    const wanted = normGroups(selected);
    if (!wanted.length || !ev) return true;
    if (ev.group && groupList(ev.group).some((x) => wanted.includes(x))) return true;
    for (const ref of ev.noteRefs || []) {
      const only = /Určené\s+pre:\s*(.+)$/i.exec((notes && notes[ref]) || '');
      if (only && groupList(only[1]).some((x) => wanted.includes(x))) return true;
    }
    return !ev.group;
  }

  const colAt = (time) => {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(time || ''));
    return m ? Math.max(0, Math.round((Number(m[1]) * 60 + Number(m[2]) - DAY_START) / STEP)) : 0;
  };
  function hourBlocks(now) {
    const current = now ? now.getHours() : -1;
    const out = [];
    for (let h = 8; h <= 18; h++) out.push({ hour: h, label: h + ':00', col: (h - 8) * 12, current: h === current });
    return out;
  }
  function renderScheduleGrid(model, opts) {
    const notes = (model && model.notes) || {};
    const today = opts && opts.today && typeof opts.today.getDay === 'function' ? opts.today : null;
    const selected = normGroups(opts && opts.selected);
    const weekday = today ? ((today.getDay() + 6) % 7) + 1 : 0;
    const hasToday = weekday >= 1 && weekday <= 5;
    const nowCol = hasToday ? colAt(pad(today.getHours()) + ':' + pad(today.getMinutes())) : -1;
    const days = Object.keys(DAY_INDEX).map((day) => {
      const all = ((model && model.events) || []).filter((ev) => ev.day === day)
        .map((ev) => Object.assign({}, ev, { col: colAt(ev.start), span: Math.max(1, colAt(ev.end) - colAt(ev.start)) }))
        .sort((a, b) => a.col - b.col);
      const variants = new Map();
      for (const ev of all) {
        const key = [ev.subjectId || ev.subject, ev.start, ev.end, ev.type].join('|');
        if (!variants.has(key)) variants.set(key, []);
        variants.get(key).push(ev);
      }
      const cards = [];
      for (const list of variants.values()) {
        let idx = list.findIndex((ev) => isGroupSelected(ev, notes, selected));
        if (idx < 0) idx = 0;
        const primary = list[idx];
        const noteRef = (primary.noteRefs || [])[0] || 0;
        cards.push(Object.assign({}, primary, {
          selected: isGroupSelected(primary, notes, selected),
          noteRef, note: noteRef ? notes[noteRef] || '' : '',
          hidden: list.filter((_, i) => i !== idx), more: list.length - 1,
        }));
      }
      const lanes = [];
      cards.sort((a, b) => a.col - b.col);
      for (const card of cards) {
        let lane = 0;
        while (lanes[lane] && lanes[lane].some((o) => card.col < o.col + o.span && card.col + card.span > o.col)) lane++;
        card.lane = lane;
        (lanes[lane] = lanes[lane] || []).push(card);
      }
      return { day, isToday: hasToday && DAY_INDEX[day] === weekday, cards, laneCount: Math.max(1, lanes.length) };
    });
    return { hours: hourBlocks(hasToday ? today : null), nowCol, days };
  }

  /* ---------- export ---------- */
  function eventDate(monday, day) {
    const idx = DAY_INDEX[day];
    if (!idx) return null;
    return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx - 1);
  }
  const fmtIcs = (d) => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
  const icsEscape = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const csvCell = (v) => { const s = String(v == null ? '' : v); return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const typeLabel = (t) => (t === 'pred' ? 'Prednáška' : 'Cvičenie');

  /** Events of the week starting on `monday` that actually take place (parity, free days, groups). */
  function weekEvents(model, monday, groups) {
    const out = [];
    for (const ev of model.events || []) {
      const date = eventDate(monday, ev.day);
      if (date && isEventActive(ev, model.notes, date, groups) && isGroupSelected(ev, model.notes, groups)) out.push({ ev, date });
    }
    return out.sort((a, b) => a.date - b.date || a.ev.start.localeCompare(b.ev.start));
  }
  function eventsToCsv(model, monday, groups) {
    const lines = [['Deň', 'Dátum', 'Začiatok', 'Koniec', 'Typ', 'Predmet', 'Miestnosť', 'Skupina', 'Vyučujúci'].join(';')];
    for (const { ev, date } of weekEvents(model, monday, groups)) {
      lines.push([ev.day, fmtDate(date), ev.start, ev.end, typeLabel(ev.type), ev.subject, ev.room, ev.group, ev.teacher].map(csvCell).join(';'));
    }
    return lines.join('\r\n');
  }
  const VTIMEZONE = [
    'BEGIN:VTIMEZONE', 'TZID:Europe/Bratislava',
    'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
    'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
    'END:VTIMEZONE',
  ];
  function eventsToIcs(model, monday, groups, now) {
    const stamp = new Date(now || Date.now()).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AIS+//Timetable//SK', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'].concat(VTIMEZONE);
    for (const { ev, date } of weekEvents(model, monday, groups)) {
      const [sh, sm] = ev.start.split(':').map(Number);
      const [eh, em] = ev.end.split(':').map(Number);
      const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), sh, sm);
      const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), eh, em);
      lines.push('BEGIN:VEVENT',
        'UID:' + fmtIcs(start) + '-' + encodeURIComponent(ev.subjectId || ev.subject).slice(0, 32) + '-' + ev.type + '@ais-plus',
        'DTSTAMP:' + stamp,
        'DTSTART;TZID=Europe/Bratislava:' + fmtIcs(start), 'DTEND;TZID=Europe/Bratislava:' + fmtIcs(end),
        'SUMMARY:' + icsEscape(ev.subject + ' (' + typeLabel(ev.type) + ')'),
        'LOCATION:' + icsEscape([ev.room, ev.group].filter(Boolean).join(' / ')),
        'DESCRIPTION:' + icsEscape(ev.teacher), 'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    return lines.join('\r\n') + '\r\n';
  }

  AP.schedule = {
    DAY_INDEX, parseSchedule, isScheduleHtml: (html) => !!mainTable(parseDoc(html)),
    buildScheduleUrl, weekRange, isoWeek, fmtDate, isEventActive, isGroupSelected,
    colAt, hourBlocks, renderScheduleGrid, weekEvents, eventsToCsv, eventsToIcs,
  };
})(self);
