# 03: Offline PWA release

**What to build:** Publish Kronotto as an installable iPhone PWA that launches and runs workouts offline from the Home Screen.

**Blocked by:** 02 (Recovery and history).

**Status:** resolved
Category: Feature

Follow the [technical approach in the spec](../../../SPEC.md#technical-approach).

- [ ] Choose a free static host and deploy the Vite production build to its HTTPS address. Include a short **Add to Home Screen** guide.
- [ ] Add a web app manifest for installation and a service worker that caches the assets needed to launch and complete workouts offline.
- [ ] Show **Offline ready** once the app can launch and run workouts offline.
- [ ] On an iPhone, visit the deployed address, add Kronotto to the Home Screen, launch it from there, and wait for **Offline ready**.
- [ ] Turn on airplane mode, relaunch from the Home Screen, and start and finish all four modes. Verify pause and resume, the For Time cap, and Tabata ending after the final work period.
- [ ] While offline, close and reopen during a workout and verify recovery. Verify that history and last-used settings are available offline and that a result recovered after expiration appears exactly once.
- [ ] On the iPhone, verify foreground audio cues, touch controls, and screen wake behavior.

## Test-first verification

Use the red-to-green workflow in ticket 01 and confirm these test boundaries before writing tests.

- [ ] **Unit tests.** Exercise the offline readiness decision through its public behavior. Cover readiness while required resources are pending, after they become available, and when preparation fails. These tests verify when the app can report readiness. Browser tests verify that an offline launch works.
- [ ] **Browser UI tests.** Start online, wait for **Offline ready**, disable the browser network, then relaunch and complete a workout. Verify that the result appears in history and last-used settings are available offline. Verify installation and airplane-mode relaunch with the iPhone release checklist above.

## Comments

The maintainer confirmed this Kronotto v1 ticket is complete.
