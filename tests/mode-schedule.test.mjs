// Unit tests for local-time automatic theme switching.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from './helpers/core.mjs';

const AP = loadCore();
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

test('by default mail and tasks sit side by side above the timetable; Today and notifications are off', () => {
  const d = AP.normalize({});
  assert.equal(d.ui.layout, 'wide');
  assert.deepEqual(Array.from(d.ui.order), ['mail', 'todo', 'schedule']);
  assert.equal(d.ui.today, false);
  assert.equal(d.ui.notifications, false);
});
test('a saved panel order is kept as it is and switched-off panels drop out', () => {
  const s = AP.normalize({ ui: { order: ['todo', 'mail', 'pomodoro', 'schedule'] } });
  assert.deepEqual(Array.from(s.ui.order), ['todo', 'mail', 'schedule']);
  assert.equal(s.ui.notificationTile, false);
});
