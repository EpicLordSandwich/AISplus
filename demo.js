// betterAIS: Demo profil – výlučne fiktívne údaje. Načítava sa pred content.js.
// Žiadny fetch, žiadne zápisy do skutočných cache kľúčov; napojenie rieši content.js.
(function (g) {
  'use strict';
  const BU = g.BU;
  if (!BU) return;

  const origin = (typeof location !== 'undefined' && location.origin) ? location.origin : 'https://is.stuba.sk';
  const pad = (n) => String(n).padStart(2, '0');
  const avatarSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">'
    + '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7f9fc4"/>'
    + '<stop offset="1" stop-color="#c3d4e6"/></linearGradient></defs>'
    + '<rect width="128" height="128" rx="64" fill="url(#g)"/>'
    + '<circle cx="64" cy="50" r="21" fill="#ffffff" opacity=".92"/>'
    + '<path d="M22 116c3-25 20-38 42-38s39 13 42 38z" fill="#ffffff" opacity=".92"/>'
    + '</svg>';

  const profile = {
    name: 'Jakub Bystrý',
    id: '999001',
    email: 'jakub.bystry@example.edu',
    avatar: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTT08R7oktEN-vYrKEkJp2ZuFjIfylu68nJjWrtdu5PwA&s=10',
  };

  function mails(now) {
    const d = new Date(now);
    const label = (hoursAgo) => {
      const x = new Date(d.getTime() - hoursAgo * 3600000);
      const day = x.getDate() === d.getDate() ? 'Dnes' : pad(x.getDate()) + '. ' + pad(x.getMonth() + 1) + '.';
      return day + ' ' + pad(x.getHours()) + ':' + pad(x.getMinutes());
    };
    return [
      { subject: 'Zmena miestnosti: Algoritmy', sender: 'Katedra informatiky', hours: 1, unread: true },
      { subject: 'Výsledky zápočtovky z Matematickej analýzy', sender: 'Študijné oddelenie', hours: 3, unread: true },
      { subject: 'Pripomienka registrácie na skúšky', sender: 'Študijné oddelenie', hours: 7, unread: true },
      { subject: 'Úvod do programovania – termín odovzdania', sender: 'P. Vzorová', hours: 20, unread: false },
      { subject: 'Zmena miestnosti: cvičenie A2', sender: 'Katedra informatiky', hours: 27, unread: false },
      { subject: 'Zápisní lístok – overenie údajov', sender: 'Študijné oddelenie', hours: 49, unread: false },
      { subject: 'Konzultácie pred skúškou', sender: 'M. Príklad', hours: 72, unread: false },
    ].map((m, i) => ({
      href: origin + '/auth/posta/slozka.pl?lang=sk',
      subject: m.subject,
      sender: m.sender,
      date: label(m.hours),
      unread: m.unread,
    })).map((m, i) => Object.assign({ id: 'demo-mail-' + i }, m));
  }

  const SCHEDULE = [
    ['Po', [
      { type: 'pred', gap: 0, span: 18, id: 'ALG1', subject: 'Algoritmy', room: 'DE-300', group: '1B-RK', teacher: 'M. Vzorová', tid: '900101' },
      { type: 'cvic', gap: 24, span: 18, id: 'UPR1', subject: 'Úvod do programovania', room: 'DE-401', group: 'A2', teacher: 'P. Príklad', tid: '900102' },
    ]],
    ['Ut', [
      { type: 'pred', gap: 6, span: 18, id: 'MAT1', subject: 'Matematická analýza', room: 'DE-205', group: '1B-RK', teacher: 'J. Učiteľová', tid: '900103' },
    ]],
    ['St', [
      { type: 'cvic', gap: 12, span: 18, id: 'ALG1', subject: 'Algoritmy', room: 'DE-302', group: 'B1', teacher: 'M. Vzorová', tid: '900101' },
      { type: 'pred', gap: 30, span: 18, id: 'UPR1', subject: 'Úvod do programovania', room: 'DE-401', group: 'A2', teacher: 'P. Príklad', tid: '900102' },
    ]],
    ['Št', [
      { type: 'cvic', gap: 6, span: 18, id: 'MAT1', subject: 'Matematická analýza', room: 'DE-205', group: '1B-RK', teacher: 'J. Učiteľová', tid: '900103' },
    ]],
    ['Pi', [
      { type: 'pred', gap: 18, span: 18, id: 'ALG1', subject: 'Algoritmy', room: 'DE-300', group: '1B-RK', teacher: 'M. Vzorová', tid: '900101' },
    ]],
  ];

  function scheduleUrl(now) {
    const range = BU.schedule.weekRange(new Date(now));
    return BU.schedule.buildScheduleUrl(profile.id, range.from, range.to);
  }
  function scheduleHtml(now) {
    const rows = SCHEDULE.map(([day, events]) => {
      let row = '<tr><td class="zahlavi">' + day + '</td>';
      for (const e of events) {
        if (e.gap) row += '<td colspan="' + e.gap + '"></td>';
        row += '<td class="rozvrh-' + e.type + '" colspan="' + e.span + '"><div>'
          + '<a href="/auth/mistnosti/?zobrazit_mistnost=' + e.room.toLowerCase().replace(/[^a-z0-9]/g, '') + '">' + e.room + ' / ' + e.group + '</a><br/>'
          + '<a href="/auth/katalog/syllabus.pl?predmet=' + e.id + '">' + e.subject + '</a><br/>'
          + '<i><a href="/auth/lide/clovek.pl?id=' + e.tid + '">' + e.teacher + '</a></i></div></td>';
      }
      return row + '</tr>';
    }).join('\n');
    return '<div id="base"><div id="stranka"><div class="mainpage"><h1>Osobný rozvrh študenta</h1>'
      + '<table class="rozvrh"><thead><tr class="zahlavi"><th>&nbsp;</th><th colspan="130">8:00 – 20:00</th></tr></thead><tbody>'
      + rows + '</tbody></table></div></div></div>';
  }

  function todos(now) {
    const d = new Date(now);
    const at = (days, hour) => {
      const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, hour, 0);
      return x.toISOString().slice(0, 16);
    };
    return [
      { id: 'demo-t1', title: 'Odovzdať laboratórnu správu z Algoritmov', type: 'úloha', deadline: at(1, 18), notes: 'Odovzdanie cez AIS.', done: false, created: d.getTime() },
      { id: 'demo-t2', title: 'Zápočet z Úvodu do programovania', type: 'zápočet', deadline: at(3, 10), notes: 'Prinesť stabilizačný záznam.', done: false, created: d.getTime() },
      { id: 'demo-t3', title: 'Príprava na skúšku z Matematickej analýzy', type: 'skúška', deadline: at(7, 9), notes: 'Témy 1–12.', done: false, created: d.getTime() },
      { id: 'demo-t4', title: 'Načítať podklady k cvičeniu', type: 'úloha', deadline: at(2, 12), notes: '', done: false, created: d.getTime() },
      { id: 'demo-t5', title: 'Zápočet z Algoritmov', type: 'zápočet', deadline: at(5, 14), notes: '', done: false, created: d.getTime() },
    ];
  }

  BU.demo = { profile, mails, scheduleHtml, scheduleUrl, todos };
})(self);
