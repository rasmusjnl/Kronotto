import { expect, it } from "vitest";
import {
  getWorkoutCue,
  readWorkout,
  startWorkout,
  updateWorkout,
  validateSettings,
} from "./workout";

it("runs a ten-second countdown before starting AMRAP", () => {
  const workout = startWorkout({ mode: "amrap", duration: 60 }, 1_000);

  expect(readWorkout(workout, 1_000)).toMatchObject({
    status: "countdown",
    remainingMs: 10_000,
  });
  expect(readWorkout(workout, 10_999)).toMatchObject({
    status: "countdown",
    remainingMs: 1,
  });
  expect(readWorkout(workout, 11_000)).toMatchObject({
    status: "running",
    elapsedMs: 0,
    remainingMs: 60_000,
  });
});

it("finishes AMRAP at the configured duration even when time is read late", () => {
  const workout = startWorkout({ mode: "amrap", duration: 60 }, 0);

  expect(readWorkout(workout, 72_000)).toMatchObject({
    status: "result",
    outcome: "Completed",
    elapsedMs: 60_000,
    rounds: 0,
  });
});

it("keeps the AMRAP round count after undo and through completion", () => {
  let workout = startWorkout({ mode: "amrap", duration: 10 }, 0);
  workout = updateWorkout(workout, "undoRound", 10_000);
  workout = updateWorkout(workout, "addRound", 11_000);
  workout = updateWorkout(workout, "addRound", 12_000);
  workout = updateWorkout(workout, "undoRound", 13_000);
  workout = updateWorkout(workout, "addRound", 20_000);

  expect(readWorkout(workout, 19_000)).toMatchObject({ status: "running", rounds: 1 });
  expect(readWorkout(workout, 20_000)).toMatchObject({ status: "result", rounds: 1 });
});

it("holds the clock on pause and resumes it from the same elapsed time", () => {
  const workout = startWorkout({ mode: "amrap", duration: 10 }, 0);
  const paused = updateWorkout(workout, "pause", 12_000);

  expect(readWorkout(paused, 42_000)).toMatchObject({ status: "paused", elapsedMs: 2_000 });
  const resumed = updateWorkout(paused, "resume", 42_000);
  expect(readWorkout(resumed, 42_000)).toMatchObject({ status: "running", elapsedMs: 2_000 });
  expect(readWorkout(resumed, 43_000)).toMatchObject({ elapsedMs: 3_000 });
});

it("counts up without a For Time cap and records a manual finish immediately", () => {
  const workout = startWorkout({ mode: "forTime", cap: null }, 0);

  expect(readWorkout(workout, 23_400)).toMatchObject({
    status: "running",
    remainingMs: null,
    elapsedMs: 13_400,
  });
  const finished = updateWorkout(workout, "finish", 23_400);
  expect(readWorkout(finished, 30_000)).toMatchObject({
    status: "result",
    outcome: "Completed",
    elapsedMs: 13_400,
  });
});

it("shows the For Time cap countdown and ends at the cap", () => {
  const workout = startWorkout({ mode: "forTime", cap: 15 }, 0);

  expect(readWorkout(workout, 24_999)).toMatchObject({
    status: "running",
    elapsedMs: 14_999,
    remainingMs: 1,
  });
  expect(readWorkout(workout, 25_001)).toMatchObject({
    status: "result",
    outcome: "Time cap",
    elapsedMs: 15_000,
  });
});

it("starts EMOM at interval one and runs the last interval in full", () => {
  const workout = startWorkout({ mode: "emom", interval: 5, intervals: 3 }, 0);

  expect(readWorkout(workout, 10_000)).toMatchObject({
    phase: { kind: "interval", index: 1 },
    remainingMs: 5_000,
  });
  expect(readWorkout(workout, 15_000)).toMatchObject({
    phase: { kind: "interval", index: 2 },
    remainingMs: 5_000,
  });
  expect(readWorkout(workout, 24_999)).toMatchObject({
    status: "running",
    phase: { kind: "interval", index: 3 },
    remainingMs: 1,
  });
  expect(readWorkout(workout, 25_000)).toMatchObject({
    status: "result",
    outcome: "Completed",
    elapsedMs: 15_000,
  });
});

