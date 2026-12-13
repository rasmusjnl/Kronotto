# Same-origin upgrade verification

Verified on 2026-12-13 in Playwright Mobile WebKit 27.2 (iPhone 15 profile) using the [baseline build and scenario](../baseline/README.md#same-origin-upgrade-scenario-for-ticket-05). Served both production builds at `http://127.0.0.1:4173/Kronotto/`, using one browser context throughout. Closed every app page before switching releases and kept the context and its site data.

| Build | Module asset | Worker release |
| --- | --- | --- |
| Baseline from `c106bab` | `assets/index-DkF09zDH.js` | `583fb0d692e7a8d5` |
| Refactored from `06b2061` | `assets/index-DPtmQ8pN.js` | `5cdf36f872e9a362` |

The baseline worker initially served its cached launch page after the server switched builds. Requested an update online, waited for the new worker to install, and closed the last app page. After reopening, the page loaded the new module. The controlling worker URL and registration scope were the same, and the sole Kronotto cache had the new release version.

- The baseline reload recovered uncapped For Time paused at `00:02`. After upgrading, Resume was available and the timer stayed at `00:02` until resumed. It reached `00:04` and finished successfully.
- The original AMRAP history entry still showed **Stopped early**, duration `10:15`, elapsed time `00:02`, and one round. Setup remembered the AMRAP duration and For Time's disabled cap. Mute remained pressed.
- With the browser context offline and a network probe failing, a fresh app page loaded via the upgraded worker and showed the existing history and preferences. A second uncapped For Time workout finished offline and appeared in History.

All checked workout, history, settings, and mute values matched the baseline. This run exercised relaunch through a fresh app page in the same simulated mobile browser profile.
