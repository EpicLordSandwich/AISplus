---
name: aisplus-product-ux
description: Review or improve AIS+ settings usability, navigation, task flow, naming, information architecture, and system feedback while preserving extension behavior and user data.
---

# AIS+ product UX

Use the Operate mindset: the user is here to finish a task, not explore a showcase. Familiar conventions and clear state matter more than novelty.

## Users and common tasks

Assume the primary user is a student who may only open settings occasionally. Common tasks include choosing a theme, scheduling automatic light/dark mode, arranging home widgets, configuring tasks and Focus Mode, changing schedule preferences, editing mail templates, changing navigation links, and importing/exporting settings.

A user should be able to answer quickly:

- Where am I?
- What can I change here?
- What will this setting affect?
- Has the change been saved?
- How do I undo or recover from a mistake?

## Rules

- Group settings by the user's goal, not by the internal JavaScript module that implements them.
- Each navigation link must open the specific section it names. Never route several unrelated labels to one generic section.
- Use plain Slovak labels. Keep names stable across navigation, section headings, buttons, confirmation messages, and toasts.
- Put explanatory text beside the relevant control. Do not repeat the same explanation in the page intro, card title, tooltip, and helper text.
- Keep common options visible; progressively disclose advanced or destructive controls without hiding the feature itself.
- Keep search useful for both exact labels and likely user wording. Preserve keyboard access and a visible focus state.
- Make selected, disabled, saving, saved, stale, and error states explicit. An error needs a recovery action, not merely a red colour.
- For destructive operations, confirm the scope and offer undo or backup where feasible.
- Keep real AIS content and local user data as the only source for live summaries. Cache is allowed only when marked as cached/stale. Missing source data must not be filled with fabricated content.
- Do not remove a working feature to simplify the screen. Simplify the path to the feature instead.

## Task-based checks

Test these flows after relevant changes:

1. Find the automatic theme schedule and change both times.
2. Find a home widget and change its visibility or placement.
3. Add, edit, complete, and undo a local task.
4. Enter and leave Focus Mode without losing the selected task or timer state.
5. Find the schedule and mail settings without using search.
6. Search for a setting with and without diacritics.
7. Import/export a settings file and recover safely from an invalid file.
8. Reset one category and verify unrelated settings remain unchanged.

Record any task that requires guessing, backtracking, or scrolling through unrelated settings. Fix the navigation or wording that caused it.
