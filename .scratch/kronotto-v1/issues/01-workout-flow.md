# 01: Workout flow

**What to build:** From the mode picker, set up and run any of the four workouts, control the timer one-handed, and see the outcome when the workout ends. Use a shared timing model across the four modes.

**Blocked by:** None (can start immediately).

**Status:** resolved
Category: Feature

Follow the [technical approach in the spec](../../../SPEC.md#technical-approach). Build the static app with React, TypeScript, Vite, and plain CSS. Keep workout rules in a shared TypeScript module with a controllable clock, and derive elapsed time from timestamps so ticket 02 can restore the workout.

- [ ] AMRAP defaults to 10 minutes and counts down to zero. Show the whole-round count, a large **+1 round** button, and **Undo** for an accidental increment. Show the final count in the result.
- [ ] For Time defaults to no cap and counts up. An optional cap adds a secondary countdown. **Finish** records elapsed time immediately, and reaching the cap ends the workout with a **Time cap** result.
- [ ] EMOM defaults to 10 intervals of 60 seconds. Allow editing the interval length and count. Start interval 1 when the countdown ends, show its number and remaining time, cue each subsequent interval, and finish at the end of the last full interval.
- [ ] Tabata defaults to 8 rounds of 20 seconds work and 10 seconds rest. Allow editing both phase lengths and the round count. Start with work, show the phase, round number, and remaining phase time, and finish at the end of the final work period.
- [ ] Provide swipeable minute and second wheels for AMRAP, the For Time cap, and EMOM, plus second wheels for Tabata work and rest. Tap a wheel value to type it directly. Show inline errors for zero durations and zero round or interval counts.
- [ ] Run a 10-second countdown on each start. **Cancel** returns to setup with edits intact. **Pause** freezes the workout clock and **Resume** continues immediately from the same point.
- [ ] Use a large, high-contrast clock, written phase labels, and color changes. Keep the main action within one-handed reach. Request that the screen stay awake during the workout where supported.
- [ ] In the foreground, tick during the final three countdown seconds and play distinct sounds for starting, work/rest transitions, and finishing. Provide a mute control.
- [ ] Freeze the clock when opening **End workout** or **Discard**. **Keep going** restores the previous running or paused state. Require confirmation before discarding a For Time workout. In AMRAP, EMOM, and Tabata, offer discard or **Stopped early** using the elapsed time captured when **End workout** was tapped.

## Test-first verification

Confirm the proposed test boundaries before writing tests. Use Vitest for unit tests and Playwright WebKit for mobile browser UI tests. For each behavior, write one test, observe it fail for the expected reason, then implement enough to make it pass.

- [ ] **Unit tests.** Exercise the workout rules through their public interface with controlled time. Cover validation, countdown and pause transitions, AMRAP increments and undo, For Time finish and cap, the final EMOM interval, the final Tabata work period, and elapsed time when ending early. These tests verify timing and outcomes independently of the browser controls.
- [ ] **Browser UI tests.** Use the mobile layout and visible controls to start and finish all four modes. Cover entering and validating settings, countdown cancellation with edits intact, pause and resume, round undo, and the exit or discard confirmation. These tests verify the visible workflow. Check actual cue playback, touch ergonomics, and screen wake behavior on device.

## Comments

The maintainer confirmed this Kronotto v1 ticket is complete.
