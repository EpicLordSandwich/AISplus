import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.self = globalThis;
globalThis.matchMedia = globalThis.matchMedia || (() => ({ matches: false, addEventListener: () => {} }));
await import('../../themes.js');
const BU = globalThis.BU;

const evt = (o) => ({
  code: o.code || 'K', ctrlKey: !!o.ctrl, metaKey: !!o.meta, altKey: !!o.alt, shiftKey: !!o.shift,
  key: o.key || '', repeat: false, isComposing: false,
});

test('predvolené skratky sú v DEFAULTS a v SYNC_KEYS', () => {
  assert.deepEqual(BU.DEFAULTS.keybinds.map((k) => [k.combo, k.action]), [['Mod+K', 'palette'], ['Mod+Shift+M', 'toggleMode']]);
  assert.ok(BU.SYNC_KEYS.includes('keybinds'));
  assert.equal(BU.normalize(null).keybinds.length, 2);
});

test('normalize zahodí neznáme akcie, neplatné kombinácie a duplicity', () => {
  const raw = [
    { id: 'a', combo: 'Mod+K', action: 'palette' },
    { id: 'b', combo: 'Mod+Shift+K', action: 'neexistuje' },
    { id: 'c', combo: 'K', action: 'dump' },
    { id: 'd', combo: 'Mod+K', action: 'toggleMode' },
    { id: 'e', combo: 'Mod+Alt+Shift+F3', action: 'dump' },
    { id: 'f', combo: 'Alt+Shift+I', action: 'pick' },
  ];
  const n = BU.normalize({ keybinds: raw }).keybinds;
  assert.equal(n.length, 3, JSON.stringify(n));
  assert.deepEqual(n.map((k) => k.combo), ['Mod+K', 'Mod+Alt+Shift+F3', 'Alt+Shift+I']);
  assert.deepEqual(BU.normalize({ keybinds: 'nonsense' }).keybinds, BU.DEFAULTS.keybinds);
  const many = Array.from({ length: 40 }, (_, i) => ({ id: 'k' + i, combo: 'Alt+' + String.fromCharCode(65 + (i % 26)) + (i > 25 ? 'X' : ''), action: 'dump' }));
  assert.ok(BU.normalize({ keybinds: many }).keybinds.length <= 30);
});

test('goLink akcie prežijú len pre existujúce odkazy', () => {
  const links = [{ id: 'l1', name: 'Pošta', url: '/auth/posta/slozka.pl' }];
  const n = BU.normalize({ links, keybinds: [
    { id: 'a', combo: 'Mod+G', action: 'goLink:l1' },
    { id: 'b', combo: 'Alt+G', action: 'goLink:neznamy' },
  ] }).keybinds;
  assert.equal(n.length, 1);
  assert.equal(n[0].action, 'goLink:l1');
});

test('konflikt duplicitnej kombinácie sa nájde', () => {
  assert.equal(BU.findKeybindConflict([
    { combo: 'Mod+K', action: 'palette' }, { combo: 'Alt+D', action: 'dump' },
  ]), null);
  assert.equal(BU.findKeybindConflict([
    { combo: 'Mod+K', action: 'palette' }, { combo: 'Alt+D', action: 'dump' }, { combo: 'Mod+K', action: 'openSettings' },
  ]), 'Mod+K');
});

test('rezervované kombinácie sa odmietnu', () => {
  for (const c of ['Mod+C', 'Mod+V', 'Mod+A', 'Mod+S', 'Mod+Tab', 'Alt+F4', 'F5', 'F11', 'F12']) {
    assert.equal(BU.isReservedCombo(c), true, c);
  }
  for (const c of ['Mod+K', 'Mod+Shift+M', 'Alt+Shift+I', 'F3', 'Mod+Alt+D']) {
    assert.equal(BU.isReservedCombo(c), false, c);
  }
});

test('comboFromEvent zodpovedá kombinácii', () => {
  assert.equal(BU.comboFromEvent(evt({ code: 'KeyK', ctrl: true })), 'Mod+K');
  assert.equal(BU.comboFromEvent(evt({ code: 'KeyM', meta: true, shift: true })), 'Mod+Shift+M');
  assert.equal(BU.comboFromEvent(evt({ code: 'KeyD', alt: true, shift: true })), 'Alt+Shift+D');
  assert.equal(BU.comboFromEvent(evt({ code: 'F5' })), 'F5');
  assert.equal(BU.comboFromEvent(evt({ code: 'KeyK' })), '', 'bez modifikátora sa ignoruje');
});

test('ACTIONS majú slovenské názvy a skupiny', () => {
  const ids = BU.ACTIONS.map((a) => a.id);
  for (const id of ['palette', 'toggleMode', 'openSettings', 'addPage', 'toggleHere', 'goMail', 'goDocs', 'goSchedule', 'reloadMail', 'reloadSchedule', 'toggleMailCollapse', 'dump', 'pick']) {
    assert.ok(ids.includes(id), id);
  }
  assert.ok(BU.ACTIONS.every((a) => a.name && a.group));
});

test('export/import zachová keybinds', () => {
  const kb = [{ id: 'x', combo: 'Alt+Shift+T', action: 'dump' }];
  const exported = JSON.stringify(BU.normalize({ keybinds: kb }), null, 2);
  assert.deepEqual(BU.normalize(JSON.parse(exported)).keybinds, kb);
});
