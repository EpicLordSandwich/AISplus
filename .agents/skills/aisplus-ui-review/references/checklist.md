# AIS+ final review checklist

## Information and hierarchy
- [ ] The user can identify the current section from its title and selected navigation item.
- [ ] Each setting has one clear label, one concise explanation, and one obvious control.
- [ ] Related items are close; unrelated sections are visually separated.
- [ ] The page does not repeat the same card pattern simply to fill space.
- [ ] No decorative heading kicker or label appears without a navigational or semantic purpose.

## State and recovery
- [ ] Save state is visible and accurate.
- [ ] Errors say what happened and how to recover.
- [ ] Empty and unavailable data are clearly distinguished from zero values.
- [ ] Destructive actions are confirmed or reversible.
- [ ] Undo/redo does not revert unrelated settings or lose data.

## Browser and accessibility
- [ ] Semantic links, buttons, headings, and labels are used.
- [ ] Keyboard-only navigation and focus visibility work.
- [ ] Live status is announced when relevant.
- [ ] Light/dark/non-default themes have sufficient contrast.
- [ ] Reduced-motion preference is honoured.
- [ ] Layout has been checked at desktop and narrow mobile widths.
- [ ] Long labels, translations, and user-provided strings do not break layout.

## Regression
- [ ] Existing DOM IDs and storage keys are preserved.
- [ ] Extension permissions and content-script behavior are unchanged unless requested.
- [ ] No fake AIS data or fictional success states are introduced.
- [ ] `npm test` passes.
