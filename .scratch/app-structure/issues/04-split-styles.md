# 04 — Give shared and screen-specific styles clear owners

Status: resolved
Category: Maintenance

Blocked by: 03 — Give screens and mixed modules clear owners

Branch: `codex/style-ownership` (initial base `codex/screen-extraction`)

[Refactoring spec](../spec.md)

## What to build

Split the stylesheet against the extracted markup while preserving the baseline mobile appearance and interaction.

## Acceptance criteria

- [x] Move base, shared control and common workout layout rules into their named shared stylesheets. Colocate shell, component and view styles with their owners. Move duration-specific wheel overrides with their parent.
- [x] Keep class names, effective import/selector precedence, animation targets, reduced-motion handling, focus and dialog backdrop behavior. Remove the old stylesheet and its import after all rules have owners.
- [x] Compare against ticket 01 captures at the same viewport and state. Exercise wheel scrolling, keyboard focus, confirmation, rest phase and reduced motion. Record results and run npm run check and npm run test:ui.

## Answer

Colocated stylesheet rules in `7dcdffa`. Shared base, control and workout layout rules moved to `src/styles/`. Compared all 122 selector and declaration pairs against the original stylesheet.

All six [baseline captures](../baseline/README.md#mobile-captures) matched byte-for-byte in WebKit 27.2 at 393 × 659. `npm run check` passed 26 tests, and `npm run test:ui` passed all 49 Mobile WebKit tests, including wheel scrolling, confirmation, Tabata rest, reduced motion and focus restoration. A direct keyboard check confirmed that ArrowUp changed the interval length, retained focus and showed the lime outline.
