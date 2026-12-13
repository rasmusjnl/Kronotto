# Development guide

## Find the owner

- **App shell.** `src/main.tsx` mounts React and imports shared styles. Start at `src/App.tsx` to trace screen selection, browser history, the shared header, loading and error feedback, and the workout session that spans screen changes.
- **Screens.** Put full screens in `src/views/`. For a reset or focus change on the setup screen, start in `SetupView.tsx`. Change the active timer presentation in `ActiveWorkoutView.tsx`, which composes the exit confirmation. `History.tsx` stays mounted across list and detail, coordinates loading and selection, and handles a missing entry. The history views share the `ResultDate` component.
- **Controls and hooks.** Put reusable controls such as `DurationWheel.tsx` and `ConfirmDialog.tsx` in `src/components/`. An open More menu is local UI state. Put React hooks in `src/hooks/`, such as `useWorkoutAudio.ts` and `useWorkoutWakeLock.ts`. Attach audio unlocking to its user gesture and device effects to the owning lifecycle. Clean up subscriptions, timers and device resources when that lifecycle ends. Keep the timer usable when device features are unavailable.
- **Workout rules and display.** Put validation, timing, transitions and available actions in `src/workout/workout.ts`. Pass in timestamps and derive elapsed time from them so a delayed browser tick still yields the correct state. Use whole seconds for settings durations and the `Ms` suffix where a millisecond unit would otherwise be ambiguous. Derive displayed workout state and available actions from the model. Put defaults and their comparison in `workout-defaults.ts`, mode labels and round wording in `workout-display.ts`, and picker descriptions in `WorkoutPickerView.tsx`. Put app-independent helpers such as time formatting in `src/utils/`.
- **Persistence.** `src/hooks/useWorkoutSession.ts` coordinates workout persistence and browser lifecycle, including the persisted mute preference. `src/storage/workout-store.ts` owns IndexedDB transactions and record layout, including atomic completion and recovery. Views get data and actions through the session or history coordinator. For a future backend, start at the store boundary and preserve the behavior callers rely on. Design synchronization and offline behavior when the backend requirements are known.
- **Offline.** Keep offline readiness and the worker in `src/offline/`. The build reads the worker from there and emits `dist/service-worker.js`. Preserve the deployed worker URL and its `/Kronotto/` scope when changing build inputs.

## Name and colocate files

Use lowercase directories, PascalCase view and component files, `use`-prefixed hooks, and descriptive lowercase names for other modules. Keep a module's unit tests beside it with the same base name and a `.test.ts` suffix, for example `src/workout/workout.test.ts`.

Define types with the code that owns their contract. Keep private props such as `ConfirmDialogProps` in the component file and local state types such as `PendingNavigation` beside the logic that uses them. Import shared types directly from their owners, such as `Settings` from `src/workout/workout.ts` and `WorkoutSnapshot` from `src/storage/workout-store.ts`. Use a dedicated type file within the owning module when a cohesive contract needs an independent home.

Use ordinary CSS. Put a view or component's own selectors in a same-name CSS sibling, for example `DurationWheel.css`, and shell styles in `App.css`. Keep parent-specific child overrides with the parent. In `src/styles/`, use `base.css` for global typography and focus rules, `controls.css` for shared actions and buttons, and `workout-layout.css` for common clock and layout rules. Preserve the effective cascade, including grouped selectors and reduced-motion behavior.

## Verify changes

- Use Vitest for workout rules with explicit timestamps at the relevant transition boundaries. Exercise IndexedDB behavior through the store and offline behavior through the readiness and indicator modules.
- Use root `tests/` Playwright specs for user-visible flows through the built app under `/Kronotto/` in Mobile WebKit. Locate controls by accessible role and name, advance the mocked browser clock for time-based behavior, and preserve the motion targets exercised by the tests.
- Run `npm run format` to apply the repository's Prettier rules, `npm run check` for formatting, lint, type checking and unit tests, and `npm run test:ui` for the Mobile WebKit flows. Install the WebKit browser with `npx playwright install webkit` when setting up a new environment.
