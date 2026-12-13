# App-structure baseline

Source and build configuration are from main at `c106bab9f60c59148ab2fde5771623872f770be8`, the starting revision of `codex/module-layout`. Capture date is 2026-12-13.

## Verification

macOS 27.2.1 (26B131), arm64, Homebrew Node v23.5.0, npm 10.9.2, Vitest 4.1.12, Playwright 1.65.1 with WebKit 2388. Node 23 is outside the package engine range. The bundled Node 24.22.3 rejected Rolldown's native module due to a macOS code-signing mismatch, so the baseline uses the Homebrew runtime.

- `npm run check` passed formatting, lint, type checking and all 26 unit tests. [Check output](check.log)
- `npm test -- --reporter=verbose` confirmed `src/OfflineIndicator.test.ts`, `src/offline.test.ts`, `src/workout-store.test.ts` and `src/workout.test.ts`. [Discovery output](unit-discovery.log)
- `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/kronotto-playwright npm run test:ui` passed all 49 Mobile WebKit tests after the browser finished installing. An earlier run started during browser installation and had 16 launch failures. [Clean UI run](test-ui.log) · [Initial UI run](test-ui-initial.log)
- The capture script seeded a saved result, mute, last-used settings and an uncapped For Time workout. A baseline reload restored the paused timer at 00:02. [Capture output](capture.log)

## Rebuild and serve

From the repository root, create a clean checkout and build it with the lockfile. Use a package-supported Node release with native add-on support for a fresh environment.

```sh
baseline_dir=$(mktemp -d)
git archive c106bab9f60c59148ab2fde5771623872f770be8 | tar -xf - -C "$baseline_dir"
cd "$baseline_dir"
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort --base /Kronotto/
```

The app URL and service-worker scope are both `http://127.0.0.1:4173/Kronotto/`. Run `npx playwright install webkit` before using the repository's Playwright commands in a new environment. The reference build emitted `assets/index-DkF09zDH.js`, `assets/index-CnFH0O93.css` and worker release `583fb0d692e7a8d5`.

## Mobile captures

From the working repository root, with the production preview running, use:

```sh
node .scratch/app-structure/baseline/capture.mjs
```

Use a fresh WebKit context with Playwright's iPhone 15 profile, a 393 × 659 CSS-pixel viewport, 3× device scale, dark color scheme, reduced motion, en-US locale and Europe/Helsinki timezone. The screenshots use CSS-pixel output and the script fixes the clock. To compare a later build, serve it at the same URL and pass a different output directory to the script.

| Image | State |
| --- | --- |
| [Picker](captures/01-picker.png) | Fresh storage, wait for Offline ready. |
| [Setup wheels](captures/02-setup-wheels.png) | EMOM defaults of 1:00 and 10 intervals. |
| [Active workout](captures/03-active-workout.png) | AMRAP duration 10:15, at 00:02 elapsed with one round recorded. |
| [Exit confirmation](captures/04-exit-confirmation.png) | AMRAP at the same elapsed time after tapping End workout. |
| [History detail](captures/05-history-detail.png) | The stopped-early AMRAP result, one round at 00:02. |
| [Tabata rest](captures/06-tabata-rest.png) | Default Tabata, first rest phase with 00:09 remaining. |

## Same-origin upgrade scenario for ticket 05

1. Open the baseline URL in a fresh browser profile and wait for Offline ready. Record the baseline asset path from the page's module script and the release version from the first line of `dist/service-worker.js`.
2. Turn on Mute workout sounds. Choose AMRAP, increase Duration once to 10:15 and start. After the countdown, add one round. Tap End workout, Save as stopped early, then Done. Use More → History to open the result and confirm its duration, round count and outcome. Record the elapsed time if doing this manually.
3. Return to the picker, choose For Time, uncheck Time cap, start, then pause after the countdown. Record the elapsed time and reload to verify the paused workout persists. The automated baseline capture pauses at 00:02.
4. Close all app tabs and installed app windows, keeping the browser profile and its site data. Stop the baseline preview and serve the refactored production build on the same host, port and base path. Record its module asset path and service-worker release version from its build output.
5. Open the same URL in the same profile. Allow the worker update to install. If an old worker still serves the page, trigger `await (await navigator.serviceWorker.getRegistration()).update()` while online, then close every app client to let the waiting worker activate. Reopen and verify the loaded module path and versioned Kronotto cache match the new build, and the controlling worker has the same scope.
6. Verify Resume is available at the recorded elapsed time. Resume and finish, then tap Done. Confirm Mute workout sounds remains pressed. Check saved AMRAP and For Time settings and the original AMRAP result. Set the profile offline, close and reopen the app, and verify offline launch and history.
