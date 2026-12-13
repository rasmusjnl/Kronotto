# Organize Kronotto for ongoing development

Status: ready-for-agent

## Problem statement

Screen markup, workout rules, browser lifecycle hooks, persistence, and UI controls share a flat source directory. Locating the active workout screen requires reading the application shell. Updating a wheel or dialog requires finding its selectors in a shared 687-line stylesheet. The existing standards also encode paths that will move.

## Solution

Give each full screen an identifiable owner, keep related implementation and verification together, and document where the next addition belongs. Deliver the change in five independently verified steps. Preserve the appearance, accessibility, offline operation, and saved data of the installed app.

## User stories

1. As a contributor, I can locate each screen from its name and trace navigation from the app shell.
2. As a contributor, I can add a control, React hook, or general-purpose helper alongside peers.
3. As a contributor, I can change a workout rule and find its timestamp-based unit tests beside it.
4. As a contributor, I can find a component’s styles beside its markup and recognize a shared control or layout rule.
5. As a contributor adding a persistence backend later, I can identify which code reads and writes workouts without tracing database calls through screens.
6. As a returning user, I can resume a workout, recover settings and mute preference, and open saved history after updating.
7. As an offline user, I can relaunch from the installed app and finish a workout.
8. As a mobile or keyboard user, I retain the existing controls, focus behavior, motion preferences, and feedback.

## Implementation decisions

### Target layout

The following names are part of the deliverable. A view or component with its own selectors owns a same-name CSS sibling. Unit tests use the module’s name and a .test.ts suffix. Use lowercase directory names, PascalCase view and component files, use-prefixed hooks, and descriptive lowercase names for other modules.

```text
AGENTS.md
docs/development-guide.md
src/
  main.tsx
  App.tsx
  App.css
  views/
    WorkoutPickerView.tsx   SetupView.tsx          CountdownView.tsx
    ActiveWorkoutView.tsx   WorkoutResultView.tsx
    History.tsx             HistoryListView.tsx    HistoryDetailView.tsx
  components/
    BackButton.tsx          ConfirmDialog.tsx      DurationWheel.tsx
    ExitConfirmation.tsx    InstallGuide.tsx       MoreMenu.tsx
    NumberWheel.tsx         OfflineIndicator.tsx   OfflineIndicator.test.ts
    ResultDate.tsx
  hooks/
    useForegroundAnimation.ts   useOfflinePreparation.ts   useWorkoutSession.ts
    useWorkoutAudio.ts          useWorkoutClockAccent.ts   useWorkoutWakeLock.ts
  workout/
    workout.ts   workout.test.ts   workout-defaults.ts   workout-display.ts
  storage/
    workout-store.ts   workout-store.test.ts
  offline/
    offline-status.ts   offline-status.test.ts   service-worker.js
  utils/
    format-time.ts
  styles/
    base.css   controls.css   workout-layout.css
tests/
  motion.spec.ts   offline.spec.ts   recovery.spec.ts   workout.spec.ts   wheel.ts
```

### Ownership and growth

- The app shell owns screen selection, browser history, the shared header, loading and error feedback, and one workout session spanning screen changes. Keep device effects and audio unlocking attached to the lifetimes and gestures that currently drive them.
- Setup owns its heading, reset control, and focus restoration. The active workout owns its presentation and composes an exit confirmation from the shared dialog. The history coordinator stays mounted across list and detail, loads and refreshes entries, and handles a missing selection. The two history views share date rendering.
- Keep default settings and their comparison with workout rules. Keep mode labels and round wording with workout presentation, picker descriptions with the picker, and general time formatting in utils. Keep rounding behavior intact.
- Workout rules own validation, transitions and available actions. The session coordinates persistence and browser lifecycle. Storage owns IndexedDB transactions and record layout. Views consume data and actions through the session or coordinator. Keep the existing store operations and their observable semantics, including atomic completion and recovery. A future backend can be introduced behind this boundary, with synchronization and offline behavior designed when its requirements are known.
- Keep the worker and offline readiness together. Update the build input while preserving the deployed service-worker URL and scope.
- Keep ordinary CSS and current class names. Put shell styles beside App, global typography and focus rules in base, shared action/button rules in controls, and common clock/layout rules in workout-layout. Parent-specific child overrides belong with the parent. Preserve the effective cascade, including grouped selectors and reduced-motion rules.
- The development guide replaces the root standards document. AGENTS.md directs both implementers and reviewers to it. Explain placement with examples and retain justified rules for explicit timestamps, whole-second settings, millisecond names, model-derived actions, resource cleanup, progressive device support, and behavioral tests. Use an open menu as the example of local UI state. Mute is a persisted preference.

## Testing decisions

Verify through existing public behavior. Colocated Vitest tests cover workout transitions with explicit timestamps, store behavior with IndexedDB, and offline readiness and indicator behavior. Root Playwright flows exercise the built app under /Kronotto/ in Mobile WebKit, including browser Back, reset, repeat, recovery, cross-tab coordination, offline relaunch, and motion. Preserve accessible role/name locators and motion targets.

Record initial check results and representative mobile captures before any move. Compare the same states at the same viewport after the CSS split. Verify a real upgrade by creating saved data and an active workout on the baseline build and opening the refactored build on the same origin, scope, and browser profile. Confirm the new build is active, then verify recovery and history.

## Out of scope

Product changes, visual redesign, database or schema migration, backend selection, cloud sync, speculative storage interfaces, and CSS tooling changes.

## Delivery order

1. Establish a reproducible baseline.
2. Move modules and their callers together.
3. Extract screens and split mixed responsibilities.
4. Move CSS to its owners.
5. Publish the development guide and verify the upgrade.

Each numbered ticket links to this specification and defines the verification evidence required before the next step.
