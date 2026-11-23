import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.self = globalThis;
globalThis.matchMedia = globalThis.matchMedia || (() => ({ matches: false, addEventListener: () => {} }));
await import('../../themes.js');
await import('../../text-utils.js');
await import('../../schedule.js');
await import('../../demo.js');
const BU = globalThis.BU;
const D = BU.demo;

test('demo profil používa fiktívne údaje a obrázkový avatar', () => {
  assert.equal(D.profile.name, 'Jakub Bystrý');
  assert.equal(D.profile.id, '999001');
  assert.equal(D.profile.email, 'jakub.bystry@example.edu');
  assert.match(D.profile.avatar, /^data:image\/svg\+xml;charset=utf-8,/);
  assert.ok(D.profile.avatar.length > 300, 'avatar je vygenerované SVG, nie externý obrázok');
  assert.ok(!/^https?:\/\//.test(D.profile.avatar), 'demo profil nesmie ťahať externé assety');
});

test('demo pošta má 6–8 správ s bezpečnými odkazmi a relatívnymi dátumami', () => {
  const items = D.mails(new Date('2026-11-22T12:00:00'));
  assert.ok(items.length >= 6 && items.length <= 8);
  for (const m of items) {
    assert.ok(m.href && m.subject && m.sender && m.date);
    const u = new URL(m.href, 'https://is.stuba.sk');
    assert.equal(u.origin, 'https://is.stuba.sk');
    assert.match(u.pathname, /^\/auth\/posta\/slozka\.pl$/);
    assert.equal(typeof m.unread, 'boolean');
  }
  assert.ok(items.some((m) => /miestnos/i.test(m.subject)));
  assert.ok(items.some((m) => /z.počtovk/i.test(m.subject)));
  assert.ok(items.some((m) => /skúšk|registráci/i.test(m.subject)));
  assert.ok(items.some((m) => /vzorov|príklad|katedra|študijn/i.test(m.sender)));
});

test('demo rozvrh vráti hodiny pre dnes aj zajtra z aktuálneho týždňa', () => {
  for (const now of [new Date(2026, 10, 16, 9), new Date(2026, 10, 18, 9), new Date(2026, 10, 22, 9)]) {
    const html = D.scheduleHtml(now);
    const parsed = BU.schedule.parseSchedule(html, D.scheduleUrl(now));
    assert.ok(parsed.events.length >= 5, 'mapa udalostí');
    const week = BU.schedule.weekRange(now);
    assert.equal(parsed.validFrom, week.from);
    assert.equal(parsed.validTo, week.to);
    for (const d of [now, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)]) {
      const day = ['Po', 'Ut', 'St', 'Št', 'Pi'][(d.getDay() + 6) % 7];
      if (!day) continue;
      assert.ok(parsed.events.some((e) => e.day === day), day + ' ' + d.toDateString());
    }
    assert.ok(parsed.events.some((e) => /Algoritmy/.test(e.subject)));
    assert.ok(parsed.events.some((e) => /Matematická analýza/.test(e.subject)));
    assert.ok(parsed.events.some((e) => /Úvod do programovania/.test(e.subject)));
    for (const e of parsed.events) {
      assert.ok(e.room && e.teacher, JSON.stringify(e));
      assert.ok(/^\d{2}:\d{2}$/.test(e.start) && /^\d{2}:\d{2}$/.test(e.end));
    }
  }
});

test('demo To-Do má 5 položiek známych typov s relatívnymi termínmi', () => {
  const items = D.todos(new Date('2026-11-22T12:00:00'));
  assert.equal(items.length, 5);
  for (const t of items) {
    assert.ok(['úloha', 'zápočet', 'skúška'].includes(t.type), t.type);
    assert.ok(t.title && t.id);
    assert.ok(/^\d{4}-\d{2}-\d{2}T/.test(t.deadline), t.deadline);
    assert.equal(t.done, false);
  }
});

test('dev.demo sa zachová v normalize, nie je v synku ani v exporte', () => {
  assert.equal(BU.normalize({ dev: { demo: true } }).dev.demo, true);
  assert.equal(BU.normalize({ dev: { demo: 'nonsense' } }).dev.demo, false);
  assert.equal(BU.normalize(null).dev.demo, false);
  assert.ok(!BU.SYNC_KEYS.includes('dev'));
  const exported = BU.exportState(BU.normalize({ dev: { demo: true }, theme: 'minimal' }));
  assert.ok(!Object.hasOwn(exported, 'dev'));
  assert.equal(exported.theme, 'minimal');
  assert.deepEqual(BU.normalize(JSON.parse(JSON.stringify(exported))).dev, { demo: false });
});
