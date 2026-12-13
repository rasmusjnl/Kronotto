# 01 — Establish the behavioral and visual baseline

Status: ready-for-agent

Blocked by: None (can start immediately)

[Refactoring spec](../spec.md)

## What to build

Create reproducible comparison evidence for the current production app before moving code.

## Acceptance criteria

- [ ] Record baseline revision, runtime, commands, and results of npm run check and npm run test:ui, including existing failures. Confirm discovery of the four existing unit-test files.
- [ ] Capture picker, setup wheels, active workout, exit confirmation, and history detail at a recorded mobile viewport. Record the steps and keep the captures accessible to later tickets.
- [ ] Record a repeatable same-origin upgrade scenario and how to serve the baseline revision again. Seed history, a persisted preference and a recoverable workout. Link evidence in this ticket.
