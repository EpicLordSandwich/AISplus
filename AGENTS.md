# AGENTS.md — betterAIS

Browser extension (Chrome/Firefox, MV3) for `is.stuba.sk`. Themes, light/dark mode, interchangeable components, CSS snippets, command palette (Ctrl+K), custom keybinds, table-tools, custom links, home-page mail/schedule/To-Do panels, Demo profile.

## Stack
- Vanilla JS, CSS, HTML (no framework/bundler)
- Runtime files at repo root
- Tests: `npm test` (runs `node --test tools/tests/*.mjs` + contrast check)

## Commands
- `npm test` (in repo root): all tests + contrast check — must be green before commit
- `node --check *.js` syntax check
- `node tools/contrast-check.mjs` WCAG 4.5:1
- `npm run package` / `npm run package:firefox`: cross-platform zip via `tools/package.mjs` (Windows/powershell script removed; it was stale)

## Conventions
- CSS via theme variables `--bg`, `--text`, `--accent`, ... (computed in `themes.js` → `compute()`).
- Theme = `P(bg0,bg,bg2,bg3,border,text,muted,link,accent,info,warn,crit)` for dark/light.
- Colors `#rrggbb`, contrast >= 4.5:1 (verify via contrast-check).
- Relative links to own site (never absolute self-links).
- Secrets never in code.
- Storage keys must not change (`bu`, `bu-avatar-shot`, `bu:cache`, `bu:off`). New properties (`parts`, `keybinds`, `dev`) live inside `bu`.
- `dev` (Demo režim) is local-only: never in `SYNC_KEYS`, never in export (`BU.exportState()` strips it).

