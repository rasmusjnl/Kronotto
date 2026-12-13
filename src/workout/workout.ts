/** Durations use whole seconds. Counts are whole rounds or intervals. */
export type Settings =
  | { mode: "amrap"; duration: number }
  | { mode: "forTime"; cap: number | null }
  | { mode: "emom"; interval: number; intervals: number }
  | { mode: "tabata"; work: number; rest: number; rounds: number };

export type WorkoutMode = Settings["mode"];

type Outcome = "Completed" | "Time cap" | "Stopped early";

type SettingField = "duration" | "cap" | "interval" | "intervals" | "work" | "rest" | "rounds";
export type SettingsErrors = Partial<Record<SettingField, string>>;

export function validateSettings(settings: Settings): SettingsErrors {
  const errors: SettingsErrors = {};
  const durationError = "Enter a duration greater than zero.";
  const check = (field: SettingField, value: number, message: string) => {
    if (!Number.isSafeInteger(value) || value <= 0) errors[field] = message;
  };
  switch (settings.mode) {
    case "amrap":
      check("duration", settings.duration, durationError);
      break;
    case "forTime":
      if (settings.cap !== null) check("cap", settings.cap, durationError);
      break;
    case "emom":
      check("interval", settings.interval, durationError);
      check("intervals", settings.intervals, "Enter at least one interval.");
      break;
    case "tabata":
      check("work", settings.work, durationError);
      check("rest", settings.rest, durationError);
      check("rounds", settings.rounds, "Enter at least one round.");
      break;
  }
  return errors;
}

export type Workout = {
  settings: Settings;
  startsAtMs: number;
  rounds: number;
  pausedAtMs?: number;
  exitAtMs?: number;
  result?: { outcome: Outcome; elapsedMs: number; finishedAtMs: number };
};

export function startWorkout(settings: Settings, nowMs: number): Workout {
  return { settings, startsAtMs: nowMs + 10_000, rounds: 0 };
}

export type WorkoutAction =
  | "addRound"
  | "undoRound"
  | "pause"
  | "resume"
  | "finish"
  | "requestExit"
  | "keepGoing"
  | "stopEarly";

export function canUseWorkoutAction(view: ActiveWorkoutState, action: WorkoutAction): boolean {
  const { status } = view;
  switch (action) {
    case "pause":
      return status === "running";
    case "resume":
      return status === "paused";
    case "requestExit":
      return status !== "confirming";
    case "keepGoing":
      return status === "confirming";
    case "finish":
      return status !== "confirming" && view.phase.kind === "forTime";
    case "stopEarly":
      return status === "confirming" && view.phase.kind !== "forTime";
    case "addRound":
      return status === "running" && view.phase.kind === "amrap";
    case "undoRound":
      return status === "running" && view.phase.kind === "amrap" && view.rounds > 0;
  }
}

export function updateWorkout(workout: Workout, action: WorkoutAction, nowMs: number): Workout {
  const view = readWorkout(workout, nowMs);
  if (!("phase" in view) || !canUseWorkoutAction(view, action)) return workout;

  switch (action) {
    case "requestExit":
      return { ...workout, exitAtMs: nowMs };
    case "pause":
      return { ...workout, pausedAtMs: nowMs };
    case "addRound":
      return { ...workout, rounds: workout.rounds + 1 };
    case "undoRound":
      return { ...workout, rounds: workout.rounds - 1 };
    case "resume": {
      const pausedForMs = nowMs - (workout.pausedAtMs ?? nowMs);
      return { ...workout, startsAtMs: workout.startsAtMs + pausedForMs, pausedAtMs: undefined };
    }
    case "keepGoing": {
      const confirmingForMs =
        workout.pausedAtMs === undefined ? nowMs - (workout.exitAtMs ?? nowMs) : 0;
      return { ...workout, startsAtMs: workout.startsAtMs + confirmingForMs, exitAtMs: undefined };
    }
    case "stopEarly":
    case "finish":
      return {
        ...workout,
        pausedAtMs: undefined,
        exitAtMs: undefined,
        result: {
          outcome: action === "finish" ? "Completed" : "Stopped early",
          elapsedMs: view.elapsedMs,
          finishedAtMs: nowMs,
        },
      };
  }
}

export function readWorkout(workout: Workout, nowMs: number) {
  if (workout.result) {
    const { outcome, elapsedMs } = workout.result;
    return { status: "result", outcome, elapsedMs, rounds: workout.rounds } as const;
  }
  if (nowMs < workout.startsAtMs) {
    return { status: "countdown", remainingMs: workout.startsAtMs - nowMs } as const;
  }

  const elapsedMs = (workout.pausedAtMs ?? workout.exitAtMs ?? nowMs) - workout.startsAtMs;
  const { settings } = workout;
  const duration = workoutDurationMs(settings);
  if (duration !== null && elapsedMs >= duration) {
    const outcome = settings.mode === "forTime" ? "Time cap" : "Completed";
    return { status: "result", outcome, elapsedMs: duration, rounds: workout.rounds } as const;
  }
  const status =
    workout.exitAtMs !== undefined
      ? "confirming"
      : workout.pausedAtMs !== undefined
        ? "paused"
        : "running";
  const running = {
    status,
    elapsedMs,
    remainingMs: duration === null ? null : duration - elapsedMs,
    rounds: workout.rounds,
  } as const;
  if (settings.mode === "emom") {
    const interval = settings.interval * 1_000;
    return {
      ...running,
      phase: {
        kind: "interval",
        index: Math.floor(elapsedMs / interval) + 1,
        count: settings.intervals,
      },
      remainingMs: interval - (elapsedMs % interval),
    } as const;
  }
  if (settings.mode === "tabata") {
    const work = settings.work * 1_000;
    const cycle = (settings.work + settings.rest) * 1_000;
    const inCycle = elapsedMs % cycle;
    const working = inCycle < work;
    return {
      ...running,
      phase: {
        kind: working ? "work" : "rest",
        index: Math.floor(elapsedMs / cycle) + 1,
        count: settings.rounds,
      },
      remainingMs: (working ? work : cycle) - inCycle,
    } as const;
  }
  return { ...running, phase: { kind: settings.mode } } as const;
}

