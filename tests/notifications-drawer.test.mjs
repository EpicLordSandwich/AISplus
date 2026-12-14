import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('notification centre is an independent drawer with a configurable keyboard shortcut, not a dashboard tile', () => {
  const settings = read('src/core/settings.js');
  const notifications = read('src/content/notifications.js');
  const palette = read('src/content/palette.js');
  assert.match(settings, /notifications: true, notificationTile: false/);
  assert.match(notifications, /AP.features.register/);
  assert.doesNotMatch(notifications, /function renderTile|ap-notifications/);
  assert.match(settings, /combo: 'Alt\+Shift\+N', action: 'toggleNotifications'/);
  assert.match(settings, /id: 'toggleNotifications'/);
  assert.match(palette, /case 'toggleNotifications'/);
  assert.match(notifications, /ap-notice-drawer/);
  assert.match(notifications, /drawer\.tabIndex = -1/);
  assert.match(notifications, /aria-controls', 'ap-notice-drawer'/);
  assert.match(notifications, /trigger\.setAttribute\('aria-expanded', 'true'\)/);
  assert.match(notifications, /shortcutLabel = shortcut\.split\('\+'\)\.join\(' \+ '\)/);
  assert.match(notifications, /bodyLocked = true/);
  assert.match(notifications, /bodyLocked = false/);
  assert.match(notifications, /let drawerState = 'closed'/);
  assert.match(notifications, /drawerState === 'open' \|\| drawerState === 'opening'/);
  assert.match(notifications, /transitionToken !== token/);
  assert.match(notifications, /document\.body\.style\.overflow === 'hidden'/);
  assert.match(notifications, /clearTimeout\(closeTimer\)/);
  assert.match(notifications, /function safeCollect\(\)/);
  assert.match(notifications, /ap-ctl-btn ap-notice-trigger/);
  assert.match(notifications, /toolbar\.appendChild\(trigger\)/);
  assert.match(notifications, /role', 'dialog'/);
  assert.match(notifications, /classList\.add\('is-open'\)/);
  assert.match(notifications, /event\.key === 'Escape'/);
});

test('drawer styles slide in from the right and honour reduced motion', () => {
  const css = read('build/ais-plus.css');
  assert.match(css, /\.ap-notice-drawer[^}]*transform: translateX\(100%\)/);
  assert.match(css, /\.ap-notice-overlay\.is-open \.ap-notice-drawer \{ transform: translateX\(0\)/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test('page observer ignores mutations inside the notification drawer to prevent a render loop', () => {
  const page = read('src/content/page.js');
  assert.match(page, /t\.closest\('\.ap-ui, \.ap-notice-overlay, \.ap-notice-trigger'\)/);
  assert.match(page, /runFeatures\('update'\)/);
  assert.match(page, /notification UI is mounted directly under/);
});

test('notification cards use padded responsive rows and wrap long AIS text safely', () => {
  const css = read('src/styles/components/apPanels.css');
  assert.match(css, /\.ap-notice-drawer-body \.ap-notice \{ display: grid; grid-template-columns: minmax\(0, 1fr\) auto/);
  assert.match(css, /\.ap-notice-drawer-body \.ap-notice-content small[^}]*overflow-wrap: anywhere/);
  assert.match(css, /@media \(max-width: 520px\)/);
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\)/);
});
