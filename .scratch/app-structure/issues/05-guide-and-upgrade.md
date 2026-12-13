# 05 — Publish the development guide and verify an existing installation

Status: ready-for-agent

Blocked by: 04 — Give shared and screen-specific styles clear owners

[Refactoring spec](../spec.md)

## What to build

Make the final layout discoverable to authors and reviewers, and demonstrate that a user can update in place.

## Acceptance criteria

- [ ] Replace CODING_STANDARDS.md with docs/development-guide.md. Point AGENTS.md to it for both implementation and review. Cover ownership, naming, colocated tests/styles, shared CSS, verification commands and concrete placement examples.
- [ ] Review every old rule against the spec. Preserve timing, model, cleanup and testing guarantees, replace obsolete file mandates, and correct the mute example. Explain where future persistence work belongs.
- [ ] Search active code, build configuration and contributor docs for obsolete references. Check the final tree against the spec. Run npm run check and npm run test:ui.
- [ ] Use ticket 01’s baseline scenario on the same origin and browser profile. Confirm the refactored build serves the app, restores the workout, reads existing history/settings and still relaunches offline. Record the outcome and any baseline differences.
