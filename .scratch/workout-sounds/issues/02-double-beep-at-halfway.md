# 02: Play a double beep halfway through a workout

Status: ready-for-agent
Category: Feature

Blocked by: None

## What to build

Play a distinct double beep once when active workout time reaches half of the planned workout duration.

## Acceptance criteria

- [ ] Cue at the midpoint of AMRAP, capped For Time, EMOM, and Tabata. Use the existing planned workout duration, excluding the start countdown and Tabata's final rest.
- [ ] Uncapped For Time has no halfway cue. For capped For Time, the midpoint is half the configured cap.
- [ ] Pauses do not count toward the midpoint. Muting suppresses the double beep, and returning from the background does not replay it.
- [ ] If the midpoint coincides with another workout cue, the double beep and the existing cue are distinguishable.
- [ ] Verify cue timing and one-time playback with controlled time, check the sound on a device, and update the project spec.
