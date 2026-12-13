# 04: Double-tap the countdown clock to skip

Status: ready-for-agent
Category: Improvement

Blocked by: None

## What to build

Change the countdown clock from single-tap skip to double-tap skip. Keep a separate Skip countdown button for direct activation.

## Acceptance criteria

- [ ] The first tap on the clock keeps the countdown running and briefly shows a fading “Double tap to skip…” hint.
- [ ] A second tap within the double-tap window starts the workout once. A tap after the window behaves like a first tap.
- [ ] The explicit Skip countdown button works with touch, keyboard, and VoiceOver. The hint is legible with Reduce Motion enabled.
- [ ] Cancel and natural expiry behave as before. Update the project spec and mobile interaction tests.
