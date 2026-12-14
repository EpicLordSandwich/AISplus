# AIS+ design skill pack

This project includes three local Agent Skills in `.agents/skills/`. They are original AIS+-specific working guides, informed by the public upstream projects below. They are **not full vendored copies** of those upstream repositories.

## Included local skills

| Local skill | Purpose |
|---|---|
| `aisplus-frontend-design` | A deliberate visual direction for a student-facing settings interface; vanilla HTML/CSS/JS constraints; anti-template design rules. |
| `aisplus-product-ux` | Task-based information architecture, navigation, discoverability, real data, feedback, and recovery. |
| `aisplus-ui-review` | Repeatable final audit for visual-template symptoms, accessibility, responsive layout, states, and regressions. |

`AGENTS.md` at the repository root tells compatible coding agents to load these before changing UI.

## Recommended upstream skills

1. **Impeccable — best overall fit for an existing admin panel.** It explicitly supports the Operate mode for dashboards and settings, plus `critique`, `audit`, `distill`, `polish`, `clarify`, `layout`, and `typeset`. Its own project describes a detector for recurring AI-generated interface patterns and a browser verification workflow.
   - Source: <https://github.com/pbakaus/impeccable>
   - Install from the project root (requires internet and Node.js):
     `npx impeccable install`
   - Then initialise in a compatible coding agent with `/impeccable init` (Codex uses `$impeccable init`).

2. **Anthropic `frontend-design` — best for deliberate visual direction.** It asks the agent to derive the design from the real product and audience, warns against default template treatments, and requires self-critique rather than adding arbitrary decoration.
   - Source: <https://github.com/anthropics/skills/tree/main/skills/frontend-design>
   - Agent Skills installer (requires internet):
     `npx skills add anthropics/skills --skill frontend-design`

3. **Vercel `web-design-guidelines` — best for the technical quality gate.** It covers semantic HTML, keyboard/focus, forms, motion, typography, responsive behavior, theming, locale handling, and interaction states.
   - Skill source: <https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines>
   - Rules source: <https://github.com/vercel-labs/web-interface-guidelines>
   - Agent Skills installer (requires internet):
     `npx skills add vercel-labs/agent-skills --skill web-design-guidelines`

## Why these three

AIS+ is not a marketing landing page. It is an existing browser-extension settings tool, so the useful combination is: a product-specific visual point of view, an Operate-mode design review that removes unnecessary complexity, and a standards/accessibility audit. React-only performance or Tailwind component skills were not selected because the current options page is vanilla HTML/CSS/JavaScript.

## Retrieval note

The upstream pages were inspected on 11 December 2026. Direct network downloads from the current file workspace were unavailable, so this package does not claim to contain complete upstream copies. The local skills above are project-specific adaptations. Use the install commands when working in a network-enabled coding-agent environment to obtain the original maintained skills.
