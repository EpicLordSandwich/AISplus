---
name: aisplus-frontend-design
description: Design or substantially refine the AIS+ settings panel and injected extension UI with a deliberate, product-specific visual direction. Use when changing layout, typography, colour, components, visual hierarchy, or overall interface quality.
---

# AIS+ frontend design

Treat this as a student-facing product interface, not a marketing site. The primary mode is **Operate**: students arrive to change a setting, understand its effect, and return to AIS. Design should make those tasks feel calm, direct, and reliable.

## Product context and hard constraints

- AIS+ is a browser extension for the Slovak university AIS environment. Use the project's Slovak terminology and real feature names.
- The options page is implemented in vanilla HTML, CSS, and JavaScript. Keep that architecture.
- Existing theme variables are part of the product contract. Reuse semantic tokens such as `--bg`, `--bg-2`, `--text`, `--muted`, `--border`, `--accent`, `--warn`, and `--crit`; do not bypass the user's selected theme with hard-coded colours.
- Preserve DOM IDs, selectors used by JavaScript, storage keys, keyboard shortcuts, permissions, and existing behavior unless a task explicitly requires a change.
- Never invent preview data, schedule entries, messages, tasks, counts, or success states. Use real application data or an honest empty/loading/stale/error state.
- Do not add a framework, dependency, CDN icon pack, remote font, or network request just to improve appearance.

## Visual direction

Build a **quiet, precise academic utility**: familiar controls, a restrained AIS-aware accent, clear information hierarchy, and enough density for a settings tool. The interface should feel intentionally designed for students, not like a generic SaaS dashboard template.

Prefer:

- A clear page title followed by one short, useful description. Use sentence case.
- Strong alignment between setting name, helper text, and its control. Controls should line up consistently.
- Setting rows and simple section groupings for ordinary preferences. Reserve a bordered container for a real boundary, not every paragraph or row.
- A small, consistent spacing scale based on 4/8 px increments.
- One practical sans-serif family already available to the system; use a restrained type scale and real hierarchy rather than exaggerated display typography.
- The user's current theme tokens for neutral surfaces and one accent for selected, focused, or primary states.
- Full-row hover/focus treatment where it helps discoverability. Selected states must be clear without depending on colour alone.
- Inline descriptions, examples, validation, and recovery actions close to the control they explain.

Avoid unless the brief genuinely calls for it:

- Repeated uppercase eyebrow/kicker labels above every heading.
- A dashboard made from identical rounded icon + title + description cards.
- A card for every setting, nested cards, or the same shadow and radius at every level.
- Decorative gradients, glass/blur surfaces, glow, gratuitous shadows, or hover lift on every tile.
- Pill badges for ordinary metadata, large decorative icon tiles, and arrows appended to every link.
- Unicode characters or emoji used as substitute icons. Prefer existing assets or a small consistent set of inline SVG icons; otherwise use text labels without icons.
- Monospace type as decoration, exaggerated negative letter spacing, gratuitous all-caps, or marketing copy in an admin tool.
- Invented numbers, fake dashboard metrics, sample student data presented as real, or placeholder copy that looks live.

## Design process

1. Inspect the current HTML, CSS, JavaScript, theme tokens, and actual rendered page before editing.
2. Identify the user's task and the information needed to complete it. Keep product behaviour and real content authoritative.
3. Choose only the visual changes needed to make hierarchy, grouping, and interaction clearer. Do not add decoration to make the page appear more designed.
4. Implement with semantic HTML and the existing CSS system. Keep styles local and avoid selector collisions.
5. Review the rendered result at desktop and mobile widths. Check light/dark and at least one non-default theme when theme-sensitive styles change.
6. Run `npm test`; inspect keyboard focus, disabled/loading/error/empty states, overflow, and real content lengths.
7. Remove one unnecessary decorative element before calling the pass complete.

## Completion standard

The page should be recognisably AIS+, easy to scan, usable by keyboard, responsive, and honest about state. A visually striking result that makes settings harder to find or controls less familiar is a failure.
