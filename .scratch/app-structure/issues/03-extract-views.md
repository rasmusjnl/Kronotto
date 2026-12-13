# 03 — Give screens and mixed modules clear owners

Status: ready-for-agent

Blocked by: 02 — Move modules without changing the user flows

[Refactoring spec](../spec.md)

## What to build

Extract the picker and setup, then countdown, active workout, result and history, in buildable groups. Preserve the single session and current markup and styling hooks.

## Acceptance criteria

- [ ] Implement the spec’s view and component map, including setup reset focus and ExitConfirmation. Keep navigation, header and session orchestration in App.
- [ ] Keep History.tsx mounted across list and detail, with one loader, revision refresh and missing-result handling. Share ResultDate. Verify deletion, Back, repeat and refresh.
- [ ] Separate the three device hooks while retaining resource lifetimes and user-gesture audio unlock. Split defaults, picker copy, mode labels, round wording and time formatting by owner. Keep database access in storage.
- [ ] Run npm run check after each group. Run workout, recovery, and motion Playwright specs. Verify reset focus, countdown navigation, paused/confirming recovery, round feedback and cross-tab behavior.
