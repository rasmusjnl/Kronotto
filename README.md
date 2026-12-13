# Kronotto

Kronotto is an iPhone-first CrossFit timer you can install from Safari and use offline. Your settings, active workout, and workout history are stored on your device.

- **AMRAP** counts down while you track completed rounds.
- **For Time** counts up until you finish or reach an optional time cap.
- **EMOM** cues the start of each interval for a set number of intervals.
- **Tabata** alternates work and rest and ends after the final work period.

## Install on iPhone

1. In Safari on your iPhone, open [Kronotto](https://rasmusjnl.github.io/Kronotto/).
2. Tap **Share**, then **Add to Home Screen**. Leave **Open as Web App** on if shown, then tap **Add**.
3. Launch Kronotto from your Home Screen while online and wait for **Offline ready** before using it offline.

## Run locally

Use Node.js 24, the version used in CI.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To try the production build and its offline service worker, run the following and open the preview URL.

```sh
npm run build
npm run preview
```

## Run checks and tests

Run `npm run check` to check formatting, lint, TypeScript types, and unit tests.

Install Playwright's WebKit browser and run the mobile browser tests.

```sh
npx playwright install webkit
npm run test:ui
```

See the [project spec](SPEC.md) for detailed workout behavior and the [iPhone release checklist](SPEC.md#iphone-release-check).

## Project backlog

Run `npm run backlog` to see open tickets by status and category. See the [issue tracker guide](docs/agents/issue-tracker.md#backlog) for viewing completed tickets and updating tickets as work progresses.

## Deployment

GitHub Actions builds the app and deploys `dist/` to GitHub Pages. See the [deployment workflow](.github/workflows/pages.yml).
