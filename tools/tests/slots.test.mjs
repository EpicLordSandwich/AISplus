import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.self = globalThis;
await import('../../text-utils.js');
const S = globalThis.BU.slots;

test('automát vygeneruje tri platné symboly', () => {
  assert.deepEqual(S.spin(() => 0), [0, 0, 0]);
  assert.deepEqual(S.spin(() => 0.9999), [6, 6, 6]);
  assert.deepEqual(S.spin(() => 1), [6, 6, 6]);
  const reels = S.spin();
  assert.equal(reels.length, 3);
  for (const i of reels) assert.ok(S.SYMBOLS[i], String(i));
});

test('automát vyhodnotí jackpot, pár a prehru', () => {
  assert.equal(S.evaluate([2, 2, 2]), 'jackpot');
  assert.equal(S.evaluate([2, 2, 5]), 'pair');
  assert.equal(S.evaluate([2, 5, 2]), 'pair');
  assert.equal(S.evaluate([5, 2, 2]), 'pair');
  assert.equal(S.evaluate([1, 2, 3]), 'none');
  assert.equal(S.evaluate(null), 'none');
  assert.equal(S.evaluate([1, 2]), 'none');
});

test('automát je len na stránke hier a rešpektuje kill-switch', () => {
  const content = readFileSync('content.js', 'utf8');
  assert.match(content, /\/auth\/herna/);
  assert.match(content, /if \(!isTop \|\| offNow\(\)\) return;/);
  assert.match(content, /slotMachine\(\);/);
  const css = readFileSync('base.css', 'utf8');
  assert.match(css, /html:not\(\[data-bu-off\]\) #bu-slots/);
  assert.doesNotMatch(css, /#bu-slots[^}]*url\(/);
});
