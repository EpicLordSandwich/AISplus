# AIS+ contribution guidance

## UI work

Before changing the options page, popup, or an injected AIS panel, read the relevant project skills:

- `.agents/skills/aisplus-frontend-design/SKILL.md` for visual direction and implementation craft.
- `.agents/skills/aisplus-product-ux/SKILL.md` for task flow, information architecture, and preserving user workflows.
- `.agents/skills/aisplus-ui-review/SKILL.md` for the final usability, accessibility, and responsive audit.

This repository is a browser extension built with plain HTML, CSS, and JavaScript. Do not introduce React, Tailwind, a component framework, remote fonts, icon CDNs, or new runtime dependencies for a visual redesign unless the user explicitly approves the architectural change.

Preserve existing behavior, DOM IDs, storage keys, browser permissions, and user data. Do not fabricate AIS data, preview content, metrics, or status. When a real source is unavailable, show an honest empty, loading, stale-cache, or error state.

A UI change is not complete until `npm test` passes and the changed screens have been checked at desktop and narrow mobile widths. Report any browser-validation limitation honestly.
