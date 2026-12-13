import "fake-indexeddb/auto";
import { afterEach, expect, it } from "vitest";
import { openWorkoutStore, type WorkoutStore } from "./workout-store";
import { getWorkoutCue, readActiveWorkout, readWorkout } from "../workout/workout";

const connections: WorkoutStore[] = [];

async function connect(name: string) {
  const store = await openWorkoutStore(name);
  connections.push(store);
  return store;
}

afterEach(() => {
  for (const store of connections.splice(0)) store.close();
});

it("restores a paused AMRAP and its round count from a reopened store", async () => {
  const name = crypto.randomUUID();
  const store = await connect(name);
  await store.start("workout", { mode: "amrap", duration: 60 }, 0);
  await store.advance("workout", 10_000);
  await store.act("workout", "addRound", 11_000);
  await store.act("workout", "pause", 13_000);
  store.close();

  const reopened = await connect(name);
  const { snapshot } = await reopened.refresh(200_000);
  expect(snapshot.active?.id).toBe("workout");
  expect(readWorkout(snapshot.active!.workout, 200_000)).toMatchObject({
    status: "paused",
    elapsedMs: 3_000,
    rounds: 1,
  });
});

it("recovers edits from an interrupted countdown without starting a workout", async () => {
  const name = crypto.randomUUID();
  const store = await connect(name);
  const settings = { mode: "tabata", work: 7, rest: 4, rounds: 2 } as const;
  await store.start("countdown", settings, 0);
  store.close();

  const reopened = await connect(name);
  const { snapshot } = await reopened.interruptCountdown("countdown");
  expect(snapshot).toMatchObject({ active: null, recoveredSetup: settings });
  expect((await reopened.refresh(200_000)).snapshot.recoveredSetup).toEqual(settings);
});

it("persists a skipped countdown once and remembers its settings", async () => {
  const store = await connect(crypto.randomUUID());
  const settings = { mode: "emom", interval: 30, intervals: 4 } as const;
  await store.start("emom", settings, 0);
  await store.advance("emom", 3_000, true);
  const repeated = await store.advance("emom", 6_000, true);

  expect(repeated.changed).toBe(false);
  expect(repeated.snapshot).toMatchObject({
    active: { stage: "active", workout: { startsAtMs: 3_000 } },
    lastSettings: { emom: settings },
  });
});

it("remembers settings that reached the workout and the latest mute setting", async () => {
  const name = crypto.randomUUID();
  const store = await connect(name);
  const settings = { mode: "emom", interval: 30, intervals: 4 } as const;
  await store.start("emom", settings, 0);
  await store.advance("emom", 10_000);
  await store.setMuted(true);
  store.close();

  const reopened = await connect(name);
  expect((await reopened.refresh(200_000)).snapshot).toMatchObject({
    muted: true,
    lastSettings: { emom: settings },
  });
});

it("shows and saves an expired workout once when two copies recover it", async () => {
  const name = crypto.randomUUID();
  const first = await connect(name);
  const second = await connect(name);
  await first.start("amrap", { mode: "amrap", duration: 15 }, 0);
  await first.advance("amrap", 10_000);
  await first.act("amrap", "addRound", 12_000);
  const [firstRead, secondRead] = await Promise.all([
    first.refresh(90_000),
    second.refresh(90_000),
  ]);

  const result = {
    id: "amrap",
    outcome: "Completed",
    elapsedMs: 15_000,
    finishedAtMs: 25_000,
    rounds: 1,
  };
  expect(firstRead.snapshot).toMatchObject({ active: null, result });
  expect(secondRead.snapshot.result).toEqual(firstRead.snapshot.result);
  expect(await second.listHistory()).toMatchObject([result]);
});

it("catches up to the current EMOM interval without replaying earlier cues", async () => {
  const name = crypto.randomUUID();
  const store = await connect(name);
  await store.start("emom", { mode: "emom", interval: 10, intervals: 5 }, 0);
  await store.advance("emom", 10_000);
  store.close();

  const reopened = await connect(name);
  const { snapshot } = await reopened.refresh(37_000);
  const view = readActiveWorkout(snapshot.active!, 37_000);
  expect(view).toMatchObject({
    status: "running",
    phase: { kind: "interval", index: 3 },
    remainingMs: 3_000,
  });
  expect(getWorkoutCue(null, view)).toBeUndefined();
  expect(getWorkoutCue(view, readActiveWorkout(snapshot.active!, 40_000))).toBe("interval");
});

it("lists results newest first and deletes only the selected result", async () => {
  const name = crypto.randomUUID();
  const store = await connect(name);
  const forTime = { mode: "forTime", cap: null } as const;
  for (const [id, startMs] of [
    ["first", 0],
    ["second", 30_000],
  ] as const) {
    await store.start(id, forTime, startMs);
    await store.advance(id, startMs + 10_000);
    await store.act(id, "finish", startMs + 15_000);
  }
  expect((await store.listHistory()).map(({ id }) => id)).toEqual(["second", "first"]);
  await store.deleteResult("first");
  expect((await store.listHistory()).map(({ id }) => id)).toEqual(["second"]);
  expect((await store.refresh(70_000)).snapshot.result?.id).toBe("second");
  await store.deleteResult("second");
  expect((await store.refresh(70_000)).snapshot.result).toBeNull();
});

it("allows only one claim when two copies start different workouts at the same time", async () => {
  const name = crypto.randomUUID();
  const first = await connect(name);
  const second = await connect(name);
  const attempts = await Promise.all([
    first.start("first", { mode: "amrap", duration: 30 }, 0),
    second.start("second", { mode: "emom", interval: 10, intervals: 3 }, 0),
  ]);

  expect(attempts.filter(({ changed }) => changed)).toHaveLength(1);
  expect(attempts[0].snapshot.active).toEqual(attempts[1].snapshot.active);
  const { snapshot } = await first.refresh(0);
  expect(snapshot.active).toEqual(attempts[0].snapshot.active);
});

it("restores the same confirmation and ignores actions from a superseded confirmation", async () => {
  const name = crypto.randomUUID();
  const first = await connect(name);
  await first.start("amrap", { mode: "amrap", duration: 60 }, 0);
  await first.advance("amrap", 10_000);
  await first.act("amrap", "requestExit", 12_000);
  first.close();

  const reopened = await connect(name);
  const original = (await reopened.refresh(30_000)).snapshot.active!;
  expect(readActiveWorkout(original, 30_000)).toMatchObject({
    status: "confirming",
    elapsedMs: 2_000,
  });

  await reopened.act("amrap", "keepGoing", 30_000, 1);
  await reopened.act("amrap", "requestExit", 34_000);
  await reopened.act("amrap", "stopEarly", 40_000, 1);
  const { snapshot } = await reopened.discard("amrap", "confirming", 40_000, 1);
  expect(readActiveWorkout(snapshot.active!, 40_000)).toMatchObject({
    status: "confirming",
    elapsedMs: 6_000,
  });
  await reopened.act("amrap", "stopEarly", 40_000, 2);
  expect(await reopened.listHistory()).toMatchObject([
    { outcome: "Stopped early", elapsedMs: 6_000 },
  ]);
});
