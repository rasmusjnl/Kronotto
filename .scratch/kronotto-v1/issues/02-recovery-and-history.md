# 02: Recovery and history

**What to build:** Keep the active workout, settings, and history on the device. Resume a workout after an interruption, then find, repeat, or delete saved results from the app.

**Blocked by:** 01 (Workout flow).

**Status:** resolved
Category: Feature

Follow the [technical approach in the spec](../../../SPEC.md#technical-approach). Persist settings, the active workout, and history in IndexedDB. Use transactions to claim the single active workout and save each completed result exactly once. Use the timestamps from ticket 01 to recover elapsed time.

- [ ] Remember the last settings started in each mode and the mute setting across app launches.
- [ ] After switching apps, locking the screen, closing the app, or reloading, restore the workout from device storage. A running workout catches up to the current phase or result and skips missed cues. A paused workout restores at the same elapsed time. Preserve AMRAP counts.
- [ ] If the app closes during the 10-second countdown, reopen setup with the same edits and wait for the user to tap **Start** again.
- [ ] If the app closes while **End workout** or **Discard** is open, restore the frozen workout with the same confirmation open. **Keep going** restores the prior running or paused state from the frozen point. **Stopped early**, where offered, uses the elapsed time from when the confirmation first opened.
- [ ] Automatically save completed workouts and workouts explicitly saved as **Stopped early**. If a running workout expires while away, show the result and save it once, including when the app is reopened again. Save the final AMRAP round count and the **Time cap** outcome where applicable.
- [ ] If a second copy opens while a workout is active, direct the user to that workout before another one can start.
- [ ] From each saved result, **Repeat workout** opens setup with the same mode and settings, and **Done** returns to the mode picker.
- [ ] Open history from the mode picker. List date, mode, and result newest first. Show settings, elapsed time, outcome, and AMRAP rounds where applicable in entry details. Confirm each deletion.

## Test-first verification

Use the red-to-green workflow in ticket 01 and confirm these test boundaries before writing tests.

- [ ] **Unit tests.** Exercise recovery and result saving through their public behavior with controlled time. Cover catching up without replaying missed cues, restoring paused state and AMRAP counts, recovering interrupted countdowns and exit confirmations, and saving an expired workout exactly once across repeated recovery. These tests verify state and results independently of browser lifecycle events.
- [ ] **Browser UI tests.** Reload during a running workout, a paused workout, a countdown, and an exit confirmation. Verify the restored screens and actions, a single history entry after expiration, and the second-copy guard. Check that last-used settings and mute survive reopening, and verify history details, repeat, and confirmed deletion through the UI. These tests exercise browser reloads and multiple pages. Check iPhone lock and relaunch behavior on device.

## Comments

The maintainer confirmed this Kronotto v1 ticket is complete.
