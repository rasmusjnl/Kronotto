# Kronotto v1 build spec

Kronotto is an iPhone-first CrossFit timer. Ship it as an installable PWA at a free, host-provided HTTPS address. Include a short **Add to Home Screen** guide in the phone icon’s offline status panel on the mode picker. Show **Offline ready** once the app is ready to launch and run workouts offline. Store settings, the active workout, and history on the device. Accounts, sync, and App Store distribution are outside v1.

## Technical approach

- **App.** Use React, TypeScript, and Vite with plain CSS. Build a static app for HTTPS hosting.
- **Timing and storage.** Keep the workout rules in a TypeScript module with a controllable clock. Derive elapsed time from timestamps so a running workout can catch up after reopening. Store settings, active workouts, and history in IndexedDB. Use transactions to claim the single active workout and save each completed result exactly once.
- **PWA.** Use a web app manifest and a service worker that caches the assets needed to launch and run workouts offline. Choose the free HTTPS host in ticket 03.
- **Testing.** Use Vitest for unit tests and Playwright WebKit for mobile browser UI tests. Follow test-driven development in each ticket. Use the physical iPhone release check for Home Screen installation, airplane-mode relaunch, audio, touch controls, and screen wake behavior.

## Modes

| Mode | First-use settings | Acceptance criteria |
| --- | --- | --- |
| AMRAP | 10 minutes | Count down to zero and show the whole-round count. A large **+1 round** button adds a round. **Undo** reverses an accidental increment. Briefly highlight the updated count after either action while keeping the clock steady. Skip the highlight when the device requests reduced motion. Save the final count. |
| For Time | No cap. A cap is optional. | Count up and show remaining time as a secondary readout when capped. **Finish** records elapsed time immediately. Reaching the cap automatically saves a **Time cap** result. Confirm **Discard** before removing an active workout. |
| EMOM | 10 intervals of 60 seconds | Allow editing the interval length and count. Start interval 1 when the countdown ends. Show the interval number and time left in it, cue each subsequent interval, and finish at the end of the last full interval. |
| Tabata | 8 rounds of 20 seconds work and 10 seconds rest | Allow editing both phase lengths and the round count. Start with work and show the phase, round number, and time left in the phase. Finish at the end of the final work period. |

## Shared acceptance criteria

- **Navigation.** Briefly slide and fade in the workout picker, setup, and History when navigating between them. Use the same transition between the History list and saved workout details. Preserve the native back swipe and skip the transition when the device requests reduced motion.
- **Setup.** Use **Back** next to **Start** or the native back swipe after choosing a mode to return to the mode picker. Swipe number wheels to set minutes and seconds for AMRAP, the For Time cap, and EMOM intervals, and seconds for Tabata work and rest. For AMRAP and the For Time cap, show the seconds wheel when the duration has nonzero seconds or the user chooses **Add seconds**. **Remove seconds** hides the wheel and resets seconds to zero. Use the same wheels for EMOM interval counts and Tabata rounds. Show the planned total in EMOM and Tabata setup as settings change. The total excludes the start countdown and Tabata’s final rest period. Drag slowly for precise changes or flick to move faster. Use the −/+ buttons for single steps, including with VoiceOver, or focus a wheel and use the arrow keys. Show inline errors for zero durations and round or interval counts. Remember the last settings started in each mode.
- **Start and pause.** Each start runs a 10-second countdown. Tap the countdown clock to start immediately. **Cancel** returns to setup with edits intact. Once the workout starts, **Pause** freezes the clock and **Resume** picks up immediately from the same point.
- **Display and cues.** Use a large, high-contrast clock, written phase labels, and color changes. Briefly accent the clock border at workout start, Tabata work/rest transitions, and new EMOM intervals while the app is visible. Keep the digits fixed at full contrast and skip the accent when the device requests reduced motion. Keep the main action within one-handed reach. Tick during the final three countdown seconds and use distinct sounds for starting, work/rest transitions, and finishing. Cue each EMOM interval and remember the mute setting. Request that the screen stay awake during the workout where supported.
- **Early exit.** Opening **End workout** or **Discard** freezes the clock. **Keep going** restores the previous running or paused state. In AMRAP, EMOM, and Tabata, let the user discard or save as **Stopped early**, using the elapsed time when they tapped **End workout**.
- **Recovery.** After switching apps, locking the screen, closing the app, or reloading, restore the workout from device storage. A running workout catches up to the current phase or result without replaying missed cues. Restore paused workouts and AMRAP counts. If the workout expired while away, show the result and save it once. A second open copy directs the user to the existing workout before another can start. Cues are designed for foreground use.
- **Results and history.** Automatically save completed workouts. Each saved result offers **Repeat workout**, which opens setup with the same mode and settings, and **Done**, which returns to the mode picker. Open **History** from the mode picker’s **More** menu. Use **Back** or the native back swipe to return from result details to the list, or from the list to the mode picker. List date, mode, and result newest first. Show settings, elapsed time, outcome, and AMRAP rounds where applicable in the entry details. Confirm individual deletions.

## iPhone release check

On an iPhone, visit the HTTPS address, add Kronotto to the Home Screen, launch it, and wait for **Offline ready**. Turn on airplane mode, relaunch from the Home Screen, and start and finish all four modes. Check the back swipe from mode setup, pause and resume, the For Time cap, and the last Tabata work period. Close and reopen the app during a workout to check recovery, then verify that the history and last-used settings are available offline and recovered results appear only once.
