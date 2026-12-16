#!/usr/bin/env node
/**
 * Copies the list of schools from src/core/text.js into manifest.json, so the sites AIS+ runs on
 * are written once. Every match list in the manifest (the content script and the resources the
 * page may load) gets the same addresses.
 *
 *   node tools/sync-hosts.mjs            writes the manifest
 *   node tools/sync-hosts.mjs --check    only reports a manifest that is out of date (CI)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const textPath = path.join(root, 'src/core/text.js');
const manifestPath = path.join(root, 'manifest.json');

const block = fs.readFileSync(textPath, 'utf8').match(/const AIS_SCHOOLS = \[([\s\S]*?)\n {2}\];/);
if (!block) {
  console.error('sync-hosts: AIS_SCHOOLS not found in src/core/text.js');
  process.exit(1);
}
const hosts = [...block[1].matchAll(/host:\s*'([^']+)'/g)].map((m) => m[1]);
if (!hosts.length) {
  console.error('sync-hosts: AIS_SCHOOLS lists no host');
  process.exit(1);
}
const matches = hosts.map((host) => `https://${host}/*`);

const raw = fs.readFileSync(manifestPath, 'utf8');
const manifest = JSON.parse(raw);
for (const script of manifest.content_scripts || []) script.matches = [...matches];
for (const entry of manifest.web_accessible_resources || []) entry.matches = [...matches];

const next = JSON.stringify(manifest, null, 2) + '\n';
const check = process.argv.includes('--check');
if (next === raw) {
  console.log(`Manifest lists the ${hosts.length} school sites.`);
} else if (check) {
  console.error('Manifest does not match src/core/text.js. Run: npm run build:hosts');
  process.exit(1);
} else {
  fs.writeFileSync(manifestPath, next);
  console.log(`Wrote ${hosts.length} school sites into manifest.json.`);
}
