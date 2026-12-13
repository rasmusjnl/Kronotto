import { useCallback, useEffect, useRef, useState } from "react";
import {
  openWorkoutStore,
  type WorkoutSnapshot,
  type WorkoutStore,
} from "../storage/workout-store";
import {
  countdownElapsed,
  readActiveWorkout,
  type Settings,
  type WorkoutAction,
} from "../workout/workout";

let clockOffsetMs = 0;

function workoutTimeMs() {
  return performance.timeOrigin + performance.now() + clockOffsetMs;
}

type Mutation = Awaited<ReturnType<WorkoutStore["refresh"]>>;
type CountdownLock = { id: string; release: () => void };

function countdownLockName(id: string) {
  return `kronotto-countdown-${id}`;
}

function holdCountdown(id: string): Promise<() => void> {
  const locks = navigator.locks;
  if (!locks) return Promise.resolve(() => {});
  return new Promise((resolve, reject) => {
    void locks
      .request(countdownLockName(id), () => new Promise<void>((release) => resolve(release)))
      .catch(reject);
  });
}

async function restore(store: WorkoutStore, ownedCountdownId?: string): Promise<Mutation> {
  const nowMs = workoutTimeMs();
  const mutation = await store.refresh(nowMs);
  const active = mutation.snapshot.active;
  if (active?.stage !== "countdown" || active.id === ownedCountdownId) return mutation;

  const locks = navigator.locks;
  const live =
    locks && (await locks.query()).held?.some(({ name }) => name === countdownLockName(active.id));
  return live ? mutation : store.interruptCountdown(active.id);
}

export function useWorkoutSession() {
  const storeRef = useRef<WorkoutStore | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const countdown = useRef<CountdownLock | null>(null);
  const revision = useRef(-1);
  const foregroundSinceMs = useRef(-Infinity);
  const [snapshot, setSnapshot] = useState<WorkoutSnapshot | null>(null);
  const [nowMs, setNowMs] = useState(workoutTimeMs);
  const [error, setError] = useState(false);

  const apply = useCallback(({ snapshot, changed }: Mutation) => {
    if (changed) channelRef.current?.postMessage(null);
    if (snapshot.revision < revision.current) return;
    if (snapshot.revision > revision.current) {
      revision.current = snapshot.revision;
      const owned = countdown.current;
      if (owned && (snapshot.active?.id !== owned.id || snapshot.active.stage !== "countdown")) {
        owned.release();
        countdown.current = null;
      }
      setSnapshot(snapshot);
    }
    setNowMs(workoutTimeMs());
  }, []);

  const change = useCallback(
    async (operation: (store: WorkoutStore) => Promise<Mutation>) => {
      const store = storeRef.current;
      if (!store) return;
      try {
        const mutation = await operation(store);
        if (store !== storeRef.current) return;
        apply(mutation);
        return mutation;
      } catch {
        if (store === storeRef.current) setError(true);
      }
    },
    [apply],
  );

  const refresh = useCallback(
    () => change((store) => restore(store, countdown.current?.id)),
    [change],
  );

  const loadHistory = useCallback(async () => {
    try {
      return await storeRef.current?.listHistory();
    } catch {
      setError(true);
    }
  }, []);

  const start = useCallback(
    (settings: Settings) =>
      change(async (store) => {
        const id = crypto.randomUUID();
        const release = await holdCountdown(id);
        let retained = false;
        try {
          const mutation = await store.start(id, settings, workoutTimeMs());
          if (mutation.snapshot.active?.id === id && store === storeRef.current) {
            countdown.current = { id, release };
            retained = true;
          }
          return mutation;
        } finally {
          if (!retained) release();
        }
      }),
    [change],
  );

  useEffect(() => {
    let disposed = false;
    let hiddenAt: { wallMs: number; workoutMs: number } | undefined;
    const channel =
      typeof BroadcastChannel === "function" ? new BroadcastChannel("kronotto-workouts") : null;
    channelRef.current = channel;
    if (channel)
      channel.onmessage = () => {
        void refresh();
      };

    function rememberBackgroundTime() {
      hiddenAt ??= { wallMs: Date.now(), workoutMs: workoutTimeMs() };
    }
    function onVisibilityChange() {
      if (document.hidden) {
        rememberBackgroundTime();
        return;
      }
      // Some platforms suspend the monotonic clock when the device sleeps.
      if (hiddenAt) {
        const wallElapsedMs = Date.now() - hiddenAt.wallMs;
        const workoutElapsedMs = workoutTimeMs() - hiddenAt.workoutMs;
        clockOffsetMs += Math.max(0, wallElapsedMs - workoutElapsedMs);
        foregroundSinceMs.current = workoutTimeMs();
        hiddenAt = undefined;
      }
      void refresh();
    }
    function onPageHide() {
      rememberBackgroundTime();
      countdown.current?.release();
      countdown.current = null;
    }
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) onVisibilityChange();
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("pagehide", onPageHide);

    void openWorkoutStore()
      .then((store) => {
        if (disposed) {
          store.close();
          return;
        }
        storeRef.current = store;
        void refresh();
      })
      .catch(() => {
        if (!disposed) setError(true);
      });

    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("pagehide", onPageHide);
      onPageHide();
      channel?.close();
      channelRef.current = null;
      storeRef.current?.close();
      storeRef.current = null;
    };
  }, [refresh]);

  const active = snapshot?.active;
  const activeView = active ? readActiveWorkout(active, nowMs) : null;
  const view = snapshot?.result ? { status: "result" as const, ...snapshot.result } : activeView;
  const ticking = activeView?.status === "countdown" || activeView?.status === "running";
  const deadlineReached = active && countdownElapsed(active, nowMs);
  const resultDue = activeView?.status === "result";
  const activeId = active?.id;

  useEffect(() => {
    if (!ticking) return;
    const tick = () => setNowMs(workoutTimeMs());
    const id = window.setInterval(tick, 50);
    return () => window.clearInterval(id);
  }, [ticking]);

  useEffect(() => {
    if (deadlineReached && activeId) {
      if (countdown.current?.id === activeId) {
        void change((store) => store.advance(activeId, workoutTimeMs()));
      } else {
        void refresh();
        const id = window.setInterval(() => {
          void refresh();
        }, 1_000);
        return () => window.clearInterval(id);
      }
    } else if (resultDue) {
      void refresh();
    }
  }, [activeId, change, deadlineReached, refresh, resultDue]);

  return {
    snapshot,
    view,
    nowMs,
    foregroundSinceMs,
    error,
    start,
    skipCountdown: () => {
      if (active?.stage !== "countdown") return;
      const nowMs = workoutTimeMs();
      void change((store) => store.advance(active.id, nowMs, true));
    },
    loadHistory,
    setMuted: (muted: boolean) => change((store) => store.setMuted(muted)),
    dismissResult: (id: string) => change((store) => store.dismissResult(id)),
    dismissRecoveredSetup: () => change((store) => store.dismissRecoveredSetup()),
    deleteResult: async (id: string) => Boolean(await change((store) => store.deleteResult(id))),
    act: (action: WorkoutAction) => {
      if (!active) return;
      const nowMs = workoutTimeMs();
      return change((store) => store.act(active.id, action, nowMs, active.confirmation));
    },
    discard: async (status: "countdown" | "confirming") => {
      if (!active) return false;
      const nowMs = workoutTimeMs();
      const next = await change((store) =>
        store.discard(active.id, status, nowMs, active.confirmation),
      );
      return Boolean(next && !next.snapshot.active && !next.snapshot.result);
    },
  };
}
