# 02 — Move modules without changing the user flows

Status: ready-for-agent

Blocked by: 01 — Establish the behavioral and visual baseline

[Refactoring spec](../spec.md)

## What to build

Group existing modules and update their consumers as one buildable change. Keep the current screen markup and CSS together for comparison.

## Acceptance criteria

- [ ] Follow the target layout for existing views, controls, hooks, storage, workout rules and offline code. Move each unit test with its owner. Keep mixed modules intact until ticket 03.
- [ ] Preserve the application entry point, store operations, stored keys and records. Update the offline build input and verify the built worker still registers under /Kronotto/.
- [ ] Run npm run check and confirm the same four unit-test files run. Run npx playwright test tests/offline.spec.ts tests/recovery.spec.ts against the production build. Check offline relaunch, recovery and one-time result saving.
