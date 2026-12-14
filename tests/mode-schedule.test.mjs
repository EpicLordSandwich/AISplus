// Unit tests for local-time automatic theme switching.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = process.env.AP_SRC || new URL('..', import.meta.url).pathname;
const ctx = { console };
ctx.self = ctx;
vm.createContext(ctx);
for (const f of ['src/core/ap.js', 'src/core/themes.js', 'src/core/components.js', 'src/core/settings.js']) {
  vm.runInContext(fs.readFileSync(`${SRC}/${f}`, 'utf8'), ctx, { filename: f });
}
const AP = ctx.AP;
const at = (hour, minute) => new Date(2026, 11, 11, hour, minute, 0, 0).getTime();

test('scheduled theme follows light and dark boundaries in local time', () => {
  const plan = { enabled: true, lightAt: '07:00', darkAt: '19:00' };
  assert.equal(AP.scheduledMode(plan, at(6, 59)), 'dark');
  assert.equal(AP.scheduledMode(plan, at(7, 0)), 'light');
  assert.equal(AP.scheduledMode(plan, at(18, 59)), 'light');
  assert.equal(AP.scheduledMode(plan, at(19, 0)), 'dark');
});

test('scheduled theme supports a dark period that crosses midnight', () => {
  const plan = { enabled: true, lightAt: '19:00', darkAt: '07:00' };
  assert.equal(AP.scheduledMode(plan, at(6, 59)), 'light');
  assert.equal(AP.scheduledMode(plan, at(7, 0)), 'dark');
  assert.equal(AP.scheduledMode(plan, at(18, 59)), 'dark');
  assert.equal(AP.scheduledMode(plan, at(19, 0)), 'light');
});

test('Auto uses the time plan, while manual modes remain overrides', () => {
  const plan = { enabled: true, lightAt: '07:00', darkAt: '19:00' };
  assert.equal(AP.resolveMode('auto', plan, at(20, 0)), 'dark');
  assert.equal(AP.resolveMode('auto', plan, at(9, 0)), 'light');
  assert.equal(AP.resolveMode('light', plan, at(20, 0)), 'light');
  assert.equal(AP.resolveMode('dark', plan, at(9, 0)), 'dark');
});

test('invalid schedule times are normalized and equal boundaries disable the plan', () => {
  const invalid = AP.normalize({ modeSchedule: { enabled: true, lightAt: '25:88', darkAt: '20:00' } });
  assert.deepEqual({ ...invalid.modeSchedule }, { enabled: true, lightAt: '07:00', darkAt: '20:00' });
  const ambiguous = AP.normalize({ modeSchedule: { enabled: true, lightAt: '08:00', darkAt: '08:00' } });
  assert.equal(ambiguous.modeSchedule.enabled, false);
});

test('legacy dashboard order migrates Today but retires the notifications tile and respects disabled widgets', () => {
  const migrated = AP.normalize({ ui: { order: ['mail', 'todo', 'pomodoro', 'schedule'] } });
  assert.deepEqual(Array.from(migrated.ui.order), ['today', 'mail', 'todo', 'schedule']);
  assert.equal(migrated.ui.notificationTile, false);
  assert.equal(migrated.ui.notifications, true);
});
