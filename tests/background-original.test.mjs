import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const options = fs.readFileSync(new URL('../options/options.js', import.meta.url), 'utf8');
const manifest = JSON.parse(fs.readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'));

test('background upload stores the original data URL without resizing or re-encoding', () => {
  const block = options.match(/async function encodeBackground\(file\) \{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(block, /return readFile\(file\)/);
  assert.doesNotMatch(block, /canvas|toDataURL|toBlob|createImageBitmap|drawImage|resize/i);
  assert.ok(manifest.permissions.includes('unlimitedStorage'));
  assert.match(options, /file\.size > 20 \* 1024 \* 1024/);
});
