// AIS+ demo profile: fictional data for screenshots and testing.
// Nothing here is fetched and nothing is written to the real cache keys.
(function (g) {
  'use strict';
  const AP = g.AP;
  const pad = (n) => String(n).padStart(2, '0');

  const avatarSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">'
    + '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7f9fc4"/>'
    + '<stop offset="1" stop-color="#c3d4e6"/></linearGradient></defs>'
    + '<rect width="128" height="128" fill="url(#g)"/>'
    + '<circle cx="64" cy="50" r="21" fill="#ffffff" opacity=".92"/>'
    + '<path d="M22 128c3-30 20-46 42-46s39 16 42 46z" fill="#ffffff" opacity=".92"/>'
    + '</svg>';

  const profile = {
    name: 'Jakub Bystrý',
    id: '999001',
    study: 'FEI B-API den [sem 1, roč 1]',
    nameDay: 'Demo',
    avatar: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatarSvg),
  };

  function mails(now) {
    const d = new Date(now);
    const label = (hoursAgo) => {
      const x = new Date(d.getTime() - hoursAgo * 3600000);
      const day = x.toDateString() === d.toDateString() ? 'Dnes' : pad(x.getDate()) + '. ' + pad(x.getMonth() + 1) + '.';
      return day + ' ' + pad(x.getHours()) + ':' + pad(x.getMinutes());
    };
    return [
      ['Zmena miestnosti: Algoritmy', 'Katedra informatiky', 1, true],
      ['Výsledky zápočtovej písomky z matematiky', 'Študijné oddelenie', 3, true],
      ['Pripomienka prihlasovania na skúšky', 'Študijné oddelenie', 7, true],
      ['Úvod do programovania: termín odovzdania', 'P. Príkladová', 20, false],
      ['Zmena miestnosti: cvičenie A2', 'Katedra informatiky', 27, false],
      ['Overenie údajov v zápisnom liste', 'Študijné oddelenie', 49, false],
      ['Konzultácie pred skúškou', 'M. Vzorový', 72, false],
    ].map(([subject, sender, hours, unread], i) => ({
      id: 'demo-mail-' + i, href: '/auth/posta/slozka.pl?lang=sk', subject, sender, date: label(hours), unread,
    }));
  }

  // [day, [type, start column, span, subject id, subject, room, group, teacher, note]]
  const SCHEDULE = [
    ['Po', [['pred', 0, 22, 'ALG', 'Algoritmy', 'DE-300', '', 'M. Vzorová', 0], ['cvic', 24, 22, 'UPR', 'Úvod do programovania', 'DE-401', 'A2', 'P. Príklad', 2]]],
    ['Ut', [['pred', 12, 22, 'MAT', 'Matematika 1', 'DE-205', '', 'J. Učiteľová', 0], ['cvic', 48, 22, 'ALG', 'Algoritmy', 'DE-302', 'B1', 'M. Vzorová', 1]]],
    ['St', [['cvic', 0, 22, 'MAT', 'Matematika 1', 'DE-205', 'A2', 'J. Učiteľová', 0], ['pred', 36, 22, 'UPR', 'Úvod do programovania', 'DE-401', '', 'P. Príklad', 0]]],
    ['Št', [['cvic', 12, 22, 'FYZ', 'Fyzika', 'BC-150', 'A2', 'K. Ukážková', 0]]],
    ['Pi', [['pred', 24, 22, 'FYZ', 'Fyzika', 'BC-150', '', 'K. Ukážková', 0]]],
  ];
  const NOTES = { 1: 'Párny týždeň (podľa kalendára)', 2: 'Určené pre: A2, A3' };

  function scheduleUrl(now) {
    const range = AP.schedule.weekRange(new Date(now));
    return AP.schedule.buildScheduleUrl(profile.id, range.from, range.to);
  }
  function scheduleHtml() {
    const body = SCHEDULE.map(([day, events]) => {
      let row = '<tr><td class="zahlavi">' + day + '</td>';
      let col = 0;
      for (const [type, start, span, id, subject, room, group, teacher, note] of events) {
        for (; col < start; col++) row += '<td></td>';
        row += '<td class="rozvrh-' + type + '" colspan="' + span + '"><div>'
          + '<a href="../mistnosti/?zobrazit_mistnost=' + room.toLowerCase() + '">' + room + '</a>' + (group ? ' / ' + group : '') + '<br>'
          + '<a href="../katalog/syllabus.pl?predmet=' + id + '">' + subject + '</a>' + (note ? '&nbsp;<sup>(' + note + ')</sup>' : '') + '<br>'
          + '<i><a href="../lide/clovek.pl?id=99910' + col + '">' + teacher + '</a></i></div></td>';
        col += span;
      }
      return row + '</tr>';
    }).join('');
    const notes = Object.entries(NOTES).map(([n, t]) => '<tr><td>(' + n + ')</td><td>' + t + '</td></tr>').join('');
    return '<table><thead><tr class="zahlavi"><th></th><th colspan="132">8:00–19:00</th></tr></thead><tbody>' + body + '</tbody></table>'
      + '<table class="poznamky"><tbody>' + notes + '</tbody></table>';
  }

  function todos(now) {
    const d = new Date(now);
    const at = (days, hour) => {
      const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, hour, 0);
      return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()) + 'T' + pad(hour) + ':00';
    };
    return [
      { id: 'demo-t1', title: 'Odovzdať laboratórnu správu z Algoritmov', type: 'task', due: at(1, 18), notes: 'Odovzdanie cez Miesta odovzdania.', done: false, subtasks: [] },
      { id: 'demo-t2', title: 'Zápočet z Úvodu do programovania', type: 'credit', due: at(3, 10), notes: '', done: false, subtasks: [] },
      { id: 'demo-t3', title: 'Skúška z Matematiky 1', type: 'exam', due: at(9, 9), notes: 'Témy 1–12.', done: false, subtasks: [] },
      { id: 'demo-t4', title: 'Prečítať podklady k cvičeniu z fyziky', type: 'task', due: '', notes: '', done: true, subtasks: [] },
    ];
  }

  AP.demo = { profile, mails, scheduleHtml, scheduleUrl, todos };
})(self);
