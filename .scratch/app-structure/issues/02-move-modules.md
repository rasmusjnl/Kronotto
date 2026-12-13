# 02 — Move modules without changing the user flows

Status: resolved
Category: Maintenance

Blocked by: 01 — Establish the behavioral and visual baseline

Branch: `codex/module-layout` (initial base `main`)

[Refactoring spec](../spec.md)

## What to build

Group existing modules and update their consumers as one buildable change. Keep the current screen markup and CSS together for comparison.

## Acceptance criteria

- [x] Follow the target layout for existing views, controls, hooks, storage, workout rules and offline code. Move each unit test with its owner. Keep mixed modules intact until ticket 03.
- [x] Preserve the application entry point, store operations, stored keys and records. Update the offline build input and verify the built worker still registers under /Kronotto/.
- [x] Run npm run check and confirm the same four unit-test files run. Run npx playwright test tests/offline.spec.ts tests/recovery.spec.ts against the production build. Check offline relaunch, recovery and one-time result saving.

## Answer

Moved the existing modules, tests and worker input in `7ca4fcf`. The built JavaScript, CSS and worker release matched ticket 01. Mobile WebKit confirmed the active worker at `/Kronotto/service-worker.js` with scope `/Kronotto/`.

`npm run check` passed 26 tests across the same four suites. The production-build offline and recovery Playwright specs passed all 20 tests, including offline relaunch, workout recovery and one-time result saving.
