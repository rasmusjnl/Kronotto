import {
  advanceCountdown,
  canDiscardWorkout,
  createActiveWorkout,
  getSavedResult,
  updateActiveWorkout,
  type ActiveWorkout,
  type SavedResult,
  type Settings,
  type WorkoutAction,
  type WorkoutMode,
} from "../workout/workout";

const STATE_STORE = "state";
const HISTORY_STORE = "history";
const CURRENT = "current";

export type WorkoutSnapshot = {
  active: ActiveWorkout | null;
  result: SavedResult | null;
  recoveredSetup: Settings | null;
  lastSettings: Partial<Record<WorkoutMode, Settings>>;
  muted: boolean;
  revision: number;
};

export type WorkoutStore = Awaited<ReturnType<typeof openWorkoutStore>>;

function saveIfFinished(snapshot: WorkoutSnapshot, history: IDBObjectStore, nowMs: number) {
  const result = snapshot.active && getSavedResult(snapshot.active, nowMs);
  if (!result) return snapshot;
  history.add(result);
  return { ...snapshot, active: null, result };
}

export async function openWorkoutStore(name = "kronotto") {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STATE_STORE);
      request.result.createObjectStore(HISTORY_STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  database.onversionchange = () => database.close();

  function transact(
    change: (snapshot: WorkoutSnapshot, history: IDBObjectStore) => WorkoutSnapshot,
  ) {
    return new Promise<{ snapshot: WorkoutSnapshot; changed: boolean }>((resolve, reject) => {
      const transaction = database.transaction([STATE_STORE, HISTORY_STORE], "readwrite");
      transaction.onabort = () =>
        reject(transaction.error ?? new Error("Workout storage stopped."));
      const state = transaction.objectStore(STATE_STORE);
      const request = state.get(CURRENT);

      request.onsuccess = () => {
        try {
          const previous: WorkoutSnapshot = request.result ?? {
            active: null,
            result: null,
            recoveredSetup: null,
            lastSettings: {},
            muted: false,
            revision: 0,
          };
          const next = change(previous, transaction.objectStore(HISTORY_STORE));
          const changed = next !== previous;
          const snapshot = changed ? { ...next, revision: previous.revision + 1 } : previous;
          if (changed) state.put(snapshot, CURRENT);
          transaction.oncomplete = () => resolve({ snapshot, changed });
        } catch (error) {
          transaction.abort();
          reject(error);
        }
      };
    });
  }

  return {
    close: () => database.close(),
    dismissResult: (id: string) =>
      transact((snapshot) =>
        snapshot.result?.id === id ? { ...snapshot, result: null } : snapshot,
      ),
    dismissRecoveredSetup: () =>
      transact((snapshot) =>
        snapshot.recoveredSetup ? { ...snapshot, recoveredSetup: null } : snapshot,
      ),
    discard: (
      id: string,
      status: "countdown" | "confirming",
      nowMs: number,
      confirmation?: number,
    ) =>
      transact((snapshot, history) => {
        const active = snapshot.active;
        if (active?.id !== id) return snapshot;
        return canDiscardWorkout(active, status, nowMs, confirmation)
          ? { ...snapshot, active: null }
          : saveIfFinished(snapshot, history, nowMs);
      }),
    deleteResult: (id: string) =>
      transact((snapshot, history) => {
        history.delete(id);
        return { ...snapshot, result: snapshot.result?.id === id ? null : snapshot.result };
      }),
    refresh: (nowMs: number) =>
      transact((snapshot, history) => saveIfFinished(snapshot, history, nowMs)),
    listHistory: () =>
      new Promise<SavedResult[]>((resolve, reject) => {
        const transaction = database.transaction(HISTORY_STORE);
        const request = transaction.objectStore(HISTORY_STORE).getAll();
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const entries: SavedResult[] = request.result;
          resolve(entries.sort((a, b) => b.finishedAtMs - a.finishedAtMs));
        };
      }),
    setMuted: (muted: boolean) =>
      transact((snapshot) => (snapshot.muted === muted ? snapshot : { ...snapshot, muted })),
    start: (id: string, settings: Settings, nowMs: number) =>
      transact((snapshot, history) =>
        snapshot.active
          ? saveIfFinished(snapshot, history, nowMs)
          : {
              ...snapshot,
              result: null,
              recoveredSetup: null,
              active: createActiveWorkout(id, settings, nowMs),
            },
      ),
    interruptCountdown: (id: string) =>
      transact((snapshot) => {
        const active = snapshot.active;
        return active?.id === id && active.stage === "countdown"
          ? { ...snapshot, active: null, recoveredSetup: active.workout.settings }
          : snapshot;
      }),
    advance: (id: string, nowMs: number, skip = false) =>
      transact((snapshot, history) => {
        const active = snapshot.active;
        if (active?.id !== id) return snapshot;
        const next = advanceCountdown(active, nowMs, skip);
        if (next === active) return snapshot;
        const { settings } = active.workout;
        return saveIfFinished(
          {
            ...snapshot,
            active: next,
            lastSettings: { ...snapshot.lastSettings, [settings.mode]: settings },
          },
          history,
          nowMs,
        );
      }),
    act: (id: string, action: WorkoutAction, nowMs: number, confirmation?: number) =>
      transact((snapshot, history) => {
        const active = snapshot.active;
        if (active?.id !== id) return snapshot;
        const next = updateActiveWorkout(active, action, nowMs, confirmation);
        return saveIfFinished(
          next === active ? snapshot : { ...snapshot, active: next },
          history,
          nowMs,
        );
      }),
  };
}
