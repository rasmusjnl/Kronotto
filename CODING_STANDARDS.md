# Coding standards

- Keep workout settings validation, timing, and state transitions in `src/workout.ts`. Pass timestamps in and derive elapsed time from them so a delayed browser tick still produces the correct workout state. Settings durations use whole seconds. Use an `Ms` suffix for millisecond values when the unit would otherwise be ambiguous.
- Keep screen flow and presentation in React components. Put workout audio and screen wake lock handling in `src/workout-device.ts`. Tie browser subscriptions and resources to the lifecycle that owns them, and keep the timer usable when device features are unavailable.
- Derive the displayed workout state and available actions from the workout model. Keep UI state for user input and presentation concerns such as muting sound.
- Test workout rules in Vitest with explicit timestamps, including the relevant transition boundaries. Use Playwright for user-visible flows, locate controls by accessible role and name, and advance the mocked browser clock for time-based behavior.

Run `npm run format` to apply the Prettier rules in `.prettierrc.json`. Run `npm run check` for formatting, lint, type checking, and unit tests. Run `npm run test:ui` for the Mobile WebKit flows.
