# 05 — Publish the development guide and verify an existing installation

Status: resolved
Category: Maintenance

Blocked by: 04 — Give shared and screen-specific styles clear owners

Branch: `codex/development-guide` (initial base `codex/style-ownership`)

[Refactoring spec](../spec.md)

## What to build

Make the final layout discoverable to authors and reviewers, and demonstrate that a user can update in place.

## Acceptance criteria

- [x] Replace CODING_STANDARDS.md with docs/development-guide.md. Point AGENTS.md to it for both implementation and review. Cover ownership, naming, colocated tests/styles, shared CSS, verification commands and concrete placement examples.
- [x] Review every old rule against the spec. Preserve timing, model, cleanup and testing guarantees, replace obsolete file mandates, and correct the mute example. Explain where future persistence work belongs.
- [x] Search active code, build configuration and contributor docs for obsolete references. Check the final tree against the spec. Run npm run check and npm run test:ui.
- [x] Use ticket 01’s baseline scenario on the same origin and browser profile. Confirm the refactored build serves the app, restores the workout, reads existing history/settings and still relaunches offline. Record the outcome and any baseline differences.

## Answer

Published the [development guide](../../../docs/development-guide.md) and updated AGENTS.md to direct implementers and reviewers to it. Checked the target layout and searched active code, build configuration and contributor docs for obsolete references.

`npm run check` passed 26 tests. The full production Mobile WebKit suite passed 49 tests. The [same-origin upgrade](../upgrade/README.md) verified the new module and worker in the original browser context. The paused workout recovered at 00:02. History, last-used settings and mute persisted, and the new build relaunched offline and saved a workout. Repeated verification after the standards review moved shared header styles into `src/styles/controls.css` in `06b2061`.
