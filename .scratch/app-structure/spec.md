# Organize Kronotto for ongoing development

Status: ready-for-agent

## Problem statement

Screen markup, workout rules, browser lifecycle hooks, persistence, and UI controls share a flat source directory. Locating the active workout screen requires reading the application shell. Updating a wheel or dialog requires finding its selectors in a shared 687-line stylesheet. The existing standards also encode paths that will move.

## Solution

Give each full screen an identifiable owner, keep related implementation and verification together, and document where the next addition belongs. Deliver the structural changes in five independently verified steps, followed by a focused cleanup of workout type names. Preserve the appearance, accessibility, offline operation, and saved data of the installed app.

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
- Define types with the code that owns their contract. Keep component props and local state types beside their consumers. Export shared contracts from the owning module and import them directly. Use a dedicated type file within the owning module when a cohesive contract needs an independent home.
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
6. [Clarify workout type names](issues/06-clarify-workout-type-names.md).

Each numbered ticket links to this specification and defines the verification evidence required before the next step.

## Branch and merge plan

| Tickets | Branch | Initial review base | Scope |
| --- | --- | --- | --- |
| 01–02 | `codex/module-layout` | `main` | Capture the baseline at the starting main commit, then move modules and update imports and the build input. |
| 03 | `codex/screen-extraction` | `codex/module-layout` | Extract views and split mixed modules. |
| 04 | `codex/style-ownership` | `codex/screen-extraction` | Split styles against the extracted markup and compare baseline captures. |
| 05 | `codex/development-guide` | `codex/style-ownership` | Publish contributor guidance and verify the upgrade from the original baseline. |
| 06 | `codex/workout-types` | `codex/development-guide` | Name the shared workout mode and disambiguate the active workout state from the screen. |

Create each branch when its work starts. If its predecessor has landed, branch directly from updated `main`. Otherwise, branch from the verified predecessor and target it for review so the diff shows only the current step. Tickets 01 and 02 share a branch because the baseline is evidence for the first move. Complete ticket 01 before changing source.

Land branches in table order. After a parent lands, update the child against `main` and retarget its review. If the parent was squash-merged, replay only the child’s own commits onto updated `main`. Check the resulting diff and rerun the ticket’s verification before merging. Carry review fixes forward through open descendants.
