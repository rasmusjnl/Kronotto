# 04 — Give shared and screen-specific styles clear owners

Status: ready-for-agent

Blocked by: 03 — Give screens and mixed modules clear owners

[Refactoring spec](../spec.md)

## What to build

Split the stylesheet against the extracted markup while preserving the baseline mobile appearance and interaction.

## Acceptance criteria

- [ ] Move base, shared control and common workout layout rules into their named shared stylesheets. Colocate shell, component and view styles with their owners. Move duration-specific wheel overrides with their parent.
- [ ] Keep class names, effective import/selector precedence, animation targets, reduced-motion handling, focus and dialog backdrop behavior. Remove the old stylesheet and its import after all rules have owners.
- [ ] Compare against ticket 01 captures at the same viewport and state. Exercise wheel scrolling, keyboard focus, confirmation, rest phase and reduced motion. Record results and run npm run check and npm run test:ui.
