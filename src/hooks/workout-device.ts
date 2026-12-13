import { useCallback, useEffect, useRef, type RefObject } from "react";
import { useForegroundAnimation } from "./useForegroundAnimation";
import {
  getWorkoutCue,
  readActiveWorkout,
  type ActiveWorkout,
  type WorkoutCue,
  type WorkoutView,
} from "../workout/workout";

const tones: Record<WorkoutCue, { pitches: number[]; length: number }> = {
  tick: { pitches: [880], length: 0.065 },
  start: { pitches: [659, 988], length: 0.14 },
  interval: { pitches: [740], length: 0.16 },
  work: { pitches: [1_047], length: 0.16 },
  rest: { pitches: [440], length: 0.2 },
  finish: { pitches: [988, 659, 523], length: 0.14 },
};

function playCue(audio: AudioContext, cue: WorkoutCue) {
  const { pitches, length } = tones[cue];
  const start = audio.currentTime;
  pitches.forEach((pitch, index) => {
    const time = start + index * (length + 0.025);
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.value = pitch;
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.exponentialRampToValueAtTime(0.28, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + length);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(time);
    oscillator.stop(time + length);
  });
}

export function useWorkoutAudio(view: WorkoutView | null, muted: boolean) {
  const audio = useRef<AudioContext | null>(null);
  const previous = useRef<WorkoutView | null>(null);
  const active = view !== null && view.status !== "result";

  const unlock = useCallback(() => {
    if (!window.AudioContext) return;
    try {
      audio.current ??= new AudioContext();
      if (audio.current.state !== "running") void audio.current.resume().catch(() => {});
    } catch {
      // A blocked audio output should leave the timer usable.
    }
  }, []);

  useEffect(() => {
    function onVisibilityChange() {
      previous.current = null;
      if (!document.hidden && audio.current) void audio.current.resume().catch(() => {});
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (audio.current) void audio.current.close().catch(() => {});
      audio.current = null;
    };
  }, []);

  useEffect(() => {
    if (!active || muted) return;
    unlock();
    document.addEventListener("click", unlock, true);
    return () => document.removeEventListener("click", unlock, true);
  }, [active, muted, unlock]);

  useEffect(() => {
    const before = previous.current;
    previous.current = document.hidden ? null : view;
    if (!previous.current || muted || audio.current?.state !== "running") return;
    const cue = getWorkoutCue(before, previous.current);
    if (cue) playCue(audio.current, cue);
  }, [view, muted]);

  return unlock;
}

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

export function useWorkoutWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | undefined;
    let pending = false;
    let disposed = false;

    async function acquire() {
      if (document.hidden || pending || (lock && !lock.released)) return;
      pending = true;
      try {
        const requested = await navigator.wakeLock.request("screen");
        if (disposed || document.hidden) await requested.release();
        else lock = requested;
      } catch {
        // The browser or operating system can deny a screen wake lock.
      } finally {
        pending = false;
      }
    }

    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", acquire);
      if (lock) void lock.release().catch(() => {});
    };
  }, [active]);
}
