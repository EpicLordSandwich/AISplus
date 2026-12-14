// Shared setup for the Node tests: reads repository files and runs the extension's core scripts
// in a sandbox, the way the browser loads them, so each test file does not repeat it.
import fs from 'node:fs';
import vm from 'node:vm';

export const ROOT = new URL('../..', import.meta.url).pathname;
export const read = (file) => fs.readFileSync(`${ROOT}/${file}`, 'utf8');
export const CORE = ['src/core/ap.js', 'src/core/themes.js', 'src/core/components.js', 'src/core/settings.js'];

/** Returns the AP object built by the given scripts; `globals` adds e.g. `location` or `chrome`. */
export function loadCore(files = CORE, globals = {}) {
  const ctx = Object.assign({ console, URL }, globals);
  ctx.self = ctx;
  vm.createContext(ctx);
  for (const file of files) vm.runInContext(read(file), ctx, { filename: file });
  return ctx.AP;
}
