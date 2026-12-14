import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read } from './helpers/core.mjs';

const manifest = JSON.parse(read('manifest.json'));

test('GitHub update checks request only the optional API origin after an explicit click', () => {
  assert.deepEqual(manifest.optional_host_permissions, ['https://api.github.com/*']);
  assert.equal(manifest.host_permissions, undefined);
  const options = read('options/options.js');
  const checkNow = options.match(/async function checkNow\(\) \{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(checkNow, /chrome\.permissions\.request\(\{ origins: \['https:\/\/api\.github\.com\/\*'\] \}\)/);
  assert.ok(checkNow.indexOf('chrome.permissions.request') < checkNow.indexOf("chrome.runtime.sendMessage({ type: 'update-check'"));
  const background = read('src/background.js');
  assert.match(background, /chrome\.permissions\.contains\(\{ origins: \['https:\/\/api\.github\.com\/\*'\] \}\)/);
  assert.ok(background.indexOf('chrome.permissions.contains') < background.indexOf("fetch('https://api.github.com/"));
  assert.match(read('options/options.html'), /Kontrola prebehne iba po kliknutí/);
});

test('profile undo/redo catches save failures without referencing a block-scoped variable', () => {
  const options = read('options/options.js');
  const replay = options.match(/async function replayHistory\([\s\S]*?\n  \}/)?.[0] || '';
  assert.match(replay, /let expected = '';/);
  assert.match(replay, /expected = JSON\.stringify\(AP\.normalizeProfile\(entry\.snapshot\)\);/);
  assert.match(replay, /catch \(error\) \{\s*ownProfileWrites\.delete\(expected\);/);
});

test('no unexpanded component scope macro ships in the built CSS', () => {
  assert.doesNotMatch(read('build/ais-plus.css'), /(^|\s)\$(?=\s|\[)/m);
});
