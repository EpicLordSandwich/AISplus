// Static regression checks for the settings navigation and its task-oriented sections.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read } from './helpers/core.mjs';

const html = read('options/options.html');
const js = read('options/options.js');

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
const nav = (html.match(/<nav\b[\s\S]*?<\/nav>/) || [''])[0];
const panelIds = [...html.matchAll(/<section\b[^>]*class="[^"]*\bpanel\b[^"]*"[^>]*\bid="([^"]+)"/g)].map((match) => match[1]);

test('section manager exposes every home panel and saves visibility through the shared layout state', () => {
  const manager = (html.match(/<section class="panel" id="sekcie">[\\s\\S]*?<\\/section>/) || [''])[0];
  assert.match(nav, /href="#sekcie">Manažér sekcií/);
  assert.match(manager, /id="sectionManagerList"/);
  assert.match(js, /function renderSectionManager\\(\\)/);
  assert.match(js, /input.checked = S.ui.order.includes\\(id\\)/);
  assert.match(js, /saveHomeOrder\\(input.checked \? order.concat\\(id\\) : order.filter\\(\\(panel\\) => panel !== id\\)\\)/);
  assert.match(js, /label.textContent = input.checked \? 'Zobrazená' : 'Skrytá'/);
  assert.match(js, /id === 'domov' \\|\\| id === 'sekcie'/);
  for (const name of ['Dnes', 'Pošta', 'Rozvrh', 'Úlohy', 'Pomodoro']) {
    assert.ok(js.includes(name), `missing managed home section: ${name}`);
  }
});

 test('settings HTML has unique element IDs', () => {
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  assert.deepEqual([...new Set(duplicates)], []);
});

test('every settings navigation link targets an existing panel', () => {
  const targets = [...nav.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);
  assert.ok(targets.length > 10, 'expected a complete settings menu');
  for (const target of targets) {
    assert.ok(panelIds.includes(target) || (target === 'pozadie' && js.includes("panel.id = 'pozadie'")), `missing navigation target: ${target}`);
  }
});

test('settings are grouped into separate task-oriented panels', () => {
  for (const panel of ['prehlad', 'volitelne', 'vzhlad', 'domov', 'produktivita', 'rozvrh', 'posta', 'navigacia', 'profil', 'pristupnost', 'skratky', 'zaloha']) {
    assert.ok(panelIds.includes(panel), `missing panel ${panel}`);
  }
  const optional = (html.match(/<section\b[^>]*id="volitelne"[\s\S]*?<\/section>/) || [''])[0];
  for (const key of ['today', 'mail', 'schedule', 'todo', 'pomodoro', 'notifications', 'aisLogo', 'hideOperinfo', 'hideCrumbButtons']) {
    assert.match(optional, new RegExp('data-optional-setting=\"' + key + '\"'));
  }
  assert.match(js, /function renderOptionalFeatures\(\)/);
  const product = (html.match(/<section\b[^>]*id="produktivita"[\s\S]*?<\/section>/) || [''])[0];
  const schedule = (html.match(/<section\b[^>]*id="rozvrh"[\s\S]*?<\/section>/) || [''])[0];
  const mail = (html.match(/<section\b[^>]*id="posta"[\s\S]*?<\/section>/) || [''])[0];
  const navigation = (html.match(/<section\b[^>]*id="navigacia"[\s\S]*?<\/section>/) || [''])[0];
  assert.match(optional, /data-optional-setting="notifications"/);
  assert.match(product, /id="pomodoroWork"/);
  assert.doesNotMatch(product, /id="todo"|id="pomodoro"/);
  assert.match(product, /id="focusModeStatus"/);
  assert.match(schedule, /id="scheduleDay"/);
  assert.match(mail, /id="composeGreeting"/);
  assert.match(navigation, /id="links"/);
  assert.match(navigation, /id="iconGrid"/);
});

test('settings include visible save status, undo/redo and diacritic-insensitive search', () => {
  assert.match(html, /id="saveIndicator"/);
  assert.match(html, /id="undoSettings"/);
  assert.match(html, /id="redoSettings"/);
  assert.match(js, /AP\.text\.fold/);
  assert.match(js, /undoChange\(\)/);
  assert.match(js, /redoChange\(\)/);
  assert.match(js, /history: false/);
});

test('settings page handles the dark/light keyboard command itself', () => {
  assert.match(js, /chrome\.runtime\.onMessage\.addListener\(\(msg, sender\)/);
  assert.match(js, /msg\.name !== 'toggle-mode'/);
  assert.match(js, /AP\.resolveMode\(S\.mode, S\.modeSchedule\)/);
  assert.match(js, /commit\(\{ mode: current === 'dark' \? 'light' : 'dark' \}/);
});
