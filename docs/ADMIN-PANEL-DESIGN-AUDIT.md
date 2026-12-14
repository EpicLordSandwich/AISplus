# AIS+ admin panel — visual audit before the next redesign

## Summary

The current panel is usable and has a clearer information architecture than the previous version, but it still contains several familiar dashboard-template cues. The problem is not simply its colour palette: repeated card composition, decorative labels, and ornamental icons make the page feel more generated than product-specific.

## Concrete source findings

| Location | Finding | Why it feels generic | Direction |
|---|---|---|---|
| `options/options.html:49-60` | Overview uses an eyebrow label followed by six matching icon/title/description/arrow tiles. | This is a recognisable SaaS shortcut grid, not a visual language specific to AIS+. The icons are Unicode characters. | Replace with a simpler, task-oriented section index. Use actual SVG icons only where they add recognition; text labels alone are acceptable. |
| `options/options.html:72` and other `.panel-heading` blocks | Repeated all-caps section kicker above the main heading. | The label is repeated on nearly every screen and adds little navigation information. | Remove the eyebrow unless it conveys a breadcrumb or genuine context that is otherwise missing. Let the main title do the work. |
| `options/options.css:352-360` | Large card radius and shadow are applied to nearly every settings group. | Too many equal containers flatten hierarchy and make every group feel equally important. | Use section spacing, dividers, and aligned setting rows for ordinary controls. Reserve a bordered surface for meaningful groups or complex tasks. |
| `options/options.css:378-400` | Quick links use repeated rounded cards, icon tiles, subtle shadows, hover lift, and arrow glyphs. | Multiple decorative treatments are layered onto a routine navigation action. | Reduce to quiet links or compact rows with a single consistent hover/focus treatment. Remove the lift and decorative arrow unless needed for directionality. |
| `options/options.css:309-320` | Sidebar is itself a rounded shadowed card. | Creates another card-like layer around navigation and competes with the content surface. | Consider a flatter sidebar surface separated by spacing or a single border; retain sticky behavior if it helps long settings pages. |
| `options/options.css:331-344` | Uppercase, widely tracked group labels and a narrow inset stripe for active links. | Makes the navigation look like a template rather than an extension control panel. | Use sentence-case group labels and a whole-row selected background/border instead of a decorative side stripe. |
| `options/options.css:273-279` | Sticky header uses backdrop blur. | The blur adds a fashionable glass effect but does not help the settings task. | Prefer an opaque themed surface unless a real layering problem requires translucency. |
| `options/options.css:414-415` | Focus Mode uses a Unicode symbol inside a decorative rounded tile. | Icon tile is not grounded in a coherent icon system. | Reuse a real SVG icon or remove the symbol; prioritise the actual focus controls and state. |

## Important nuance

The warm neutral background and blue accent are not inherently wrong and should not be replaced just to look different. User-selected themes and existing theme variables are product behavior. The issue is the combination of theme defaults with repeated card scaffolding, eyebrows, blur, icon tiles, and decorative hover effects.

## Recommended next implementation pass

1. Keep the two-column settings shell and existing task-based navigation.
2. Remove repeated eyebrow labels and decorative overview chrome.
3. Flatten common setting groups into consistent rows; retain cards only around real functional boundaries (for example import/export, custom theme, image crop, or complex component controls).
4. Replace Unicode pseudo-icons with a small consistent inline-SVG set, or use no icon where text is clearer.
5. Remove decorative blur, shadows, and lift effects where they do not communicate hierarchy or state.
6. Keep theme tokens, save status, search, undo/redo, section reset, keyboard support, and all existing setting IDs/storage behavior.
7. Visually test the rendered options page at desktop and mobile sizes, then run `npm test`.


## Implemented in AIS+ 2.2.1

The visual refinement is now applied in `options/options.html` and `options/options.css`:

- Replaced the six repeated icon tiles on the overview with a text-first two-column section index.
- Removed repeated eyebrow/kicker labels from settings headings.
- Flattened ordinary top-level settings cards into aligned sections separated by rules; kept the destructive reset area visibly distinct.
- Removed the settings rail's enclosing floating-card treatment and the sticky header blur.
- Reworked navigation labels and active state to use sentence case and a full outlined row.
- Removed the Unicode Focus Mode tile and decorative action arrow.
- Reduced radius, shadow, and hover decoration while preserving theme tokens, focus outlines, and responsive behavior.

This pass changes the actual extension UI; it is not only a skill or documentation pack.
