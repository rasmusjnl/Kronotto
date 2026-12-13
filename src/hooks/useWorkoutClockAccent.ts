import { useEffect, useRef, type RefObject } from "react";
import {
  getWorkoutCue,
  readActiveWorkout,
  type ActiveWorkout,
  type WorkoutView,
} from "../workout/workout";
import { useForegroundAnimation } from "./useForegroundAnimation";

export function useWorkoutClockAccent(
  view: WorkoutView | null,
  active: ActiveWorkout | null | undefined,
  nowMs: number,
  foregroundSinceMs: RefObject<number>,
) {
  const { target, play, stop } = useForegroundAnimation<HTMLDivElement>(360);
  const previous = useRef<{ id: string; view: WorkoutView; nowMs: number } | null>(null);

  useEffect(() => {
    const foreground = foregroundSinceMs.current;
    if (document.hidden || nowMs < foreground) return;
    const before = previous.current;
    previous.current = active && view ? { id: active.id, view, nowMs } : null;
    if (view?.status !== "running") {
      stop();
      return;
    }
    if (!active || before?.id !== active.id) return;

    const cue = getWorkoutCue(before.view, view);
    if (cue !== "start" && cue !== "interval" && cue !== "work" && cue !== "rest") return;
    if (cue === "start") {
      // The countdown may be committed after returning, even if it ended while hidden.
      if (active.workout.startsAtMs < foreground) return;
    } else if (
      before.nowMs < foreground &&
      getWorkoutCue(readActiveWorkout(active, foreground), view) !== cue
    ) {
      return;
    }

    play({ boxShadow: ["0 0 0 3px var(--phase-color)", "0 0 0 3px transparent"] });
  }, [active, foregroundSinceMs, nowMs, play, stop, view]);

  return target;
}
