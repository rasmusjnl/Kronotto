# 01 — Establish the behavioral and visual baseline

Status: resolved
Category: Maintenance

Blocked by: None (can start immediately)

Branch: `codex/module-layout` (initial base `main`)

[Refactoring spec](../spec.md)

## What to build

Create reproducible comparison evidence for the current production app before moving code.

## Acceptance criteria

- [x] Record baseline revision, runtime, commands, and results of npm run check and npm run test:ui, including existing failures. Confirm discovery of the four existing unit-test files.
- [x] Capture picker, setup wheels, active workout, exit confirmation, and history detail at a recorded mobile viewport. Record the steps and keep the captures accessible to later tickets.
- [x] Record a repeatable same-origin upgrade scenario and how to serve the baseline revision again. Seed history, a persisted preference and a recoverable workout. Link evidence in this ticket.

## Answer

Captured the production baseline at `c106bab9f60c59148ab2fde5771623872f770be8` before moving source files. All four unit-test files passed (26 tests), and the completed Mobile WebKit run passed all 49 tests. The baseline includes six screenshots at 393 × 659, build identifiers, recovery at 00:02, and the same-origin upgrade procedure.

[Baseline evidence and reproduction steps](../baseline/README.md)
