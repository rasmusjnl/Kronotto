# 01: Cover session and device hook behavior with tests

Status: ready-for-agent
Category: Maintenance

Blocked by: None

## What to build

Close coverage gaps in the workout session and device hooks, starting with lifecycle behavior that can regress during refactoring.

## Acceptance criteria

- [ ] Check existing workout, recovery, motion, and offline coverage before adding tests.
- [ ] Cover missing behavior at the owning boundary. Prioritize session cleanup and recovery, audio unlock and mute, and wake lock acquisition and release.
- [ ] Control time and browser capabilities so resource cleanup and unavailable-device behavior can be verified reliably.
- [ ] Run the affected tests and the repository checks.
