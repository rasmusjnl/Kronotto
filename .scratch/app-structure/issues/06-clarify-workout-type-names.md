# 06 — Clarify workout type names

Status: resolved
Category: Maintenance

Blocked by: 05 — Publish the development guide and verify an existing installation

Branch: `codex/workout-types` (initial base `codex/development-guide`)

[Refactoring spec](../spec.md)

## What to build

Give callers consistent names for a workout mode and the state displayed during an active workout. Keep both types in `src/workout/workout.ts`, which owns the workout model.

## Acceptance criteria

- [x] Export `WorkoutMode` as `Settings["mode"]`. Use it in place of local `Mode` aliases and direct mode type lookups in the app shell, screens, workout defaults and display helpers, and store.
- [x] Rename the model's `ActiveWorkoutView` type to `ActiveWorkoutState`. Preserve its derivation from `WorkoutView`, and update the workout action guard and the screen to use the export directly. Keep the `ActiveWorkoutView` component and file names.
- [x] Keep runtime behavior, rendered output, and persisted record shapes intact. Limit the changes to the two types and their consumers.
- [x] Run `npm run check` and confirm that the old aliases and import alias are gone and that `Settings["mode"]` is used only to define `WorkoutMode`.

## Answer

The workout model exports both types and callers import them directly. A source search confirmed that the local mode aliases and the active workout import alias are gone. TypeScript emitted identical JavaScript for all nine changed source files compared with `codex/development-guide`.

`npm run check` passed, including 26 unit tests. The production Mobile WebKit suite passed all 49 tests.
