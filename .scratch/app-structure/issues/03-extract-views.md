# 03 — Give screens and mixed modules clear owners

Status: resolved
Category: Maintenance

Blocked by: 02 — Move modules without changing the user flows

Branch: `codex/screen-extraction` (initial base `codex/module-layout`)

[Refactoring spec](../spec.md)

## What to build

Extract the picker and setup, then countdown, active workout, result and history, in buildable groups. Preserve the single session and current markup and styling hooks.

## Acceptance criteria

- [x] Implement the spec’s view and component map, including setup reset focus and ExitConfirmation. Keep navigation, header and session orchestration in App.
- [x] Keep History.tsx mounted across list and detail, with one loader, revision refresh and missing-result handling. Share ResultDate. Verify deletion, Back, repeat and refresh.
- [x] Separate the three device hooks while retaining resource lifetimes and user-gesture audio unlock. Split defaults, picker copy, mode labels, round wording and time formatting by owner. Keep database access in storage.
- [x] Run npm run check after each group. Run workout, recovery, and motion Playwright specs. Verify reset focus, countdown navigation, paused/confirming recovery, round feedback and cross-tab behavior.

## Answer

Extracted the named views, History coordinator and shared components in `5cd7d59`. Split the device hooks and the defaults, display and time-formatting modules. App retained navigation, the shared session and the device lifetimes.

`npm run check` passed after each of four extraction groups, with 26 unit tests each time. All 43 workout, recovery and motion Mobile WebKit tests passed against the production build. A separate Mobile WebKit check confirmed that History detail survives reload and returns to the list when another tab deletes the selected result.
