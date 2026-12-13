# 01: Cue the final three seconds of timed intervals and work periods

Status: ready-for-agent
Category: Feature

Blocked by: None

## What to build

Play a short tick at three, two, and one seconds remaining in each EMOM interval and Tabata work period, including the final one.

## Acceptance criteria

- [ ] Each remaining-second boundary that falls within the interval or work period produces at most one tick. Tabata rest produces none.
- [ ] Existing countdown, start, phase transition, and finish cues still play as applicable.
- [ ] Respect mute and pause. Skip missed ticks when catching up after time in the background.
- [ ] Verify the timing boundaries with controlled time and check playback on a device. Update the project spec.