export type WorkoutView = ReturnType<typeof readWorkout>;
export type ActiveWorkoutState = Extract<WorkoutView, { phase: unknown }>;

export type ActiveWorkout = {
  id: string;
  stage: "countdown" | "active";
  workout: Workout;
  confirmation: number;
};

export type SavedResult = Omit<Extract<WorkoutView, { status: "result" }>, "status"> & {
  id: string;
  settings: Settings;
  finishedAtMs: number;
};

export function createActiveWorkout(id: string, settings: Settings, nowMs: number): ActiveWorkout {
  return { id, stage: "countdown", workout: startWorkout(settings, nowMs), confirmation: 0 };
}

export function countdownElapsed(active: ActiveWorkout, nowMs: number) {
  return active.stage === "countdown" && nowMs >= active.workout.startsAtMs;
}

export function advanceCountdown(
  active: ActiveWorkout,
  nowMs: number,
  skip = false,
): ActiveWorkout {
  if (active.stage !== "countdown" || (!skip && !countdownElapsed(active, nowMs))) return active;
  const { workout } = active;
  return {
    ...active,
    stage: "active",
    workout: { ...workout, startsAtMs: Math.min(nowMs, workout.startsAtMs) },
  };
}

export function readActiveWorkout(active: ActiveWorkout, nowMs: number): WorkoutView {
  const { startsAtMs } = active.workout;
  const viewTimeMs =
    active.stage === "countdown" ? Math.min(nowMs, startsAtMs - 1) : Math.max(nowMs, startsAtMs);
  return readWorkout(active.workout, viewTimeMs);
}

export function updateActiveWorkout(
  active: ActiveWorkout,
  action: WorkoutAction,
  nowMs: number,
  confirmation?: number,
): ActiveWorkout {
  if (active.stage !== "active") return active;
  if ((action === "keepGoing" || action === "stopEarly") && confirmation !== active.confirmation)
    return active;
  const { workout } = active;
  const actionTimeMs = Math.max(
    nowMs,
    workout.startsAtMs,
    workout.pausedAtMs ?? 0,
    workout.exitAtMs ?? 0,
  );
  const next = updateWorkout(workout, action, actionTimeMs);
  if (next === workout) return active;
  return {
    ...active,
    workout: next,
    confirmation: action === "requestExit" ? active.confirmation + 1 : active.confirmation,
  };
}

export function canDiscardWorkout(
  active: ActiveWorkout,
  status: "countdown" | "confirming",
  nowMs: number,
  confirmation?: number,
) {
  return (
    readActiveWorkout(active, nowMs).status === status &&
    (status === "countdown" || active.confirmation === confirmation)
  );
}

export function getSavedResult(active: ActiveWorkout, nowMs: number): SavedResult | undefined {
  const view = readActiveWorkout(active, nowMs);
  if (view.status !== "result") return;
  const { workout, id } = active;
  const { outcome, elapsedMs, rounds } = view;
  return {
    id,
    settings: workout.settings,
    outcome,
    elapsedMs,
    rounds,
    finishedAtMs: workout.result?.finishedAtMs ?? workout.startsAtMs + elapsedMs,
  };
}

export type WorkoutCue = "tick" | "start" | "interval" | "work" | "rest" | "finish";

export function getWorkoutCue(
  previous: WorkoutView | null,
  current: WorkoutView,
): WorkoutCue | undefined {
  if (!previous) return;
  if (current.status === "result" && previous.status !== "result") return "finish";
  if (previous.status === "running" && current.status === "running") {
    const before = previous.phase;
    const after = current.phase;
    if (before.kind === "interval" && after.kind === "interval" && after.index === before.index + 1)
      return "interval";
    if (before.kind === "work" && after.kind === "rest" && after.index === before.index)
      return "rest";
    if (before.kind === "rest" && after.kind === "work" && after.index === before.index + 1)
      return "work";
  }
  if (previous.status !== "countdown") return;
  if (current.status === "running") return "start";
  if (current.status === "countdown") {
    const second = Math.ceil(current.remainingMs / 1_000);
    if (second <= 3 && Math.ceil(previous.remainingMs / 1_000) === second + 1) return "tick";
  }
}

export function workoutDurationMs(settings: Settings): number | null {
  switch (settings.mode) {
    case "amrap":
      return settings.duration * 1_000;
    case "forTime":
      return settings.cap === null ? null : settings.cap * 1_000;
    case "emom":
      return settings.interval * settings.intervals * 1_000;
    case "tabata":
      return ((settings.work + settings.rest) * settings.rounds - settings.rest) * 1_000;
  }
}
