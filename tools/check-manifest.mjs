#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fail = (message) => { console.error(`FAIL ${message}`); process.exitCode = 1; };
const ok = (message) => console.log(`OK   ${message}`);
let manifest;
try { manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8')); }
catch (error) { console.error(`Cannot read manifest.json: ${error.message}`); process.exit(1); }

if (manifest.manifest_version !== 3) fail('manifest_version must be 3'); else ok('Manifest V3');
if (!/^\d+\.\d+\.\d+$/.test(manifest.version || '')) fail('version must be a numeric x.y.z value');
else ok(`Version ${manifest.version}`);
if (manifest.host_permissions?.length) fail('unexpected broad host_permissions; document and justify before release');
else ok('No broad host_permissions');
const optionalHosts = manifest.optional_host_permissions || [];
if (optionalHosts.some((host) => host !== 'https://api.github.com/*')) fail('optional host permissions must remain limited to api.github.com');
else ok(optionalHosts.length ? 'Only the opt-in GitHub API origin is optional' : 'No optional host permissions');
// The sites AIS+ may run on, read from the one list that defines them.
const schools = fs.readFileSync(path.join(root, 'src/core/text.js'), 'utf8').match(/const AIS_SCHOOLS = \[([\s\S]*?)\n {2}\];/);
const AIS_MATCHES = [...(schools ? schools[1].matchAll(/host:\s*'([^']+)'/g) : [])].map((m) => `https://${m[1]}/*`);
if (!AIS_MATCHES.length) fail('could not read the school list from src/core/text.js');
if (!Array.isArray(manifest.content_scripts) || !manifest.content_scripts.length) fail('content_scripts are missing');
const referenced = new Set();
const add = (value) => { if (typeof value === 'string') referenced.add(value); };
for (const script of manifest.content_scripts || []) {
  for (const file of script.js || []) add(file);
  for (const file of script.css || []) add(file);
  if (!(script.matches || []).every((match) => AIS_MATCHES.includes(match))) fail('content script match scope should remain restricted to the school sites in src/core/text.js');
}
for (const file of manifest.background?.service_worker ? [manifest.background.service_worker] : []) add(file);
add(manifest.action?.default_popup);
add(manifest.options_ui?.page);
for (const collection of [manifest.icons, manifest.action?.default_icon]) {
  for (const value of Object.values(collection || {})) add(value);
}
for (const group of manifest.web_accessible_resources || []) for (const file of group.resources || []) add(file);
for (const file of referenced) {
  if (!fs.existsSync(path.join(root, file))) fail(`manifest resource is missing: ${file}`);
}
if (!process.exitCode) ok(`${referenced.size} referenced extension resources exist`);