## Pastel theme
- Single theme id `pastel` replaces the old pastel group. `S.pastel` (#rrggbb, stored inside `bu`, synced via SYNC_KEYS) seeds `pastelPalette()` in `themes.js`; it blends the color into light/dark palettes and uses `contrastRatio()` to keep text ≥ 4.5:1 and accent ≥ 3:1. The color picker lives in `options.js` under the Pastelové group.

## Components (`parts.css`, spec `CUSTOM-ELEMENTY.md`)
- Six slots (top, card, btn, field, table, menu) × five variants; `DEFAULTS.parts` uses the first variant of each (`PART_VARIANTS` in `themes.js`).
- `compute()` returns `parts: null` for themes with own `css` and for `nostalgia`; otherwise the validated object. `--logo-filter` is `invert(1) brightness(1.15)` when `--on-accent` is white.
- `applyVars()` sets/removes `data-bu-top|card|btn|field|table|menu` on `<html>` (only on change); `setOff()` removes them on kill-switch.
- `parts.css` uses only theme variables, no own hex colors, no `url()`, every selector starts with `html[data-bu-…]` and contains `:not([data-bu-off])`; glass variants have `@supports not` and `prefers-reduced-transparency` fallbacks.
- Settings card „Komponenty" lives under Vzhľad; selects are disabled for fixed-style themes. Preview is intentionally live on the settings page itself.

## Keybinds
- `S.keybinds` = `[{ id, combo, action }]`, max 30, synced. Format `Mod+Shift+K` where `Mod` = Ctrl/⌘ and letters come from `e.code` (short form `KeyK` → `K`); function keys (`F1`–`F12`) need no modifier.
- `BU.ACTIONS` is the registry (general / navigácia / vývojár); `goLink:<id>` actions come from `S.links`.
- `BU.normalize()` drops unknown actions, invalid and reserved combos and duplicates; use `BU.findKeybindConflict()` in the UI before saving.
- One capture `keydown` in `content.js` replaces the old Ctrl+K / Ctrl+Shift+U,Y,M / Alt+Shift+D,I handlers. Manifest `commands` remain a fallback; `cmdOnce()` debounces both paths (Firefox double dump).
- `dump` and `pick` require Demo režim (`devGate()` in content.js), otherwise a toast appears.

## Demo profil (`demo.js`)
- Fictional data only: Eva Vzorová (id 999001), generated theme-independent SVG avatar, 7 mails, generated schedule HTML compatible with `BU.schedule.parseSchedule`, 5 To-Do items.
- `content.js` replaces name/avatar/mail/schedule/To-Do on the home page, skips real fetches and real cache keys (`bu:mail`, `bu:schedule`, `bu:todo`, `bu:schedUrl`, `bu-avatar-shot`); To-Do uses `bu:demo:todo`.
- Switching `S.dev.demo` reloads the page; `<html data-bu-demo="1">` is set, no visible label inside AIS. Banner is only in settings and popup.
- `demo.js` is loaded before `content.js` in both manifests, in `package.mjs` and in `options.html`.

## Design principles
- Consistency across settings: everything driven by theme CSS variables.
- Content is product: tables, forms, schedule. Design serves data readability.
- One accent, only for links, focus ring, primary button, active item.
- System font stack, sentence case, no uppercase except small labels.
- One radius from theme (`--radius`), `--radius-sm` for inputs, pill only for badges.
- Motion: `transition: background-color .12s, border-color .12s`; respect `prefers-reduced-motion`.
- Accessibility: visible focus states, WCAG 4.5:1.

## Style themes (group `fun`, UI label `Špeciálne`)
- Live in `fun-themes.js` (loaded right after `themes.js` everywhere, including background). Palette via `P(...)` plus optional `css` and a fixed `mode` (light/dark) that `compute()` forces; the mode switch is hidden in popup/settings and blocked by shortcut.
- Current ids: `nostalgia`, `retroxp`, `retro95`, `crtamber`, `gameboy`, `c64`, `synthwave`, `crt`, `newspaper`, `dos`, `ubuntu`, `macosx`, `liquidglass`, `wii`, `amiga`, `beos`, `frutiger`, `xmb`, `bios`, `eink`, `comic`, `pocket` (plus `none`, no CSS layer). `lisa`, `aero`, `ps2` and `next` were removed; `LEGACY_THEMES` migrates the old ids to `classic` / `frutiger` in `normalize()`.
- `css` is injected only for the active theme (`#bu-theme-css`), every selector is scoped to `html[data-bu-theme="<id>"][data-bu-mode]:not([data-bu-off])` (kill-switch safe).
- A theme with a fixed `mode` must never show the mode switch — hide it in `#bu-ctl`, popup and settings, and block the Ctrl+Shift+M shortcut.
- May deviate from the one-accent/one-radius rules, but: palette must pass contrast-check, no `url()`, no external assets, no Microsoft or other trademarked images.
- Page background is one fixed layer `html::before` (`position:fixed; inset:0; z-index:-1; pointer-events:none`), `body { background: transparent !important }`. Never use `background-attachment: fixed|scroll`. Blur max 10 px on Frosted Glass, only on header and popups; `backdrop-filter` and `background-attachment` are checked by `fun-themes.test.mjs`.
- Cloud City uses dark text `#05233d` with a white glow on the blue header/head gradients (≥4.5:1 on `#7fd0ff` and `#2b97e6`); logo stays black, floating button icons use `#05233d`.
- `none` is a skinless theme: `data-bu-off="1"` + `data-bu-skin="none"` disable every restyle rule, but `offNow()` stays false so mail/schedule/To-Do and keybinds keep working. Cache is `{ theme: 'none', vars: {}, mode: 'light' }`, mirrored by `markNone()`.

## Work style
- One problem = one commit. Messages in Slovak, English prefix: `fix:`, `refactor:`, `docs:`, `test:`, `chore:`, `feat:`.
- Commit messages must be professional and concise: no slang, no emojis, no filler. Subject ≤ 72 chars; body only when necessary.
- Test first, then fix. `npm test` must be green before commit.
- Stage only your files, never `git add -A`.
- `git pull --ff-only` before work/push.
- No new runtime dependencies, no new UIS selectors without maintainer dump.

## Files
```
themes.js, fun-themes.js, content.js, base.css, parts.css, demo.js, schedule.js,
text-utils.js, background.js, options.html/js/css, popup.html/js,
manifest.json, manifest.firefox.json, ais-logo.png, icon16/32/48/128.png,
PROMPT-vlastna-tema-pre-pouzivatela.md, README.md
tools/  tests, contrast-check.mjs, package.mjs, serve-fixture.mjs, smoke-fixture.html, fixtures/
```
