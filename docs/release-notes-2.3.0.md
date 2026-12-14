# AIS+ 2.3.0

## Dashboard layout editor

- Replaced the separate panel order list and “large panel” selector with a single visual tile editor.
- Each tile contains the panel selector; changing one position swaps the selected panels.
- The third tile is the primary tile in wide and side layouts. Wide mode makes it full-width; side mode places it in the right column.
- The packaged CSS now uses the same fixed-slot rules as the editor. Obsolete `data-ap-featured` overrides were removed.
- Disabled panels keep their stored position, so the preview does not silently rearrange the layout.

## Notification Center

- Opens as a right-side drawer with Escape-to-close, focus trapping, return focus and backdrop close.
- Default shortcut: `Alt+Shift+N` (editable under Keyboard shortcuts).
- The bell is integrated into the AIS+ header controls; a floating fallback is only used if the header toolbar is unavailable.
- The optional dashboard tile is disabled by default.

## Wallpapers

- Background uploads are stored as the original data URL; the extension no longer resizes or re-encodes wallpaper images.
- Supported formats: JPEG, PNG, WebP, GIF and AVIF. Upload limit: 20 MB.
- The old default 55% tint is migrated to a lighter 22% overlay so the wallpaper is visible. Explicit non-default tint values are preserved.
- An image that was already compressed in an older version cannot be restored; upload the original file again to recover its quality.

## Today panel and AIS notices

- Focus Mode is a compact strip rather than a large standalone card.
- `.zasadky-container` controls spacing of a group of AIS notices; `.zasadky-warning`, `.zasadky-crit` and `.zasadky-info` style the individual notice. Both table and standalone notice markup are supported.

## Themes and counters

- Amber Terminal is now a warm matte console and no longer duplicates the green CRT scanlines/glow.
- Added a custom colour picker for unread counters in the breadcrumb links. A chosen counter colour is applied consistently over theme badge tokens.

## Validation

- `npm test`: 29/29 unit tests passed.
- JavaScript syntax check passed.
- PostCSS parsing passed for `build/ais-plus.css` and `options/options.css`.
- Browser layout screenshots were not run in this container because Chromium is blocked from navigating to the local test server by the environment policy.
