# 01: Fix the mobile back-swipe animation

Status: ready-for-agent
Category: Bug

Blocked by: None

## What to build

Remove the unwanted pull effect in the animation when navigating back with the native swipe on mobile. The in-app Back button does not exhibit the issue.

## Acceptance criteria

- [ ] Reproduce and document the affected screen transition, device, and browser or installed-app context. Start with setup → workout picker and the History back transitions on iPhone.
- [ ] A completed native back swipe lands on the expected screen without the unwanted pull. A canceled swipe leaves the current screen in place.
- [ ] The in-app Back button and Reduce Motion behavior still work.
- [ ] Verify on the mobile swipe path that reproduced the issue. Capture a regression check at the closest reliable seam.