it("alternates Tabata work and rest and ends after the final work period", () => {
  const workout = startWorkout({ mode: "tabata", work: 5, rest: 3, rounds: 2 }, 0);

  expect(readWorkout(workout, 10_000)).toMatchObject({
    phase: { kind: "work", index: 1 },
    remainingMs: 5_000,
  });
  expect(readWorkout(workout, 15_000)).toMatchObject({
    phase: { kind: "rest", index: 1 },
    remainingMs: 3_000,
  });
  expect(readWorkout(workout, 18_000)).toMatchObject({
    phase: { kind: "work", index: 2 },
    remainingMs: 5_000,
  });
  expect(readWorkout(workout, 23_000)).toMatchObject({
    status: "result",
    outcome: "Completed",
    elapsedMs: 13_000,
  });
});

it("freezes a running workout in the exit confirmation and can keep going", () => {
  const workout = startWorkout({ mode: "amrap", duration: 10 }, 0);
  const confirming = updateWorkout(workout, "requestExit", 12_000);

  expect(readWorkout(confirming, 30_000)).toMatchObject({ status: "confirming", elapsedMs: 2_000 });
  const continued = updateWorkout(confirming, "keepGoing", 30_000);
  expect(readWorkout(continued, 31_000)).toMatchObject({ status: "running", elapsedMs: 3_000 });
});

it("uses the frozen elapsed time for Stopped early and keeps a paused workout paused", () => {
  const workout = startWorkout({ mode: "emom", interval: 60, intervals: 2 }, 0);
  const paused = updateWorkout(workout, "pause", 13_500);
  const confirming = updateWorkout(paused, "requestExit", 20_000);

  expect(readWorkout(updateWorkout(confirming, "keepGoing", 30_000), 31_000)).toMatchObject({
    status: "paused",
    elapsedMs: 3_500,
  });
  expect(readWorkout(updateWorkout(confirming, "stopEarly", 30_000), 31_000)).toMatchObject({
    status: "result",
    outcome: "Stopped early",
    elapsedMs: 3_500,
  });
});

it("flags zero durations and counts but allows an uncapped For Time workout", () => {
  expect(validateSettings({ mode: "amrap", duration: 0 })).toHaveProperty("duration");
  expect(validateSettings({ mode: "forTime", cap: null })).toEqual({});
  expect(validateSettings({ mode: "forTime", cap: 0 })).toHaveProperty("cap");
  expect(Object.keys(validateSettings({ mode: "emom", interval: 0, intervals: 0 }))).toEqual([
    "interval",
    "intervals",
  ]);
  expect(Object.keys(validateSettings({ mode: "tabata", work: 0, rest: 0, rounds: 0 }))).toEqual([
    "work",
    "rest",
    "rounds",
  ]);
});

it("ticks only on entry to the last three countdown seconds and cues the start", () => {
  const workout = startWorkout({ mode: "amrap", duration: 60 }, 0);
  const cue = (from: number, to: number) =>
    getWorkoutCue(readWorkout(workout, from), readWorkout(workout, to));

  expect(cue(5_999, 6_000)).toBeUndefined();
  expect(cue(6_999, 7_000)).toBe("tick");
  expect(cue(7_000, 7_050)).toBeUndefined();
  expect(cue(7_999, 8_000)).toBe("tick");
  expect(cue(8_999, 9_000)).toBe("tick");
  expect(cue(9_999, 10_000)).toBe("start");
});

it("cues each new EMOM interval and cues completion only once", () => {
  const workout = startWorkout({ mode: "emom", interval: 1, intervals: 3 }, 0);
  const cue = (from: number, to: number) =>
    getWorkoutCue(readWorkout(workout, from), readWorkout(workout, to));
  expect(cue(10_999, 11_000)).toBe("interval");
  expect(cue(11_000, 11_050)).toBeUndefined();
  expect(cue(11_999, 12_000)).toBe("interval");
  expect(cue(12_999, 13_000)).toBe("finish");
  expect(cue(13_000, 13_050)).toBeUndefined();
});

it("uses distinct Tabata cues when entering rest and the next work period", () => {
  const workout = startWorkout({ mode: "tabata", work: 2, rest: 1, rounds: 2 }, 0);
  const cue = (from: number, to: number) =>
    getWorkoutCue(readWorkout(workout, from), readWorkout(workout, to));
  expect(cue(11_999, 12_000)).toBe("rest");
  expect(cue(12_999, 13_000)).toBe("work");
});
