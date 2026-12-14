---
name: aisplus-ui-review
description: Audit AIS+ options and extension UI for visual-template symptoms, accessibility, interaction quality, responsive behavior, content integrity, and browser-extension regressions. Use before declaring a UI change complete.
---

# AIS+ UI review

Review the source and, when possible, the rendered page. Report findings with file and line references, severity (P0 blocking, P1 high, P2 medium, P3 polish), the user impact, and a concrete fix. Do not approve a screen only because its CSS parses or its tests pass.

## Visual quality and anti-template review

- Does the page's visual language belong to AIS+ and the university/student use case, or could the same screen be reused unchanged for any SaaS admin template?
- Is each card/container necessary? Flag repeated icon-title-description tiles, nested cards, identical shadows/radii on every region, decorative blur/glass, gradients, glow, excessive pills, and decorative eyebrow labels.
- Are icons a consistent real SVG/icon set with accessible names, or are Unicode glyphs being used as substitutes?
- Does colour communicate action or state, rather than decorate inactive content?
- Is the type hierarchy compact and consistent with a practical settings interface?
- Is there real content only? Flag fake counts, invented AIS entries, fake previews, and misleading success states.

## Accessibility and interaction

- Use semantic elements: links navigate, buttons act, labels name controls, and headings follow a logical hierarchy.
- Every icon-only action has an accessible name. Decorative icons are hidden from assistive technology.
- Keyboard navigation works; focus is visible and not covered by sticky elements or overlays.
- Inputs have associated labels, meaningful names and correct types. Labels and checkbox/radio controls share a usable hit area. Pasting remains available.
- Dynamic save, validation, and notification messages are announced with an appropriate live region.
- Destructive actions have confirmation or a safe undo path.
- Errors are located next to the affected control and explain a next step.

## Responsive and motion review

- Check at approximately 1440 px, 1024 px, and 390 px widths.
- No unintended horizontal scrolling, clipped controls, unreadable navigation, or overlapping sticky regions.
- Interactive targets are comfortably tappable. Long Slovak labels and imported user text must wrap or truncate safely.
- Respect `prefers-reduced-motion`. Motion should explain a state change, not decorate the page. Avoid `transition: all`.

## Theme and product integrity

- Reuse the theme variables. Check light, dark, and a non-default theme when relevant.
- Check semantic contrast: aim for at least 4.5:1 for normal text and 3:1 for large text and meaningful controls.
- Preserve IDs, storage keys, extension permissions, routes, shortcuts, and user settings.
- Check loading, empty, stale-cache, error, disabled, selected, and saved states where applicable.
- Run `npm test`. If browser validation is unavailable, state that explicitly instead of claiming visual verification.

## Output

Group findings by file. Keep each finding short and actionable. Separate confirmed source defects from things that still require browser or real-AIS verification. End with the checks run and any coverage gap.
