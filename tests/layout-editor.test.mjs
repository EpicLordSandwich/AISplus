import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('home editor is one visual composition with no duplicate widget visibility switches', () => {
  const html = read('options/options.html');
  const js = read('options/options.js');
  const home = html.match(/<section class="panel" id="domov">[\s\S]*?<\/section>/)?.[0] || '';
  assert.match(home, /id="layoutEditor"/);
  assert.match(home, /id="homeAddPanel"/);
  assert.doesNotMatch(home, /resetHomeLayout|Obnoviť predvolené/);
  assert.doesNotMatch(home, /notificationTile|Dlaždica Notifikácie|id="today"|id="mail"|id="schedule"|id="todo"|id="pomodoro"/);
  assert.doesNotMatch(home, /Pozícia [0-9]|Hlavný panel|Umiestnenie panelov|Poradie upravíš šípkami/);
  assert.match(js, /function saveHomeOrder\(order\)/);
  assert.match(js, /home-layout-tile-select/);
  assert.match(js, /next\[other\] = next\[i\]/);
  assert.match(js, /next\.splice\(i, 1\)/);
  assert.match(js, /notificationTile: false/);
});

test('notifications are a side drawer, never a dashboard widget', () => {
  const settings = read('src/core/settings.js');
  const notifications = read('src/content/notifications.js');
  const home = read('src/content/home.js');
  assert.match(settings, /notificationTile: false/);
  assert.match(settings, /const PANELS = \['today', 'mail', 'todo', 'pomodoro', 'schedule'\]/);
  assert.doesNotMatch(notifications, /function renderTile|ap-notifications/);
  assert.doesNotMatch(home, /ap-notifications/);
  assert.match(notifications, /ap-notice-drawer/);
});

test('layout variants still have explicit editor geometry and compact side mode', () => {
  const editorCss = read('options/options.css');
  const panelCss = read('src/styles/components/apPanels.css');
  assert.match(editorCss, /layout-editor-grid\[data-layout="wide"\] \.slot-2 \{ grid-column: 1 \/ -1/);
  assert.match(editorCss, /layout-editor-grid\[data-layout="side"\] \.slot-2 \{ grid-column: 2/);
  assert.match(editorCss, /layout-editor-grid\[data-layout="wide"\]\[data-count="4"\] \.slot-3 \{ grid-column: 1 \/ -1/);
  assert.match(editorCss, /\.layout-editor-grid\[data-layout="two"\]\[data-count="3"\] \.slot-2,\s*\.layout-editor-grid\[data-layout="two"\]\[data-count="5"\] \.slot-4 \{ grid-column: 1 \/ -1/);
  assert.match(panelCss, /data-ap-layout="wide".*data-ap-slot="2"/);
  assert.match(panelCss, /data-ap-layout="side".*data-ap-slot="2"/);
  assert.match(panelCss, /data-ap-layout="wide"\] #ap-home\[data-ap-count="4"\] > \.ap-panel\[data-ap-slot="3"\]/);
  assert.match(panelCss, /data-ap-layout="two"\] #ap-home\[data-ap-count="3"\] > \.ap-panel\[data-ap-slot="2"\],\s*\$\[data-ap-layout="two"\] #ap-home\[data-ap-count="5"\] > \.ap-panel\[data-ap-slot="4"\] \{ grid-column: 1 \/ -1/);
  assert.match(panelCss, /data-ap-count="2"/);
  assert.doesNotMatch(panelCss, /data-ap-slot="5"/);
});
